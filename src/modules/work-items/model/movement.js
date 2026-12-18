// Pure movement rules for work items: validation, application and the
// translation of "dropped here" / keyboard intents into a move. No UI imports.
// Nesting depth is NOT fixed: pass `maxDepth` (levels, root = 1) only when the
// product confirms a limit; the default is no limit.
import { getDescendantIds } from './hierarchy'

function depthOf(byId, id) {
  let depth = 0
  let cursor = byId.get(id)
  while (cursor?.parentId) {
    depth += 1
    cursor = byId.get(cursor.parentId)
    if (depth > 1000) break
  }
  return depth
}

function subtreeHeight(items, id) {
  const byId = new Map(items.map((i) => [i.id, i]))
  let max = 0
  for (const d of getDescendantIds(items, id)) {
    max = Math.max(max, depthOf(byId, d) - depthOf(byId, id))
  }
  return max
}

/**
 * Movement policy (PoC rules, provisional): an item can move to a group root
 * (`toParentId` null) or under another item of that group, unless that would
 * put it under itself or a descendant, or exceed `maxDepth` levels (when one is given).
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function canMove(
  items,
  { id, toGroupId, toParentId = null },
  { maxDepth = null } = {},
) {
  const byId = new Map(items.map((i) => [i.id, i]))
  if (!byId.has(id)) return { ok: false, reason: 'unknown-item' }
  if (toParentId) {
    const parent = byId.get(toParentId)
    if (!parent) return { ok: false, reason: 'unknown-parent' }
    if (parent.groupId !== toGroupId) {
      return { ok: false, reason: 'parent-in-other-group' }
    }
    if (toParentId === id) return { ok: false, reason: 'self-parent' }
    if (getDescendantIds(items, id).includes(toParentId)) {
      return { ok: false, reason: 'cycle' }
    }
    const newDepth = depthOf(byId, toParentId) + 1
    if (
      maxDepth !== null &&
      newDepth + subtreeHeight(items, id) + 1 > maxDepth
    ) {
      return { ok: false, reason: 'max-depth' }
    }
  }
  return { ok: true }
}

/**
 * Returns a new items array with `id` and its descendants moved.
 * `beforeId` is a sibling at the destination; null puts it last.
 * Does not validate: call canMove first.
 */
export function applyMove(
  items,
  { id, toGroupId, toParentId = null, beforeId = null },
) {
  const subtreeIds = new Set([id, ...getDescendantIds(items, id)])
  const block = items
    .filter((i) => subtreeIds.has(i.id))
    .map((i) =>
      i.id === id
        ? { ...i, groupId: toGroupId, parentId: toParentId }
        : { ...i, groupId: toGroupId },
    )
  // Keep the moved item first in its block.
  block.sort((a, b) => (a.id === id ? -1 : b.id === id ? 1 : 0))
  const rest = items.filter((i) => !subtreeIds.has(i.id))
  let index
  if (beforeId && !subtreeIds.has(beforeId)) {
    index = rest.findIndex((i) => i.id === beforeId)
  } else {
    index = -1
  }
  if (index === -1) {
    // Last among the destination siblings: after the end of the last
    // sibling's subtree, or after the parent's subtree when it has no
    // children, or at the end of the group's items.
    const siblings = rest.filter(
      (i) => i.groupId === toGroupId && (i.parentId ?? null) === toParentId,
    )
    const anchorId = siblings.length
      ? siblings[siblings.length - 1].id
      : toParentId
    if (anchorId) {
      const anchorSubtree = new Set([
        anchorId,
        ...getDescendantIds(rest, anchorId),
      ])
      let last = rest.findIndex((i) => i.id === anchorId)
      rest.forEach((i, n) => {
        if (anchorSubtree.has(i.id)) last = Math.max(last, n)
      })
      index = last + 1
    } else {
      index = rest.length
    }
  }
  return [...rest.slice(0, index), ...block, ...rest.slice(index)]
}

/** Moves `id` before `beforeId` (or to the end) in a plain array. */
export function moveInArray(list, id, beforeId = null) {
  const moving = list.find((entry) => entry.id === id)
  if (!moving) return list
  const rest = list.filter((entry) => entry.id !== id)
  const index = beforeId ? rest.findIndex((e) => e.id === beforeId) : -1
  if (index === -1) return [...rest, moving]
  return [...rest.slice(0, index), moving, ...rest.slice(index)]
}

/**
 * Turns "dropped on a visible item row" into a move spec. The dragged item
 * becomes a sibling of the target (same group and parent), before it when
 * moving up and after it when moving down. Positions are resolved against the
 * full list, so hidden (filtered-out) siblings keep their place.
 */
export function resolveDrop(items, { sourceId, targetId, placement }) {
  const target = items.find((i) => i.id === targetId)
  if (!target) return null
  const toGroupId = target.groupId
  const toParentId = target.parentId ?? null
  if (placement === 'before') {
    return { id: sourceId, toGroupId, toParentId, beforeId: targetId }
  }
  const siblings = items.filter(
    (i) =>
      i.id !== sourceId &&
      i.groupId === toGroupId &&
      (i.parentId ?? null) === toParentId,
  )
  const index = siblings.findIndex((i) => i.id === targetId)
  return {
    id: sourceId,
    toGroupId,
    toParentId,
    beforeId: siblings[index + 1]?.id ?? null,
  }
}

/** Dropped on a group header: first top-level position of that group. */
export function resolveDropOnGroup(items, { sourceId, groupId }) {
  const first = items.find(
    (i) => i.id !== sourceId && i.groupId === groupId && !i.parentId,
  )
  return {
    id: sourceId,
    toGroupId: groupId,
    toParentId: null,
    beforeId: first?.id ?? null,
  }
}

/** Makes `id` the last child of its previous sibling (experimental indent). */
export function resolveIndent(items, id) {
  const item = items.find((i) => i.id === id)
  if (!item) return null
  const siblings = items.filter(
    (i) =>
      i.groupId === item.groupId &&
      (i.parentId ?? null) === (item.parentId ?? null),
  )
  const previous = siblings[siblings.findIndex((i) => i.id === id) - 1]
  if (!previous) return null
  return {
    id,
    toGroupId: item.groupId,
    toParentId: previous.id,
    beforeId: null,
  }
}

/** Moves `id` to sit right after its parent (experimental promote/outdent). */
export function resolveOutdent(items, id) {
  const item = items.find((i) => i.id === id)
  const parent = item?.parentId && items.find((i) => i.id === item.parentId)
  if (!parent) return null
  return resolveDrop(items, {
    sourceId: id,
    targetId: parent.id,
    placement: 'after',
  })
}
