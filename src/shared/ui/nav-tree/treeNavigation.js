// Pure rules of the navigation tree: which nodes are visible, and where each
// key moves. No React, no DOM.

/** Nodes that can take focus (not skeletons or notes). */
export const isItem = (node) => node.kind !== 'skeleton' && node.kind !== 'note'

/**
 * The visible items in display order, with their parent and level.
 * @param {object[]} nodes
 * @param {Record<string, boolean>} expanded
 * @returns {{ node: object, parentId: string | null, level: number }[]}
 */
export function visibleItems(nodes, expanded, parentId = null, level = 1) {
  const out = []
  for (const node of nodes) {
    if (!isItem(node)) continue
    out.push({ node, parentId, level })
    if (node.children && expanded[node.id]) {
      out.push(...visibleItems(node.children, expanded, node.id, level + 1))
    }
  }
  return out
}

/** The ids from the root down to the node `id`, or [] when it is not in the tree. */
export function pathTo(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return [node.id]
    const inside = node.children ? pathTo(node.children, id) : []
    if (inside.length) return [node.id, ...inside]
  }
  return []
}

/**
 * What a key does on the focused item: `{ focus: id }` to move focus,
 * `{ expand: id }` or `{ collapse: id }`, or null when the key is not handled.
 * Follows the WAI-ARIA tree pattern.
 */
export function keyAction(key, items, index, expanded) {
  const current = items[index]
  if (!current) return null
  const { node } = current
  const hasChildren = Boolean(node.children?.length) || node.expandable
  const open = Boolean(expanded[node.id])
  switch (key) {
    case 'ArrowDown':
      return items[index + 1] ? { focus: items[index + 1].node.id } : null
    case 'ArrowUp':
      return items[index - 1] ? { focus: items[index - 1].node.id } : null
    case 'Home':
      return { focus: items[0].node.id }
    case 'End':
      return { focus: items[items.length - 1].node.id }
    case 'ArrowRight':
      if (hasChildren && !open) return { expand: node.id }
      if (open && items[index + 1]?.parentId === node.id) {
        return { focus: items[index + 1].node.id }
      }
      return null
    case 'ArrowLeft':
      if (hasChildren && open) return { collapse: node.id }
      return current.parentId ? { focus: current.parentId } : null
    default:
      return null
  }
}
