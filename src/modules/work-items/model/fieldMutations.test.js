// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addField,
  dependentsOf,
  removeField,
  updateField,
} from '@/modules/work-items/model/fieldMutations'

const fields = [
  { id: 'title', label: 'Name', type: 'text', config: {} },
  { id: 'a', label: 'A', type: 'number', config: {} },
  { id: 'f', label: 'F', type: 'formula', config: { expression: '{a} * 2' } },
  {
    id: 'x',
    label: 'X',
    type: 'extract',
    config: { sourceFieldId: 'a', instruction: 'go' },
  },
]
const items = [
  { id: 'i1', groupId: 'g', parentId: null, values: { title: 'T', a: 3 } },
  { id: 'i2', groupId: 'g', parentId: 'i1', values: { title: 'S', a: 4 } },
]

describe('column mutations', () => {
  it('adds, renames and reconfigures without changing the id or type', () => {
    const added = addField(fields, {
      id: 'n',
      label: 'N',
      type: 'text',
      config: {},
    })
    expect(added).toHaveLength(5)
    const next = updateField(fields, 'a', {
      label: '  Amount ',
      config: { decimals: 2 },
    })
    expect(next[1]).toEqual({
      id: 'a',
      label: 'Amount',
      type: 'number',
      config: { decimals: 2 },
    })
    expect(next[0]).toBe(fields[0])
  })

  it('removes a column and its values from tasks and subtasks', () => {
    const result = removeField(fields, items, 'a')
    expect(result.fields.map((f) => f.id)).toEqual(['title', 'f', 'x'])
    expect(result.items.map((i) => i.values)).toEqual([
      { title: 'T' },
      { title: 'S' },
    ])
    expect(items[0].values.a).toBe(3) // inputs are not mutated
  })

  it('never removes the title column or an unknown one', () => {
    expect(removeField(fields, items, 'title')).toEqual({ fields, items })
    expect(removeField(fields, items, 'nope')).toEqual({ fields, items })
  })

  it('lists what depends on a column', () => {
    expect(dependentsOf('a', fields).map((f) => f.id)).toEqual(['f', 'x'])
    expect(dependentsOf('f', fields)).toEqual([])
  })
})
