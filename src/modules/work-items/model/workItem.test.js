// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { moveGroup, updateItemValue } from './workItem'
import { groups, items } from './testFixture'

describe('updateItemValue', () => {
  it('replaces one field value immutably and keeps order and other items', () => {
    const next = updateItemValue(items, 'b', 'title', 'Renamed')
    expect(next.map((i) => i.id)).toEqual(items.map((i) => i.id))
    expect(next.find((i) => i.id === 'b').values.title).toBe('Renamed')
    expect(next.find((i) => i.id === 'b').values.estimate).toBe(3)
    expect(items.find((i) => i.id === 'b').values.title).toBe('Bravo task')
    expect(next[0]).toBe(items[0])
  })

  it('adds a custom field value', () => {
    expect(
      updateItemValue(items, 'a', 'cf1', 'x').find((i) => i.id === 'a').values
        .cf1,
    ).toBe('x')
  })
})

describe('moveGroup', () => {
  it('moves before another group or last', () => {
    expect(
      moveGroup(groups, { groupId: 'g3', beforeGroupId: 'g1' }).map(
        (g) => g.id,
      ),
    ).toEqual(['g3', 'g1', 'g2'])
    expect(
      moveGroup(groups, { groupId: 'g1', beforeGroupId: null }).map(
        (g) => g.id,
      ),
    ).toEqual(['g2', 'g3', 'g1'])
    expect(
      moveGroup(groups, { groupId: 'g1', beforeGroupId: 'zz' }).map(
        (g) => g.id,
      ),
    ).toEqual(['g2', 'g3', 'g1'])
  })

  it('returns the same list for an unknown group', () => {
    expect(moveGroup(groups, { groupId: 'zz', beforeGroupId: 'g1' })).toBe(
      groups,
    )
  })
})

import {
  addItemAfter,
  addGroup,
  addItem,
  duplicateItem,
  removeItem,
} from '@/modules/work-items/model/workItem'

describe('item and section creation helpers', () => {
  const base = [
    { id: 'a', groupId: 'g', parentId: null, values: { title: 'A' } },
    { id: 'a1', groupId: 'g', parentId: 'a', values: { title: 'A1' } },
    { id: 'a11', groupId: 'g', parentId: 'a1', values: { title: 'A11' } },
    { id: 'b', groupId: 'g', parentId: null, values: { title: 'B' } },
  ]

  it('adds an item last in its group', () => {
    const { items, item } = addItem(base, {
      groupId: 'g',
      values: { title: 'N' },
    })
    expect(items.at(-1)).toBe(item)
    expect(item.parentId).toBeNull()
  })

  it('removes an item with all descendants', () => {
    expect(removeItem(base, 'a').map((i) => i.id)).toEqual(['b'])
  })

  it('duplicates a subtree right after the original with fresh ids', () => {
    const next = duplicateItem(base, 'a', 'title')
    expect(next).toHaveLength(7)
    expect(next.slice(0, 1)[0].id).toBe('a')
    const copies = next.slice(1, 4)
    expect(copies[0].values.title).toBe('A (copy)')
    expect(copies[0].parentId).toBeNull()
    expect(copies[1].parentId).toBe(copies[0].id)
    expect(copies[2].parentId).toBe(copies[1].id)
    expect(new Set(next.map((i) => i.id)).size).toBe(7)
  })

  it('adds a section', () => {
    const { groups, group } = addGroup([{ id: 'x', name: 'X' }], 'Y')
    expect(groups.at(-1)).toBe(group)
    expect(group.name).toBe('Y')
  })

  it('adds a task below another, after its subtasks, in the same section and parent', () => {
    const { items: next, item } = addItemAfter(base, 'a', { title: 'New' })
    expect(item).toMatchObject({ groupId: 'g', parentId: null })
    expect(next.map((i) => i.id).slice(0, 5)).toEqual([
      'a',
      'a1',
      'a11',
      item.id,
      'b',
    ])
    const sub = addItemAfter(base, 'a1', { title: 'Sub' })
    expect(sub.item.parentId).toBe('a')
    expect(addItemAfter(base, 'zzz', {})).toEqual({ items: base, item: null })
  })
})
