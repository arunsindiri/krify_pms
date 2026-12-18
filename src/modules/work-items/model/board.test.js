// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { NO_STATUS, boardField, buildBoard, columnValue } from './board'

const status = {
  id: 'st',
  label: 'Status',
  type: 'status',
  config: {
    options: [
      { value: 'todo', label: 'To Do', color: 'gray' },
      { value: 'doing', label: 'In Progress', color: 'blue' },
      { value: 'done', label: 'Done', color: 'green' },
    ],
  },
}
const fields = [{ id: 'title', label: 'Name', type: 'text' }, status]
const item = (id, st, extra = {}) => ({
  id,
  groupId: 'g',
  parentId: extra.parentId ?? null,
  values: { title: id, st, ...extra.values },
})
const items = [
  item('a', 'todo'),
  item('b', 'doing'),
  item('c', 'doing'),
  item('d', 'done'),
  item('s', 'todo', { parentId: 'a' }),
]

describe('buildBoard', () => {
  it('finds the status column, and none for a project without one', () => {
    expect(boardField(fields)).toBe(status)
    expect(buildBoard({ items, fields: [fields[0]] })).toBeNull()
  })

  it('makes a column per status with its top-level tasks only', () => {
    const { columns } = buildBoard({ items, fields })
    expect(columns.map((c) => [c.label, c.items.map((i) => i.id)])).toEqual([
      ['To Do', ['a']],
      ['In Progress', ['b', 'c']],
      ['Done', ['d']],
    ])
  })

  it('adds a "No status" column only when a task has none', () => {
    const board = buildBoard({
      items: [...items, item('e', undefined)],
      fields,
    })
    expect(board.columns[0]).toMatchObject({
      id: NO_STATUS,
      label: 'No status',
    })
    expect(board.columns[0].items.map((i) => i.id)).toEqual(['e'])
    expect(columnValue(NO_STATUS)).toBe('')
    expect(columnValue('done')).toBe('done')
  })

  it('applies the filter and the sort of the view', () => {
    const filtered = buildBoard({
      items,
      fields,
      view: { filter: { text: 'b' } },
    })
    expect(filtered.columns.flatMap((c) => c.items.map((i) => i.id))).toEqual([
      'b',
    ])
    const sorted = buildBoard({
      items,
      fields,
      view: { sorting: { columnId: 'title', direction: 'desc' } },
    })
    expect(sorted.columns[1].items.map((i) => i.id)).toEqual(['c', 'b'])
  })
})
