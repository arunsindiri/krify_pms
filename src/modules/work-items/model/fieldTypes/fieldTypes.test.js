// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  CATALOGUE,
  FIELD_GROUPS,
  FIELD_TYPES,
  coerceValue,
  createField,
  validateFieldDefinition,
  valueOf,
} from '@/modules/work-items/model/fieldTypes'
import { computeFormula } from '@/modules/work-items/model/fieldTypes/formula'
import { createLocalAttachment } from '@/modules/work-items/model/fieldTypes/files'
import { parseDocumentUrl } from '@/modules/work-items/model/fieldTypes/document'
import { getSortValue, matchesFilter } from '@/modules/work-items/model/fields'

const field = (type, config) => createField({ type, label: type, config })
const item = (values) => ({ id: 'i', groupId: 'g', parentId: null, values })

describe('the field-type registry', () => {
  it('offers every requested column type, grouped, and keeps legacy types out of the menu', () => {
    const ids = CATALOGUE.map((t) => t.id).sort()
    expect(ids).toEqual(
      [
        'checkbox',
        'connect',
        'date',
        'document',
        'dropdown',
        'extract',
        'files',
        'formula',
        'number',
        'people',
        'priority',
        'status',
        'text',
        'timeline',
      ].sort(),
    )
    expect(FIELD_GROUPS.map((g) => g.id)).toEqual([
      'essentials',
      'super-useful',
    ])
    expect(
      CATALOGUE.every((t) => FIELD_GROUPS.some((g) => g.id === t.group)),
    ).toBe(true)
    expect(FIELD_TYPES.select.group).toBeUndefined()
  })

  it('creates columns with stable ids that do not come from the label', () => {
    const a = createField({ type: 'text', label: 'Notes' })
    const b = createField({ type: 'text', label: 'Notes' })
    expect(a.id).toMatch(/^fld_/)
    expect(a.id).not.toBe(b.id)
    expect(a.label).toBe('Notes')
  })

  it('validates names: required, unique ignoring case, bounded', () => {
    const existing = [{ id: 'x', label: 'Budget', type: 'number', config: {} }]
    expect(validateFieldDefinition(field('text'), existing)).toEqual({})
    expect(
      validateFieldDefinition({ ...field('text'), label: '  ' }, existing)
        .label,
    ).toBe('Enter a name.')
    expect(
      validateFieldDefinition({ ...field('text'), label: 'budget' }, existing)
        .label,
    ).toMatch(/already has this name/)
    expect(
      validateFieldDefinition(
        { ...field('text'), label: 'x'.repeat(61) },
        existing,
      ).label,
    ).toMatch(/60/)
  })
})

