// What a task carries beyond its grid columns, and the pure rules around it.
// Details live on the item itself (`item.details`), next to `item.values`, so
// the grid and the Task Details panel read and write the same object: there is
// no second copy of a task. A provisional UI shape, NOT a backend contract.
//
// details: {
//   completed, startDate, collaborators[], description, estimateMinutes,
//   trackedMinutes, timerStartedAt, dependencies[] (see taskDependencies.js), attachments[],
//   comments[], activity[], tags[] ("#word"), checklists[]
//   (see taskChecklists.js)
// }
import { buildTree } from './hierarchy'

export const DETAIL_DEFAULTS = Object.freeze({
  completed: false,
  startDate: null,
  collaborators: [],
  description: '',
  estimateMinutes: null,
  trackedMinutes: 0,
  timerStartedAt: null,
  dependencies: [],
  attachments: [],
  comments: [],
  activity: [],
  tags: [],
  checklists: [],
})

/** The item's details with every key present. */
export const detailsOf = (item) => ({ ...DETAIL_DEFAULTS, ...item?.details })

/** Returns a new items array with some details of one item replaced. */
export function updateItemDetails(items, itemId, patch) {
  return items.map((item) =>
    item.id === itemId
      ? { ...item, details: { ...detailsOf(item), ...patch } }
      : item,
  )
}

export const childrenOf = (items, id) => items.filter((i) => i.parentId === id)

/** The item's parents from the top down (not including the item). */
export function ancestorsOf(items, id) {
  const byId = new Map(items.map((i) => [i.id, i]))
  const chain = []
  let cursor = byId.get(byId.get(id)?.parentId)
  while (cursor && chain.length < 1000) {
    chain.unshift(cursor)
    cursor = byId.get(cursor.parentId)
  }
  return chain
}

/** Nesting level of an item: 0 for a task, 1 for its subtask, and so on. */
export const depthOf = (items, id) => ancestorsOf(items, id).length

/** Whether a subtask may be added under the item (no limit unless `maxDepth`, in levels, is given). */
export const canAddSubtask = (items, id, maxDepth = null) =>
  maxDepth == null || depthOf(items, id) + 2 <= maxDepth

/** `{ done, total }` over the item's direct subtasks. */
export function subtaskProgress(items, id) {
  const subtasks = childrenOf(items, id)
  return {
    done: subtasks.filter((s) => detailsOf(s).completed).length,
    total: subtasks.length,
  }
}

export const COLLABORATORS_FIELD = Object.freeze({
  id: 'collaborators',
  label: 'Collaborators',
  type: 'people',
  config: { multiple: true },
  store: 'details',
})
export const START_DATE_FIELD = Object.freeze({
  id: 'startDate',
  label: 'Start date',
  type: 'date',
  display: 'short-date',
  store: 'details',
})

/** A tag as stored: lower case, "#" first, no spaces ("User Module" -> "#user-module"). */
export function normalizeTag(text) {
  const word = String(text ?? '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return word ? `#${word}` : ''
}

/**
 * The item before and after this one in the order the grid shows (sections in
 * order, each task followed by its subtasks), for the panel's previous and next.
 * @returns {{ prev: object | null, next: object | null }}
 */
export function adjacentItems(items, groups, id) {
  const { roots } = buildTree(items)
  const order = []
  const walk = (nodes) =>
    nodes.forEach((node) => {
      order.push(node.item)
      walk(node.children)
    })
  groups.forEach((group) => walk(roots.get(group.id) ?? []))
  const at = order.findIndex((item) => item.id === id)
  return { prev: order[at - 1] ?? null, next: order[at + 1] ?? null }
}

/**
 * Which project columns the panel's summary shows, and which are "custom
 * fields". The summary takes the first column of each of these types: Status,
 * Priority, People (the assignee) and Date (the due date); every other column
 * except the name is custom. Types, not ids, so any project's columns work.
 *
 * @param {{ id: string, type: string }[]} fields The project's columns (the first is the name).
 */
export function splitFields(fields) {
  const rest = fields.slice(1)
  const pick = (type) => rest.find((f) => f.type === type)
  const summary = {
    status: pick('status'),
    priority: pick('priority'),
    assignee: pick('people'),
    due: pick('date'),
  }
  const used = new Set(Object.values(summary).filter(Boolean))
  return { summary, custom: rest.filter((f) => !used.has(f)) }
}
