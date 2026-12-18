// Checklists of a task: named lists of items that are ticked off. Pure; every
// function returns the new `details.checklists` array (never mutates). The
// shape is provisional, not a backend contract.
//
// checklist: { id, title, items: [{ id, text, done }] }
const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

const mapList = (lists, id, change) =>
  lists.map((list) => (list.id === id ? change(list) : list))

/** Adds an empty checklist (a blank title is "Checklist"). */
export const addChecklist = (lists, title) => [
  ...lists,
  { id: newId('cl'), title: title.trim() || 'Checklist', items: [] },
]

export const renameChecklist = (lists, id, title) =>
  title.trim()
    ? mapList(lists, id, (l) => ({ ...l, title: title.trim() }))
    : lists

export const removeChecklist = (lists, id) => lists.filter((l) => l.id !== id)

/** Adds an item at the end; a blank text adds nothing. */
export const addChecklistItem = (lists, id, text) =>
  text.trim()
    ? mapList(lists, id, (l) => ({
        ...l,
        items: [
          ...l.items,
          { id: newId('ci'), text: text.trim(), done: false },
        ],
      }))
    : lists

export const toggleChecklistItem = (lists, id, itemId) =>
  mapList(lists, id, (l) => ({
    ...l,
    items: l.items.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)),
  }))

export const removeChecklistItem = (lists, id, itemId) =>
  mapList(lists, id, (l) => ({
    ...l,
    items: l.items.filter((i) => i.id !== itemId),
  }))

/** `{ done, total }` over every item of every checklist. */
export function checklistProgress(lists) {
  const items = lists.flatMap((l) => l.items)
  return { done: items.filter((i) => i.done).length, total: items.length }
}