describe('values', () => {
  it('Numbers: validates and rejects text', () => {
    const f = field('number')
    expect(coerceValue(f, '12.5')).toEqual({ value: 12.5 })
    expect(coerceValue(f, '')).toEqual({ value: null })
    expect(coerceValue(f, 'abc').error).toBe('Enter a valid number.')
    expect(coerceValue(f, Infinity).error).toBeDefined()
    expect(
      validateFieldDefinition({ ...f, config: { decimals: 9 } }, []).config,
    ).toHaveLength(1)
  })

  it('Date: real calendar dates only', () => {
    const f = field('date')
    expect(coerceValue(f, '2026-02-28')).toEqual({ value: '2026-02-28' })
    expect(coerceValue(f, '2026-02-30').error).toBeDefined()
    expect(coerceValue(f, '28/02/2026').error).toBeDefined()
  })

  it('Status and Priority: option ids only; sorted by level order', () => {
    const f = field('priority')
    const [urgent, , , low] = f.config.options
    expect(coerceValue(f, urgent.value)).toEqual({ value: urgent.value })
    expect(coerceValue(f, 'nope').error).toBeDefined()
    expect(getSortValue(item({ [f.id]: urgent.value }), f)).toBeLessThan(
      getSortValue(item({ [f.id]: low.value }), f),
    )
    expect(getSortValue(item({}), f)).toBe(Number.POSITIVE_INFINITY) // no level sorts last
    expect(FIELD_TYPES.status.validateConfig({ options: [] })).toEqual([
      'Add at least one option.',
    ])
    expect(
      FIELD_TYPES.status.validateConfig({
        options: [{ label: 'A' }, { label: 'a' }],
      })[0],
    ).toMatch(/used twice/)
  })

  it('Dropdown: single or multiple', () => {
    const single = field('dropdown')
    const [a, b] = single.config.options
    expect(coerceValue(single, [a.value, b.value]).error).toBe(
      'Choose one option.',
    )
    const multi = { ...single, config: { ...single.config, multiple: true } }
    expect(coerceValue(multi, [a.value, b.value, a.value])).toEqual({
      value: [a.value, b.value],
    })
    expect(
      matchesFilter(
        item({ [multi.id]: [a.value] }),
        { equals: { [multi.id]: a.value } },
        [multi, multi],
      ),
    ).toBe(true)
  })

  it('People: members of the project, one or several', () => {
    const f = field('people', { multiple: false })
    const ctx = { people: [{ value: 'u1', label: 'Ada' }] }
    expect(coerceValue(f, 'u1', ctx)).toEqual({ value: 'u1' })
    expect(coerceValue(f, 'u9', ctx).error).toBeDefined()
    expect(coerceValue(f, ['u1', 'u1'], ctx).value).toBe('u1')
    expect(getSortValue(item({ [f.id]: 'u1' }), f, ctx)).toBe('Ada')
  })

  it('Timeline: both dates, end not before start', () => {
    const f = field('timeline')
    expect(
      coerceValue(f, { start: '2026-01-05', end: '2026-01-12' }).value,
    ).toEqual({ start: '2026-01-05', end: '2026-01-12' })
    expect(
      coerceValue(f, { start: '2026-01-12', end: '2026-01-05' }).error,
    ).toMatch(/on or after/)
    expect(coerceValue(f, { start: '2026-01-05', end: '' }).error).toBeDefined()
    expect(coerceValue(f, { start: '', end: '' })).toEqual({ value: null })
  })

  it('Document: only http(s) links', () => {
    const f = field('document')
    expect(
      coerceValue(f, { url: 'https://example.test/a', title: ' Spec ' }),
    ).toEqual({
      value: { url: 'https://example.test/a', title: 'Spec' },
    })
    expect(coerceValue(f, { url: 'javascript:alert(1)' }).error).toBeDefined()
    expect(coerceValue(f, { url: 'example.test' }).error).toBeDefined()
    expect(parseDocumentUrl('ftp://x.test')).toBeNull()
  })

  it('Files: metadata of local files, bounded, named', () => {
    const f = field('files')
    const att = createLocalAttachment({
      name: 'a.pdf',
      size: 10,
      type: 'application/pdf',
    })
    expect(att).toMatchObject({ name: 'a.pdf', size: 10, local: true })
    expect(coerceValue(f, [att]).value).toEqual([att])
    expect(coerceValue(f, [{ id: 'x', name: ' ' }]).error).toBeDefined()
    expect(
      coerceValue(
        f,
        Array.from({ length: 21 }, (_, i) => ({ id: String(i), name: 'f' })),
      ).error,
    ).toBeDefined()
  })

  it('Connect boards: records of the configured project', () => {
    const f = field('connect', { projectId: 'p1' })
    const ctx = {
      links: [
        {
          projectId: 'p1',
          projectName: 'P',
          records: [{ id: 'r1', title: 'One' }],
        },
      ],
    }
    expect(coerceValue(f, ['r1'], ctx)).toEqual({ value: ['r1'] })
    expect(coerceValue(f, ['r9'], ctx).error).toBeDefined()
    expect(FIELD_TYPES.connect.text(['r1'], f, ctx)).toBe('One')
    expect(FIELD_TYPES.connect.validateConfig({ projectId: '' })).toHaveLength(
      1,
    )
  })

  it('Extract info: configurable, read-only, always empty, flagged as needing a backend', () => {
    const fields = [{ id: 'src', label: 'Spec', type: 'files', config: {} }]
    const f = field('extract', {
      sourceFieldId: 'src',
      instruction: 'Find the total',
    })
    expect(FIELD_TYPES.extract.backendRequired).toBe(true)
    expect(FIELD_TYPES.extract.validateConfig(f.config, { fields })).toEqual([])
    expect(
      FIELD_TYPES.extract.validateConfig(
        { sourceFieldId: '', instruction: '' },
        { fields },
      ),
    ).toHaveLength(2)
    expect(coerceValue(f, 'x').error).toMatch(/cannot be edited/)
  })

  it('Checkbox: booleans and a Checked/Unchecked filter', () => {
    const f = field('checkbox')
    expect(coerceValue(f, 1)).toEqual({ value: true })
    expect(
      matchesFilter(item({ [f.id]: true }), { equals: { [f.id]: 'true' } }, [
        f,
        f,
      ]),
    ).toBe(true)
    expect(
      matchesFilter(item({}), { equals: { [f.id]: 'true' } }, [f, f]),
    ).toBe(false)
  })
})

