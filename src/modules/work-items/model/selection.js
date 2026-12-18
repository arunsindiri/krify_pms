// Pure hierarchical selection for work items: selecting an item selects its
// subtree. No UI imports.
import { getDescendantIds } from './hierarchy'

/**
 * Hierarchical selection: selecting an item selects its subtree.
 * @returns {Record<string, boolean>} new selection map
 */
export function toggleSelection(items, selected, id) {
  const ids = [id, ...getDescendantIds(items, id)]
  const turnOn = !selected[id]
  const next = { ...selected }
  for (const entry of ids) {
    if (turnOn) next[entry] = true
    else delete next[entry]
  }
  return next
}

/** 'all' | 'some' | 'none' for an item and its subtree. */
export function getSelectionState(items, selected, id) {
  const ids = [id, ...getDescendantIds(items, id)]
  const count = ids.filter((entry) => selected[entry]).length
  if (count === 0) return 'none'
  return count === ids.length ? 'all' : 'some'
}

/**
 * Selection state of every node in one pass: 'all' | 'some' | 'none'.
 * A node is 'all' when it and its whole subtree are selected.
 * @returns {Map<string, 'all'|'some'|'none'>}
 */
export function computeSelectionStates(rootsByGroup, selected) {
  const states = new Map()
  const walk = (node) => {
    let total = 1
    let on = selected[node.item.id] ? 1 : 0
    for (const child of node.children) {
      const [childTotal, childOn] = walk(child)
      total += childTotal
      on += childOn
    }
    states.set(node.item.id, on === 0 ? 'none' : on === total ? 'all' : 'some')
    return [total, on]
  }
  for (const roots of rootsByGroup.values()) roots.forEach(walk)
  return states
}
