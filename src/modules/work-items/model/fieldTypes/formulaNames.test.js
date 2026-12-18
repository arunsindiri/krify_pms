// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  formulaFromLabels,
  formulaToLabels,
  computeFormula,
  formulasUsing,
} from '@/modules/work-items/model/fieldTypes/formula'
import {
  FormulaError,
  parseFormula,
} from '@/modules/work-items/model/fieldTypes/formulaParser'

const fields = [
  { id: 'fld_1', label: 'Price', type: 'number', config: {} },
  { id: 'fld_2', label: 'Qty', type: 'number', config: {} },
]

describe('formulas refer to columns by id', () => {
  it('converts names to ids and back, so a rename never breaks a formula', () => {
    const { expression, unknown } = formulaFromLabels(
      '{price} * {Qty} + {Nope}',
      fields,
    )
    expect(expression).toBe('{fld_1} * {fld_2} + {Nope}')
    expect(unknown).toEqual(['Nope'])
    expect(formulaToLabels('{fld_1} * 2', fields)).toBe('{Price} * 2')
    const renamed = [{ ...fields[0], label: 'Unit price' }, fields[1]]
    expect(formulaToLabels('{fld_1} * 2', renamed)).toBe('{Unit price} * 2')
    const f = {
      id: 'fld_3',
      type: 'formula',
      config: { expression: '{fld_1} * 2' },
    }
    expect(
      computeFormula(f, { values: { fld_1: 4 } }, [...renamed, f]).value,
    ).toBe(8)
  })

  it('finds the formulas that use a column', () => {
    const f = {
      id: 'fld_3',
      label: 'T',
      type: 'formula',
      config: { expression: '{fld_1} * 2' },
    }
    expect(formulasUsing('fld_1', [...fields, f]).map((x) => x.id)).toEqual([
      'fld_3',
    ])
    expect(formulasUsing('fld_2', [...fields, f])).toEqual([])
  })
})

describe('the formula parser', () => {
  it('rejects malformed input with safe messages', () => {
    for (const bad of [
      '',
      '  ',
      '1 +',
      '(1',
      '1 2',
      '{',
      '{}',
      'foo(1)',
      'ROUND()',
      'ABS(1,2)',
      '1 $ 2',
      'x'.repeat(501),
    ]) {
      expect(() => parseFormula(bad)).toThrow(FormulaError)
    }
  })

  it('reads decimals and exponents', () => {
    expect(parseFormula('1.5e2')).toEqual({ kind: 'num', value: 150 })
    expect(parseFormula('.5')).toEqual({ kind: 'num', value: 0.5 })
  })
})
