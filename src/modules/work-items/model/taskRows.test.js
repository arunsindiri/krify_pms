// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildTaskRows, emptyRowId, groupRowId } from './taskRows'
import { fields, groups, items } from './testFixture'

const build = (view = {}, extra = {}) =>
  buildTaskRows({ groups, items, fields, view, ...extra })
const ids = (rows) => rows.map((r) => r.id)

describe('buildTaskRows', () => {
  it('produces group, item and empty rows with collapsed items by default', () => {
    const rows = build()
    expect(ids(rows)).toEqual([
      groupRowId('g1'),
      'a',
      'b',
      groupRowId('g2'),
      'c',
      groupRowId('g3'),
      emptyRowId('g3'),
    ])
    expect(rows[0]).toMatchObject({
      kind: 'group',
      expanded: true,
      data: { name: 'Alpha', count: 4 },
    })
    expect(rows[1]).toMatchObject({
      kind: 'item',
      depth: 0,
      expandable: true,
      expanded: false,
      selection: 'none',
    })
    expect(rows[2]).toMatchObject({ expandable: false })
    expect(rows.at(-1)).toEqual({ id: 'empty:g3', kind: 'empty', data: null })
  })

  it('expands items and collapses groups from the view', () => {
    const rows = build({
      expanded: { a: true, a1: true, [groupRowId('g2')]: false },
    })
    expect(ids(rows)).toEqual([
      groupRowId('g1'),
      'a',
      'a1',
      'a11',
      'b',
      groupRowId('g2'),
      groupRowId('g3'),
      emptyRowId('g3'),
    ])
    expect(rows.find((r) => r.id === 'a11')).toMatchObject({ depth: 2 })
    expect(rows.find((r) => r.id === groupRowId('g2'))).toMatchObject({
      expanded: false,
    })
  })

  it('sorts siblings per level and keeps group order', () => {
    const asc = build({
      expanded: { a: true },
      sorting: { columnId: 'estimate', direction: 'asc' },
    })
    expect(ids(asc).slice(0, 4)).toEqual([groupRowId('g1'), 'b', 'a', 'a1'])
    const desc = build({ sorting: { columnId: 'estimate', direction: 'desc' } })
    expect(ids(desc).slice(0, 3)).toEqual([groupRowId('g1'), 'a', 'b'])
    expect(build({ sorting: { columnId: 'nope', direction: 'asc' } })).toEqual(
      build(),
    )
  })

  it('filters keeping ancestors and expands everything while filtering', () => {
    const rows = build({ filter: { text: 'nested' } })
    expect(ids(rows).filter((id) => !id.includes(':'))).toEqual([
      'a',
      'a1',
      'a11',
    ])
    const byStatus = build({ filter: { equals: { status: 'done' } } })
    expect(ids(byStatus).filter((id) => !id.includes(':'))).toEqual(['a'])
  })

  it('reports hierarchical selection states', () => {
    const rows = build({
      expanded: { a: true },
      selected: { a1: true, a11: true },
    })
    expect(rows.find((r) => r.id === 'a').selection).toBe('some')
    expect(rows.find((r) => r.id === 'a1').selection).toBe('all')
    const all = build({ selected: { a: true, a1: true, a11: true } })
    expect(all.find((r) => r.id === 'a').selection).toBe('all')
  })

  it('marks rows draggable only when the permission hook says so', () => {
    const rows = build({}, { isDraggable: (item) => item.id !== 'b' })
    expect(rows.find((r) => r.id === 'b').draggable).toBe(false)
    expect(rows.find((r) => r.id === 'a').draggable).toBe(true)
    expect(build().find((r) => r.id === 'a').draggable).toBeUndefined()
  })

  it('handles no items and no groups', () => {
    expect(buildTaskRows({ groups: [], items: [], fields, view: {} })).toEqual(
      [],
    )
  })

  it('places an inline create row after the visible subtasks of the task', () => {
    const view = { expanded: { a: true } }
    const rows = buildTaskRows({
      groups,
      items,
      fields,
      view,
      creatingUnder: 'a',
    })
    const ids = rows.map((r) => r.id)
    // a > a1 (collapsed, so a11 hidden) > create row, then b
    expect(ids.slice(ids.indexOf('a'), ids.indexOf('b') + 1)).toEqual([
      'a',
      'a1',
      'create:a',
      'b',
    ])
    expect(rows.find((r) => r.id === 'create:a')).toMatchObject({
      kind: 'create',
      depth: 1,
      data: { parentId: 'a' },
    })
  })

  it('puts the create row right under a task without subtasks, and ignores a hidden parent', () => {
    const rows = buildTaskRows({
      groups,
      items,
      fields,
      view: {},
      creatingUnder: 'b',
    })
    const ids = rows.map((r) => r.id)
    expect(ids[ids.indexOf('b') + 1]).toBe('create:b')
    const hidden = buildTaskRows({
      groups,
      items,
      fields,
      view: { expanded: { 'group:g1': false } },
      creatingUnder: 'b',
    })
    expect(hidden.some((r) => r.kind === 'create')).toBe(false)
  })
})
