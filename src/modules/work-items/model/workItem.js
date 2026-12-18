// The common work-item model, shared by the grid today and by future Board,
// Calendar, Gantt and Timeline views. A provisional UI-side shape, NOT a
// backend contract: the real API shape will be mapped to it at the module's
// API boundary.
//
// @typedef {object} WorkItem
// @property {string} id       Stable identifier.
// @property {string} groupId  The group (section) the item belongs to.
// @property {string|null} parentId  Parent item (a subtask has one), else null.
// @property {Record<string, unknown>} values  Field values keyed by field id,
//   built-in and custom fields alike (the title is just the first field).
//
// @typedef {object} WorkItemGroup
// @property {string} id
// @property {string} name
//
// @typedef {object} FieldDefinition
// @property {string} id
// @property {string} label
// @property {'text'|'number'|'date'|'checkbox'|'select'|'person'|'tags'} type
// @property {{ value: string, label: string, variant?: string }[]} [options]
//   For select and person fields. `variant` is a Badge variant for selects.
// @property {number} [width]
// @property {boolean} [editable]  Default true.
// @property {boolean} [sortable]  Default true.
//
// Sibling order is the array order of the flat items list; groups are ordered
// by their own array. The first field is the title field: the grid shows the
// row controls (selection, expand, indentation) in the first visible column.

import { getDescendantIds } from './hierarchy'

/** Returns a new items array with one field value replaced. */
export function updateItemValue(items, itemId, fieldId, value) {
  return items.map((item) =>
    item.id === itemId
      ? { ...item, values: { ...item.values, [fieldId]: value } }
      : item,
  )
}

/** Moves a group before another (or last when `beforeGroupId` is null). */
export function moveGroup(groups, { groupId, beforeGroupId = null }) {
  const moving = groups.find((group) => group.id === groupId)
  if (!moving) return groups
  const rest = groups.filter((group) => group.id !== groupId)
  const index = beforeGroupId
    ? rest.findIndex((group) => group.id === beforeGroupId)
    : -1
  if (index === -1) return [...rest, moving]
  return [...rest.slice(0, index), moving, ...rest.slice(index)]
}

const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Appends a new item (last in its group) with the given title and values. */
export function addItem(items, { groupId, parentId = null, values }) {
  const item = { id: newId('wi'), groupId, parentId, values: { ...values } }
  return { items: [...items, item], item }
}

/** Appends a subtask (last under its parent), in the parent's section. */
export function addSubtask(items, { parentId, values }) {
  const parent = items.find((item) => item.id === parentId)
  if (!parent) return { items, item: null }
  // after the end of the parent's subtree, so it lands last among its subtasks
  const subtree = new Set([parentId, ...getDescendantIds(items, parentId)])
  const item = {
    id: newId('wi'),
    groupId: parent.groupId,
    parentId,
    values: { ...values },
  }
  const last = items.findLastIndex((i) => subtree.has(i.id))
  return {
    items: [...items.slice(0, last + 1), item, ...items.slice(last + 1)],
    item,
  }
}

/**
 * Adds a task right after `afterId` and its subtasks, with the same section and
 * parent ("Create new task below").
 */
export function addItemAfter(items, afterId, values) {
  const after = items.find((item) => item.id === afterId)
  if (!after) return { items, item: null }
  const subtree = new Set([afterId, ...getDescendantIds(items, afterId)])
  const item = {
    id: newId('wi'),
    groupId: after.groupId,
    parentId: after.parentId,
    values: { ...values },
  }
  const last = items.findLastIndex((i) => subtree.has(i.id))
  return {
    items: [...items.slice(0, last + 1), item, ...items.slice(last + 1)],
    item,
  }
}

/** Removes an item and all its descendants. */
export function removeItem(items, itemId) {
  const doomed = new Set([itemId])
  let grew = true
  while (grew) {
    grew = false
    for (const item of items) {
      if (!doomed.has(item.id) && item.parentId && doomed.has(item.parentId)) {
        doomed.add(item.id)
        grew = true
      }
    }
  }
  return items.filter((item) => !doomed.has(item.id))
}

/** Copies an item with its subtree right after it, under the same parent. */
export function duplicateItem(items, itemId, titleFieldId) {
  const source = items.find((item) => item.id === itemId)
  if (!source) return items
  const ids = new Map()
  const subtree = []
  const walk = (id) => {
    for (const item of items) {
      if (item.id === id || item.parentId === id) {
        if (!ids.has(item.id)) {
          ids.set(item.id, newId('wi'))
          subtree.push(item)
          if (item.id !== id) walk(item.id)
        }
      }
    }
  }
  ids.set(source.id, newId('wi'))
  subtree.push(source)
  walk(source.id)
  const copies = subtree.map((item) => ({
    ...item,
    id: ids.get(item.id),
    parentId: item.id === source.id ? source.parentId : ids.get(item.parentId),
    values: {
      ...item.values,
      ...(item.id === source.id
        ? { [titleFieldId]: `${item.values[titleFieldId]} (copy)` }
        : {}),
    },
  }))
  const at = items.findIndex((item) => item.id === itemId)
  return [...items.slice(0, at + 1), ...copies, ...items.slice(at + 1)]
}

/** Adds a section (group) at the end. */
export function addGroup(groups, name) {
  const group = { id: newId('g'), name }
  return { groups: [...groups, group], group }
}
