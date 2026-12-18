// A small, safe arithmetic evaluator for Formula columns. It parses text into a
// tree and walks it: there is no eval, no Function constructor and no access to
// anything but numbers and the column values handed in by the caller.
//
// Grammar:   expr   = term (("+" | "-") term)*
//            term   = factor (("*" | "/" | "%") factor)*
//            factor = ("-" | "+") factor | primary
//            primary = NUMBER | "{" column "}" | FUNCTION "(" args ")" | "(" expr ")"
// Functions: SUM, AVG, MIN, MAX (one or more arguments), ABS (one), ROUND
// (a value and optional decimals).

export class FormulaError extends Error {
  constructor(message) {
    super(message)
    this.name = 'FormulaError'
  }
}

export const MAX_FORMULA_LENGTH = 500
const FUNCTIONS = {
  SUM: (args) => args.reduce((a, b) => a + b, 0),
  AVG: (args) => args.reduce((a, b) => a + b, 0) / args.length,
  MIN: (args) => Math.min(...args),
  MAX: (args) => Math.max(...args),
  ABS: ([x]) => Math.abs(x),
  ROUND: ([x, d = 0]) => {
    const f = 10 ** Math.min(Math.max(Math.trunc(d), 0), 10)
    return Math.round(x * f) / f
  },
}
const ARITY = { ABS: [1, 1], ROUND: [1, 2] } // others: at least one

function tokenize(source) {
  const tokens = []
  let i = 0
  while (i < source.length) {
    const c = source[i]
    if (/\s/.test(c)) {
      i += 1
    } else if (/[0-9.]/.test(c)) {
      const m = /^\d*\.?\d+(?:e[+-]?\d+)?|^\d+\.?/i.exec(source.slice(i))
      if (!m) throw new FormulaError(`Unexpected "${c}"`)
      tokens.push({ type: 'num', value: Number(m[0]) })
      i += m[0].length
    } else if (c === '{') {
      const end = source.indexOf('}', i)
      if (end < 0)
        throw new FormulaError('A column reference is missing its "}"')
      const name = source.slice(i + 1, end).trim()
      if (!name) throw new FormulaError('A column reference is empty')
      tokens.push({ type: 'ref', value: name })
      i = end + 1
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(i))
      tokens.push({ type: 'fn', value: m[0].toUpperCase() })
      i += m[0].length
    } else if ('+-*/%(),'.includes(c)) {
      tokens.push({ type: 'op', value: c })
      i += 1
    } else {
      throw new FormulaError(`Unexpected "${c}"`)
    }
  }
  return tokens
}

/** Parses a formula into a tree, or throws FormulaError with a user-safe message. */
export function parseFormula(source) {
  if (typeof source !== 'string' || !source.trim()) {
    throw new FormulaError('Enter a formula')
  }
  if (source.length > MAX_FORMULA_LENGTH) {
    throw new FormulaError(
      `The formula is longer than ${MAX_FORMULA_LENGTH} characters`,
    )
  }
  const tokens = tokenize(source)
  let pos = 0
  const peek = () => tokens[pos]
  const take = () => tokens[pos++]
  const isOp = (t, value) => t?.type === 'op' && t.value === value
  const expect = (value) => {
    if (!isOp(peek(), value)) throw new FormulaError(`Expected "${value}"`)
    pos += 1
  }

  function primary() {
    const t = take()
    if (!t) throw new FormulaError('The formula ends too early')
    if (t.type === 'num') return { kind: 'num', value: t.value }
    if (t.type === 'ref') return { kind: 'ref', name: t.value }
    if (t.type === 'fn') {
      if (!Object.hasOwn(FUNCTIONS, t.value)) {
        throw new FormulaError(`Unknown function ${t.value}`)
      }
      expect('(')
      const args = []
      if (!isOp(peek(), ')')) {
        do args.push(expr())
        while (isOp(peek(), ',') && take())
      }
      expect(')')
      const [min, max] = ARITY[t.value] ?? [1, Infinity]
      if (args.length < min || args.length > max) {
        throw new FormulaError(
          `${t.value} takes ${min === max ? min : `${min} to ${max === Infinity ? 'many' : max}`} argument(s)`,
        )
      }
      return { kind: 'call', name: t.value, args }
    }
    if (isOp(t, '(')) {
      const inner = expr()
      expect(')')
      return inner
    }
    throw new FormulaError(`Unexpected "${t.value}"`)
  }
  function factor() {
    if (isOp(peek(), '-') || isOp(peek(), '+')) {
      const op = take().value
      const operand = factor()
      return op === '-' ? { kind: 'neg', operand } : operand
    }
    return primary()
  }
  function term() {
    let left = factor()
    while (['*', '/', '%'].some((op) => isOp(peek(), op))) {
      const op = take().value
      left = { kind: 'bin', op, left, right: factor() }
    }
    return left
  }
  function expr() {
    let left = term()
    while (isOp(peek(), '+') || isOp(peek(), '-')) {
      const op = take().value
      left = { kind: 'bin', op, left, right: term() }
    }
    return left
  }

  const tree = expr()
  if (pos < tokens.length)
    throw new FormulaError(`Unexpected "${peek().value}"`)
  return tree
}

/** The column names a parsed formula refers to, once each. */
export function collectReferences(tree) {
  const names = new Set()
  const walk = (node) => {
    if (node.kind === 'ref') names.add(node.name)
    else if (node.kind === 'neg') walk(node.operand)
    else if (node.kind === 'bin') {
      walk(node.left)
      walk(node.right)
    } else if (node.kind === 'call') node.args.forEach(walk)
  }
  walk(tree)
  return [...names]
}

/** Evaluates a parsed formula; `resolve(name)` returns a number or throws FormulaError. */
export function evaluateFormula(tree, resolve) {
  const run = (node) => {
    switch (node.kind) {
      case 'num':
        return node.value
      case 'ref':
        return resolve(node.name)
      case 'neg':
        return -run(node.operand)
      case 'call':
        return FUNCTIONS[node.name](node.args.map(run))
      default: {
        const a = run(node.left)
        const b = run(node.right)
        if (node.op === '+') return a + b
        if (node.op === '-') return a - b
        if (node.op === '*') return a * b
        if (b === 0) throw new FormulaError('Division by zero')
        return node.op === '/' ? a / b : a % b
      }
    }
  }
  const result = run(tree)
  if (!Number.isFinite(result))
    throw new FormulaError('The result is not a number')
  return result
}