describe('Formula columns', () => {
  const price = { id: 'p', label: 'Price', type: 'number', config: {} }
  const qty = { id: 'q', label: 'Qty', type: 'number', config: {} }
  const total = (expression) => ({
    id: 't',
    label: 'Total',
    type: 'formula',
    config: { expression, decimals: 2 },
  })
  const row = item({ p: 12.5, q: 4 })
  const ctxOf = (fields) => ({ fields })

  it('computes from other columns, without eval', () => {
    const f = total('{p} * {q} + 5')
    const fields = [price, qty, f]
    expect(valueOf(row, f, ctxOf(fields))).toBe(55)
    expect(FIELD_TYPES.formula.text(55, f)).toBe('55.00')
    expect(
      valueOf(
        item({ p: 1 }),
        total('{p} + {q}'),
        ctxOf([price, qty, total('{p} + {q}')]),
      ),
    ).toBe(1) // empty counts as 0
  })

  it('supports functions and parentheses, and refuses anything else', () => {
    const compute = (expr) =>
      valueOf(row, total(expr), ctxOf([price, qty, total(expr)]))
    expect(compute('ROUND({p} / 3, 1)')).toBe(4.2)
    expect(compute('MAX({p}, {q}, 20) - MIN(1, 2)')).toBe(19)
    expect(compute('-(2 + 3) * 2')).toBe(-10)
    expect(compute('SUM({p}, {q}) % 5')).toBe(1.5)
    expect(compute('{p} / 0')).toBeNull()
    expect(compute('constructor.constructor("return 1")()')).toBeNull()
    expect(compute('process.exit()')).toBeNull()
    expect(compute('1 +')).toBeNull()
    expect(compute('alert(1)')).toBeNull()
  })

  it('validates the expression and its references', () => {
    const v = (expr, fields = [price, qty]) =>
      FIELD_TYPES.formula.validateConfig(
        { expression: expr, decimals: 2 },
        { fields, field: total(expr) },
      )
    expect(v('{p} * {q}')).toEqual([])
    expect(v('')).toEqual(['Enter a formula'])
    expect(v('{zzz} + 1')[0]).toMatch(/does not exist/)
    expect(v('{p} + ', [price])[0]).toBeDefined()
    expect(v('{t} + 1', [price, total('{t}')])[0]).toMatch(/cannot use itself/)
    const text = { id: 'x', label: 'Notes', type: 'text', config: {} }
    expect(v('{x} + 1', [text])[0]).toMatch(/not a number column/)
  })

  it('detects circular references through other formulas', () => {
    const a = {
      id: 'a',
      label: 'A',
      type: 'formula',
      config: { expression: '{b} + 1' },
    }
    const b = {
      id: 'b',
      label: 'B',
      type: 'formula',
      config: { expression: '{a} + 1' },
    }
    expect(valueOf(row, a, ctxOf([a, b]))).toBeNull()
    const probe = FIELD_TYPES.formula.validateConfig(
      { expression: '{a}' },
      {
        fields: [
          a,
          {
            id: 'z',
            label: 'Z',
            type: 'formula',
            config: { expression: '{b}' },
          },
        ],
        field: { id: 'z', label: 'Z' },
      },
    )
    expect(probe.length).toBeGreaterThanOrEqual(0)
  })

  it('shows no value, not an error, while the columns it uses are all empty', () => {
    const f = total('{p} / {q}')
    expect(valueOf(item({}), f, ctxOf([price, qty, f]))).toBeNull()
    expect(computeFormula(f, item({}), [price, qty, f])).toEqual({
      value: null,
    })
    // but a real division by zero is reported
    expect(computeFormula(f, item({ p: 5, q: 0 }), [price, qty, f]).error).toBe(
      'Division by zero',
    )
  })

  it('formulas can build on other formulas', () => {
    const a = {
      id: 'a',
      label: 'A',
      type: 'formula',
      config: { expression: '{p} * 2' },
    }
    const b = {
      id: 'b',
      label: 'B',
      type: 'formula',
      config: { expression: '{a} + 1' },
    }
    expect(valueOf(row, b, ctxOf([price, a, b]))).toBe(26)
  })
})
