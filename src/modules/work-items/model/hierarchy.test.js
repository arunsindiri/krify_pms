// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildTree, filterNodes, flattenVisible, sortNodes } from './hierarchy'

const item = (id, groupId, parentId = null, extra = {}) => ({
  id,
  groupId,
  parentId,
  title: id,
  ...extra,
})

const groups = [
  { id: 'g1', name: 'One' },
  { id: 'g2', name: 'Two' },
  { id: 'g3', name: 'Empty' },
]
const items = [
  item('a', 'g1'),
  item('a1', 'g1', 'a'),
  item('a11', 'g1', 'a1'),
  item('a2', 'g1', 'a'),
  item('b', 'g1'),
  item('c', 'g2'),
]

const rowsFor = (list, opts = {}) => {
  const { roots } = buildTree(list)
  return flattenVisible({ groups, rootsByGroup: roots, expanded: {}, ...opts })
}
const ids = (rows) => rows.map((r) => r.id)

describe('buildTree / flattenVisible', () => {
  it('computes depth and keeps array order for siblings', () => {
    const { roots, nodes } = buildTree(items)
    expect(roots.get('g1').map((n) => n.item.id)).toEqual(['a', 'b'])
    expect(nodes.get('a11').depth).toBe(2)
    expect(nodes.get('a').children.map((n) => n.item.id)).toEqual(['a1', 'a2'])
  })

  it('shows group headers, collapsed parents and an empty marker', () => {
    expect(ids(rowsFor(items))).toEqual([
      'group:g1',
      'a',
      'b',
      'group:g2',
      'c',
      'group:g3',
      'empty:g3',
    ])
  })

  it('expands parents (indented) without changing row identity', () => {
    const rows = rowsFor(items, { expanded: { a: true, a1: true } })
    expect(ids(rows).slice(0, 6)).toEqual([
      'group:g1',
      'a',
      'a1',
      'a11',
      'a2',
      'b',
    ])
    expect(rows.find((r) => r.id === 'a11').depth).toBe(2)
    expect(rows.find((r) => r.id === 'a').isExpanded).toBe(true)
  })

  it('hides items of a collapsed group and keeps its count', () => {
    const rows = rowsFor(items, {
      collapsedGroups: { g1: true },
      totals: new Map([['g1', 5]]),
    })
    expect(ids(rows).slice(0, 2)).toEqual(['group:g1', 'group:g2'])
    expect(rows[0].count).toBe(5)
  })

  it('treats an item with a missing parent as a root', () => {
    const { roots } = buildTree([item('x', 'g1', 'missing')])
    expect(roots.get('g1')).toHaveLength(1)
  })
})

describe('filterNodes / sortNodes', () => {
  it('keeps matches and their ancestors only', () => {
    const { roots } = buildTree(items)
    const { roots: kept, matchedIds } = filterNodes(
      roots.get('g1'),
      (i) => i.id === 'a11',
    )
    expect(kept.map((n) => n.item.id)).toEqual(['a'])
    expect(kept[0].children.map((n) => n.item.id)).toEqual(['a1'])
    expect([...matchedIds]).toEqual(['a11'])
  })

  it('sorts siblings at each level and does not mutate', () => {
    const { roots } = buildTree(items)
    const sorted = sortNodes(roots.get('g1'), (x, y) =>
      y.id.localeCompare(x.id),
    )
    expect(sorted.map((n) => n.item.id)).toEqual(['b', 'a'])
    expect(sorted[1].children.map((n) => n.item.id)).toEqual(['a2', 'a1'])
    expect(roots.get('g1').map((n) => n.item.id)).toEqual(['a', 'b'])
  })
})
