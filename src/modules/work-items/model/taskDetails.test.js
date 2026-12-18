import { describe, expect, it } from 'vitest'
import {
  ancestorsOf,
  canAddSubtask,
  depthOf,
  adjacentItems,
  detailsOf,
  normalizeTag,
  splitFields,
  subtaskProgress,
  updateItemDetails,
} from './taskDetails'
import { addSubtask } from './workItem'
import { items } from './testFixture'

describe('task details', () => {
  it('has every key even when the item has none', () => {
    expect(detailsOf(items[0])).toMatchObject({
      completed: false,
      comments: [],
      dependencies: [],
    })
  })

  it('updates details of one item and leaves the others alone', () => {
    const next = updateItemDetails(items, 'a', { completed: true })
    expect(detailsOf(next[0]).completed).toBe(true)
    expect(next[1]).toBe(items[1])
    expect(items[0].details).toBeUndefined()
  })

  it('finds parents and depth', () => {
    expect(ancestorsOf(items, 'a11').map((i) => i.id)).toEqual(['a', 'a1'])
    expect(depthOf(items, 'a11')).toBe(2)
    expect(depthOf(items, 'a')).toBe(0)
  })

  it('allows subtasks without a limit, or within maxDepth levels', () => {
    expect(canAddSubtask(items, 'a11')).toBe(true)
    expect(canAddSubtask(items, 'a', 2)).toBe(true)
    expect(canAddSubtask(items, 'a1', 2)).toBe(false)
  })

  it('counts completed direct subtasks', () => {
    const next = updateItemDetails(items, 'a1', { completed: true })
    expect(subtaskProgress(next, 'a')).toEqual({ done: 1, total: 1 })
    expect(subtaskProgress(next, 'b')).toEqual({ done: 0, total: 0 })
  })
})

describe('addSubtask', () => {
  it('adds last under the parent, in its section', () => {
    const { items: next, item } = addSubtask(items, {
      parentId: 'a',
      values: { title: 'New' },
    })
    expect(item).toMatchObject({ parentId: 'a', groupId: 'g1' })
    // after a's whole subtree (a1, a11), before b
    expect(next.map((i) => i.id)).toEqual(['a', 'a1', 'a11', item.id, 'b', 'c'])
  })

  it('does nothing for an unknown parent', () => {
    expect(addSubtask(items, { parentId: 'zzz', values: {} })).toEqual({
      items,
      item: null,
    })
  })
})

describe('splitFields', () => {
  const fields = [
    { id: 'title', type: 'text' },
    { id: 'who', type: 'people' },
    { id: 'due', type: 'date' },
    { id: 'pri', type: 'priority' },
    { id: 'st', type: 'status' },
    { id: 'team', type: 'people' },
    { id: 'start', type: 'date' },
    { id: 'notes', type: 'text' },
  ]
  it('takes the first column of each summary type and leaves the rest as custom', () => {
    const { summary, custom } = splitFields(fields)
    expect(summary.assignee.id).toBe('who')
    expect(summary.due.id).toBe('due')
    expect(summary.priority.id).toBe('pri')
    expect(summary.status.id).toBe('st')
    expect(custom.map((f) => f.id)).toEqual(['team', 'start', 'notes'])
  })

  it('copes with a project that lacks some of them', () => {
    const { summary, custom } = splitFields(fields.slice(0, 2))
    expect(summary.status).toBeUndefined()
    expect(summary.assignee.id).toBe('who')
    expect(custom).toEqual([])
  })
})

describe('tags and neighbours', () => {
  it('normalizes tags', () => {
    expect(normalizeTag(' User Module ')).toBe('#user-module')
    expect(normalizeTag('##UIUX')).toBe('#uiux')
    expect(normalizeTag('  # ')).toBe('')
  })

  it('finds the previous and next item in grid order', async () => {
    const { groups } = await import('./testFixture')
    // g1: a, a1, a11, b; g2: c
    expect(adjacentItems(items, groups, 'a1')).toMatchObject({
      prev: { id: 'a' },
      next: { id: 'a11' },
    })
    expect(adjacentItems(items, groups, 'a').prev).toBeNull()
    expect(adjacentItems(items, groups, 'c').next).toBeNull()
    expect(adjacentItems(items, groups, 'b').next.id).toBe('c')
  })
})
