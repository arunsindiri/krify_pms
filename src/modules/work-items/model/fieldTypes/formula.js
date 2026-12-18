import { ok } from '@/modules/work-items/model/fieldTypes/common'
import {
  FormulaError,
  collectReferences,
  evaluateFormula,
  parseFormula,
} from '@/modules/work-items/model/fieldTypes/formulaParser'

// Formula: a number computed from other columns of the same task. The stored
// expression refers to columns by id (`{fld_ab12}`), so renaming a column never
// breaks it; the editor shows and accepts names (`{Price}`) and converts.
// Only Numbers and other Formula columns can be used, and a formula cannot
// depend on itself, directly or through other formulas.

const isNumeric = (field) => field.type === 'number' || field.type === 'formula'
const byId = (fields) => new Map(fields.map((f) => [f.id, f]))

/** The expression with column names instead of ids, for editing. */
export function formulaToLabels(expression, fields) {
  const map = byId(fields)
  return String(expression ?? '').replace(/\{([^}]*)\}/g, (_, id) => {
    const f = map.get(id.trim())
    return `{${f ? f.label : id}}`
  })
}

/**
 * Converts names back to ids. Returns `{ expression, unknown }`: `unknown`
 * lists names that match no column (they are left as typed).
 */
export function formulaFromLabels(text, fields) {
  const unknown = []
  const expression = String(text ?? '').replace(
    /\{([^}]*)\}/g,
    (whole, name) => {
      const wanted = name.trim().toLowerCase()
      const f = fields.find((x) => x.label.trim().toLowerCase() === wanted)
      if (f) return `{${f.id}}`
      unknown.push(name.trim())
      return whole
    },
  )
  return { expression, unknown }
}

const cache = new Map()
function parsed(expression) {
  if (!cache.has(expression)) {
    try {
      cache.set(expression, { tree: parseFormula(expression) })
    } catch (error) {
      if (!(error instanceof FormulaError)) throw error
      cache.set(expression, { error: error.message })
    }
    if (cache.size > 500) cache.delete(cache.keys().next().value)
  }
  return cache.get(expression)
}

/**
 * The formula's value for one task: `{ value }` or `{ error }` (a short,
 * user-safe reason). Empty referenced numbers count as 0.
 */
export function computeFormula(field, item, fields, stack = []) {
  const { tree, error } = parsed(field.config?.expression ?? '')
  if (error) return { error }
  if (stack.includes(field.id)) return { error: 'Circular reference' }
  const map = byId(fields)
  let sawValue = false
  try {
    const value = evaluateFormula(tree, (id) => {
      const ref = map.get(id)
      if (!ref) throw new FormulaError('A referenced column was deleted')
      if (!isNumeric(ref))
        throw new FormulaError(`"${ref.label}" is not a number column`)
      if (ref.type === 'formula') {
        const inner = computeFormula(ref, item, fields, [...stack, field.id])
        if (inner.error) throw new FormulaError(inner.error)
        if (typeof inner.value === 'number') sawValue = true
        return inner.value ?? 0
      }
      const raw = item.values[ref.id]
      if (typeof raw === 'number') sawValue = true
      return typeof raw === 'number' ? raw : 0
    })
    // nothing to calculate from: show nothing, not a misleading 0 or an error
    return {
      value: sawValue || collectReferences(tree).length === 0 ? value : null,
    }
  } catch (e) {
    if (e instanceof FormulaError) {
      // with nothing entered yet, an arithmetic problem (0 / 0) is just "no value"
      const arithmetic = [
        'Division by zero',
        'The result is not a number',
      ].includes(e.message)
      return !sawValue && arithmetic ? { value: null } : { error: e.message }
    }
    throw e
  }
}

function dependsOn(field, targetId, fields, seen = new Set()) {
  if (seen.has(field.id)) return false
  seen.add(field.id)
  const { tree } = parsed(field.config?.expression ?? '')
  if (!tree) return false
  const map = byId(fields)
  return collectReferences(tree).some((id) => {
    if (id === targetId) return true
    const ref = map.get(id)
    return ref?.type === 'formula' && dependsOn(ref, targetId, fields, seen)
  })
}

/** Formula columns whose expression uses the given column (directly or not). */
export const formulasUsing = (fieldId, fields) =>
  fields.filter(
    (f) =>
      f.type === 'formula' && f.id !== fieldId && dependsOn(f, fieldId, fields),
  )

export const formula = {
  id: 'formula',
  label: 'Formula',
  description:
    'Calculate from other number columns, for example {Price} * {Quantity}.',
  group: 'super-useful',
  readOnly: true,
  defaultConfig: () => ({ expression: '', decimals: 2 }),
  validateConfig(config, { fields = [], field } = {}) {
    const errors = []
    const { decimals } = config ?? {}
    if (decimals !== null && decimals !== undefined) {
      if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) {
        errors.push('Decimals must be a whole number from 0 to 6.')
      }
    }
    const { tree, error } = parsed(config?.expression ?? '')
    if (error) return [...errors, error]
    const map = byId(fields)
    for (const id of collectReferences(tree)) {
      const ref = map.get(id)
      if (!ref) errors.push('A referenced column does not exist.')
      else if (!isNumeric(ref))
        errors.push(`"${ref.label}" is not a number column.`)
      else if (field && ref.id === field.id)
        errors.push('A formula cannot use itself.')
    }
    if (field && !errors.length) {
      const probe = { ...field, type: 'formula', config }
      const others = fields.filter((f) => f.id !== field.id)
      if (dependsOn(probe, field.id, [...others, probe])) {
        errors.push(
          'This formula would depend on itself through another formula.',
        )
      }
    }
    return errors
  },
  emptyValue: null,
  coerce: () => ok(null), // computed: never stored
  /** The computed number (or null when the formula cannot be computed). */
  compute(item, field, ctx) {
    const result = computeFormula(field, item, ctx.fields)
    return result.error ? null : result.value
  },
  sortKey: (value) =>
    typeof value === 'number' ? value : Number.NEGATIVE_INFINITY,
  text(value, field) {
    if (typeof value !== 'number') return ''
    const d = field.config?.decimals
    return d === null || d === undefined ? String(value) : value.toFixed(d)
  },
}
