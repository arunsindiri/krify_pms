// Dependencies between tasks. One record per link, stored on the task that
// comes SECOND (the successor): `{ itemId, type }` in its `details.dependencies`
// names the task that must come first (the predecessor). Both tasks see the
// link from their own side (`linksOf`): the successor is "Blocked by" the
// predecessor, the predecessor is "Blocking" the successor. Pure. A provisional
// UI shape, NOT a backend contract (the backend has no task API).
import { getDescendantIds } from './hierarchy'
import { ancestorsOf, detailsOf } from './taskDetails'

export const RELATIONS = Object.freeze([
  { id: 'blocked-by', label: 'Blocked by' },
  { id: 'blocking', label: 'Blocking' },
])

// The link types Figma shows (Add Dependencies). Finish-To-Start: the first
// task must finish before the second starts; Start-To-Start: both start
// together; Finish-To-Finish: both finish together.
export const DEPENDENCY_TYPES = Object.freeze([
  { id: 'FS', label: 'Finish-To-Start (FS)' },
  { id: 'SS', label: 'Start-To-Start (SS)' },
  { id: 'FF', label: 'Finish-To-Finish (FF)' },
])

/** Every link of the task as `{ other, relation, type }` from ITS point of view. */
export function linksOf(items, id) {
  const byId = new Map(items.map((i) => [i.id, i]))
  const links = []
  for (const dep of detailsOf(byId.get(id)).dependencies) {
    const other = byId.get(dep.itemId)
    if (other) links.push({ other, relation: 'blocked-by', type: dep.type })
  }
  for (const item of items) {
    if (item.id === id) continue
    for (const dep of detailsOf(item).dependencies) {
      if (dep.itemId === id)
        links.push({ other: item, relation: 'blocking', type: dep.type })
    }
  }
  return links
}

// Directed edges "predecessor -> successor", leaving out links between `pair`.
function edges(items, pair) {
  const out = []
  for (const item of items) {
    for (const dep of detailsOf(item).dependencies) {
      const between =
        pair && pair.includes(item.id) && pair.includes(dep.itemId)
      if (!between) out.push([dep.itemId, item.id])
    }
  }
  return out
}

/**
 * Whether the task may link to `otherId` as `relation`: not itself, not one of
 * its own parents or subtasks, and without making a loop. A link already set
 * between the two is replaced, so it does not count.
 */
export function canLink(items, itemId, otherId, relation) {
  if (itemId === otherId) return false
  const known = new Set(items.map((i) => i.id))
  if (!known.has(itemId) || !known.has(otherId)) return false
  const family = new Set([
    ...getDescendantIds(items, itemId),
    ...ancestorsOf(items, itemId).map((a) => a.id),
  ])
  if (family.has(otherId)) return false
  const [first, second] =
    relation === 'blocked-by' ? [otherId, itemId] : [itemId, otherId]
  const graph = edges(items, [itemId, otherId])
  // a loop exists when `first` can already be reached from `second`
  const seen = new Set()
  const stack = [second]
  while (stack.length) {
    const node = stack.pop()
    if (node === first) return false
    if (seen.has(node)) continue
    seen.add(node)
    for (const [a, b] of graph) if (a === node) stack.push(b)
  }
  return true
}

/**
 * What to store so that `itemId` has exactly the `selected` links (the result
 * of the Add Dependencies modal): `[{ itemId, patch }]`, one per task whose
 * `dependencies` change. Links to tasks that are not selected are removed, and
 * a link between two tasks is always replaced, never duplicated.
 * @param {object[]} items
 * @param {string} itemId
 * @param {{ otherId: string, relation: 'blocked-by' | 'blocking', type: string }[]} selected
 */
export function applyLinks(items, itemId, selected) {
  const chosen = new Map(selected.map((s) => [s.otherId, s]))
  const patches = []
  for (const item of items) {
    const own = detailsOf(item).dependencies
    let next
    if (item.id === itemId) {
      // this task is the successor of every task it is "blocked by"
      next = selected
        .filter((s) => s.relation === 'blocked-by')
        .map((s) => ({ itemId: s.otherId, type: s.type }))
    } else {
      // another task is the successor of this one when chosen as "blocking"
      next = own.filter((d) => d.itemId !== itemId)
      const pick = chosen.get(item.id)
      if (pick?.relation === 'blocking') next.push({ itemId, type: pick.type })
    }
    if (JSON.stringify(next) !== JSON.stringify(own)) {
      patches.push({ itemId: item.id, patch: { dependencies: next } })
    }
  }
  return patches
}
