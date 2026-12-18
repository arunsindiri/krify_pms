// Translates what the grid reports (a drop on a row, or a keyboard intent)
// into a work-item move, and validates it. Pure. Business rules that are not
// confirmed (nesting depth, task conversion, permissions) are options, not
// constants.
import {
  applyMove as applyItemMove,
  canMove,
  resolveDrop,
  resolveDropOnGroup,
  resolveIndent,
  resolveOutdent,
} from './movement'
import { groupRowId } from './taskRows'

const GROUP_PREFIX = 'group:'
const EMPTY_PREFIX = 'empty:'

const REJECTION_MESSAGES = {
  cycle: 'An item cannot be moved under itself or one of its own subtasks.',
  'self-parent': 'An item cannot be moved under itself.',
  'max-depth': 'That would exceed the maximum nesting depth.',
  'parent-in-other-group': 'A parent must be in the same group.',
  'unknown-item': 'That item no longer exists.',
  'unknown-parent': 'That parent no longer exists.',
  'sorted-reorder': 'Clear sorting to reorder items.',
  'not-allowed': 'You cannot move this item.',
  'no-move': 'No move is available in that direction.',
}

export function describeMoveRejection(reason) {
  return REJECTION_MESSAGES[reason] ?? 'That move is not allowed.'
}

const isGroupRow = (id) => id.startsWith(GROUP_PREFIX)
const isEmptyRow = (id) => id.startsWith(EMPTY_PREFIX)

function sameParentReorder(items, move) {
  const item = items.find((i) => i.id === move.id)
  return (
    item &&
    item.groupId === move.toGroupId &&
    (item.parentId ?? null) === (move.toParentId ?? null)
  )
}

function finishItemMove(items, move, { sorting, maxDepth, canMoveItem }) {
  if (!move) return { rejected: 'no-move' }
  const item = items.find((i) => i.id === move.id)
  if (item && canMoveItem && !canMoveItem(item))
    return { rejected: 'not-allowed' }
  if (sorting && sameParentReorder(items, move))
    return { rejected: 'sorted-reorder' }
  const verdict = canMove(items, move, { maxDepth })
  return verdict.ok ? { move } : { rejected: verdict.reason }
}

function groupMove(groups, groupId, targetGroupId, placement) {
  if (groupId === targetGroupId) return { rejected: 'no-move' }
  const at = groups.findIndex((g) => g.id === targetGroupId)
  if (at === -1) return { rejected: 'no-move' }
  const beforeGroupId =
    placement === 'before' ? targetGroupId : (groups[at + 1]?.id ?? null)
  return { group: { groupId, beforeGroupId } }
}

/**
 * @param {object} args
 * @param {object[]} args.items
 * @param {object[]} args.groups
 * @param {{ rowId: string, targetId?: string, placement?: string, intent?: string }} args.payload
 *   What DataGrid's onRowMove reports.
 * @param {object | null} [args.sorting] Active sorting: reordering siblings is
 *   rejected while a sort is applied (provisional rule, see below).
 * @param {number | null} [args.maxDepth] Only when the product confirms one.
 * @param {(item: object) => boolean} [args.canMoveItem] Permission hook.
 * @returns {{ move: object } | { group: object } | { rejected: string }}
 *   `move` is { id, toGroupId, toParentId, beforeId }; `group` is
 *   { groupId, beforeGroupId }.
 */
export function resolveGridMove({
  items,
  groups,
  payload,
  sorting = null,
  maxDepth = null,
  canMoveItem,
}) {
  const options = { sorting, maxDepth, canMoveItem }
  const { rowId, targetId, placement, intent } = payload

  // --- a group is being moved --------------------------------------------
  if (isGroupRow(rowId)) {
    const groupId = rowId.slice(GROUP_PREFIX.length)
    const index = groups.findIndex((g) => g.id === groupId)
    if (intent === 'up' || intent === 'down') {
      const target = groups[index + (intent === 'up' ? -1 : 1)]
      return target
        ? groupMove(
            groups,
            groupId,
            target.id,
            intent === 'up' ? 'before' : 'after',
          )
        : { rejected: 'no-move' }
    }
    if (targetId && isGroupRow(targetId)) {
      return groupMove(
        groups,
        groupId,
        targetId.slice(GROUP_PREFIX.length),
        placement,
      )
    }
    return { rejected: 'no-move' }
  }

  const item = items.find((i) => i.id === rowId)
  if (!item) return { rejected: 'unknown-item' }

  // --- keyboard intents ------------------------------------------------------
  if (intent) {
    if (intent === 'deeper')
      return finishItemMove(items, resolveIndent(items, rowId), options)
    if (intent === 'shallower')
      return finishItemMove(items, resolveOutdent(items, rowId), options)
    if (intent === 'previous-container' || intent === 'next-container') {
      const at = groups.findIndex((g) => g.id === item.groupId)
      const group = groups[at + (intent === 'previous-container' ? -1 : 1)]
      return group
        ? finishItemMove(
            items,
            resolveDropOnGroup(items, { sourceId: rowId, groupId: group.id }),
            options,
          )
        : { rejected: 'no-move' }
    }
    // up / down among siblings
    const siblings = items.filter(
      (i) =>
        i.groupId === item.groupId &&
        (i.parentId ?? null) === (item.parentId ?? null),
    )
    const neighbour =
      siblings[
        siblings.findIndex((i) => i.id === rowId) + (intent === 'up' ? -1 : 1)
      ]
    if (!neighbour) return { rejected: 'no-move' }
    return finishItemMove(
      items,
      resolveDrop(items, {
        sourceId: rowId,
        targetId: neighbour.id,
        placement: intent === 'up' ? 'before' : 'after',
      }),
      options,
    )
  }

  // --- a drop on a row -------------------------------------------------------
  if (!targetId) return { rejected: 'no-move' }
  if (isGroupRow(targetId)) {
    return finishItemMove(
      items,
      resolveDropOnGroup(items, {
        sourceId: rowId,
        groupId: targetId.slice(GROUP_PREFIX.length),
      }),
      options,
    )
  }
  if (isEmptyRow(targetId)) {
    return finishItemMove(
      items,
      resolveDropOnGroup(items, {
        sourceId: rowId,
        groupId: targetId.slice(EMPTY_PREFIX.length),
      }),
      options,
    )
  }
  return finishItemMove(
    items,
    resolveDrop(items, { sourceId: rowId, targetId, placement }),
    options,
  )
}

/** Applies a validated item move to the flat list (see movement.js). */
export const applyMove = applyItemMove

export { groupRowId }
