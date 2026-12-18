// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addChecklist,
  addChecklistItem,
  checklistProgress,
  removeChecklist,
  removeChecklistItem,
  renameChecklist,
  toggleChecklistItem,
} from './taskChecklists'

describe('task checklists', () => {
  it('adds, renames and removes a checklist', () => {
    const lists = addChecklist([], '  Launch  ')
    expect(lists).toHaveLength(1)
    expect(lists[0]).toMatchObject({ title: 'Launch', items: [] })
    expect(addChecklist([], ' ')[0].title).toBe('Checklist')
    const id = lists[0].id
    expect(renameChecklist(lists, id, 'Go live')[0].title).toBe('Go live')
    expect(renameChecklist(lists, id, ' ')).toBe(lists)
    expect(removeChecklist(lists, id)).toEqual([])
  })

  it('adds, ticks and removes items without touching other lists', () => {
    let lists = addChecklist(addChecklist([], 'A'), 'B')
    const [a, b] = lists
    lists = addChecklistItem(lists, a.id, ' Write copy ')
    expect(lists[0].items[0]).toMatchObject({ text: 'Write copy', done: false })
    expect(addChecklistItem(lists, a.id, '  ')).toBe(lists)
    expect(lists[1]).toBe(b)
    const item = lists[0].items[0]
    lists = toggleChecklistItem(lists, a.id, item.id)
    expect(lists[0].items[0].done).toBe(true)
    lists = toggleChecklistItem(lists, a.id, item.id)
    expect(lists[0].items[0].done).toBe(false)
    expect(removeChecklistItem(lists, a.id, item.id)[0].items).toEqual([])
  })

  it('counts progress over all lists', () => {
    expect(checklistProgress([])).toEqual({ done: 0, total: 0 })
    const lists = [
      {
        id: 'a',
        title: 'A',
        items: [
          { id: '1', done: true },
          { id: '2', done: false },
        ],
      },
      { id: 'b', title: 'B', items: [{ id: '3', done: true }] },
    ]
    expect(checklistProgress(lists)).toEqual({ done: 2, total: 3 })
  })
})
