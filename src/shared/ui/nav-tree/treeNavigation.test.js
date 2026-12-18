// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { keyAction, pathTo, visibleItems } from './treeNavigation'

const nodes = [
  { id: 'a' },
  {
    id: 'b',
    children: [
      { id: 'b1', children: [{ id: 'b1x' }, { id: 'n', kind: 'note' }] },
      { id: 'sk', kind: 'skeleton' },
      { id: 'b2' },
    ],
  },
  { id: 'c', expandable: true },
]
const ids = (items) => items.map((i) => i.node.id)

describe('tree navigation', () => {
  it('lists only visible, focusable items with parent and level', () => {
    expect(ids(visibleItems(nodes, {}))).toEqual(['a', 'b', 'c'])
    const open = visibleItems(nodes, { b: true, b1: true })
    expect(ids(open)).toEqual(['a', 'b', 'b1', 'b1x', 'b2', 'c'])
    expect(open[3]).toMatchObject({ parentId: 'b1', level: 3 })
  })

  it('finds the path to a node', () => {
    expect(pathTo(nodes, 'b1x')).toEqual(['b', 'b1', 'b1x'])
    expect(pathTo(nodes, 'zzz')).toEqual([])
  })

  it('moves with the arrows, Home and End', () => {
    const items = visibleItems(nodes, { b: true })
    expect(keyAction('ArrowDown', items, 0, {})).toEqual({ focus: 'b' })
    expect(keyAction('ArrowUp', items, 0, {})).toBeNull()
    expect(keyAction('End', items, 0, {})).toEqual({ focus: 'c' })
    expect(keyAction('Home', items, 3, {})).toEqual({ focus: 'a' })
  })

  it('expands, enters, collapses and leaves with Right and Left', () => {
    const closed = visibleItems(nodes, {})
    expect(keyAction('ArrowRight', closed, 1, {})).toEqual({ expand: 'b' })
    expect(keyAction('ArrowRight', closed, 2, {})).toEqual({ expand: 'c' }) // expandable, not loaded yet
    const expanded = { b: true }
    const open = visibleItems(nodes, expanded)
    expect(keyAction('ArrowRight', open, 1, expanded)).toEqual({ focus: 'b1' })
    expect(keyAction('ArrowLeft', open, 1, expanded)).toEqual({ collapse: 'b' })
    expect(keyAction('ArrowLeft', open, 2, expanded)).toEqual({ focus: 'b' })
    expect(keyAction('ArrowLeft', open, 0, expanded)).toBeNull()
    expect(keyAction('x', open, 0, expanded)).toBeNull()
  })
})
