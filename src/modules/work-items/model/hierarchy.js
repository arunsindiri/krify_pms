// Pure hierarchy transformation for work items. No React, no DOM, no library
// imports: it is shared by the grid today and by future Board, Calendar, Gantt
// and Timeline views.
//
// Work-item shape (see workItem.js): { id, groupId, parentId, values }.
// Sibling order is the array order of the flat `items` list. A subtask is an
// item with a parent; there is no separate subtask type.

/**
 * Builds the tree for every group.
 * @returns {{ roots: Map<string, object[]>, nodes: Map<string, object> }}
 *   nodes: { item, depth, children }. Orphans (missing parent) become roots.
 */
export function buildTree(items) {
  const nodes = new Map()
  for (const item of items) nodes.set(item.id, { item, depth: 0, children: [] })
  const roots = new Map()
  for (const item of items) {
    const node = nodes.get(item.id)
    const parent = item.parentId ? nodes.get(item.parentId) : undefined
    if (parent) {
      parent.children.push(node)
    } else {
      if (!roots.has(item.groupId)) roots.set(item.groupId, [])
      roots.get(item.groupId).push(node)
    }
  }
  const setDepth = (list, depth) => {
    for (const node of list) {
      node.depth = depth
      setDepth(node.children, depth + 1)
    }
  }
  for (const list of roots.values()) setDepth(list, 0)
  return { roots, nodes }
}

/**
 * Keeps nodes that match, plus their ancestors. Returns new node objects.
 * @returns {{ roots: object[], matchedIds: Set<string> }}
 */
export function filterNodes(nodes, predicate) {
  const matchedIds = new Set()
  const walk = (list) => {
    const kept = []
    for (const node of list) {
      const children = walk(node.children)
      const matches = predicate(node.item)
      if (matches) matchedIds.add(node.item.id)
      if (matches || children.length > 0) kept.push({ ...node, children })
    }
    return kept
  }
  return { roots: walk(nodes), matchedIds }
}

/** Sorts siblings at every level. Stable. Does not mutate. */
export function sortNodes(nodes, compare) {
  return [...nodes]
    .sort((a, b) => compare(a.item, b.item))
    .map((node) => ({ ...node, children: sortNodes(node.children, compare) }))
}

/**
 * Flattens groups and trees into the rows a grid renders.
 * Row kinds: 'group' (header), 'item', 'empty' (group with no visible items).
 * @param {object} args
 * @param {{ id: string, name: string }[]} args.groups In display order.
 * @param {Map<string, object[]>} args.rootsByGroup Possibly filtered/sorted.
 * @param {Record<string, boolean>} args.expanded Item id -> expanded.
 * @param {Record<string, boolean>} [args.collapsedGroups] Group id -> collapsed.
 * @param {Map<string, number>} [args.totals] Group id -> total item count.
 * @param {Set<string>|true} [args.forceExpanded] Ids shown expanded, or true for all (used while filtering).
 */
export function flattenVisible({
  groups,
  rootsByGroup,
  expanded,
  collapsedGroups = {},
  totals,
  forceExpanded,
}) {
  const rows = []
  for (const group of groups) {
    const roots = rootsByGroup.get(group.id) ?? []
    const collapsed = Boolean(collapsedGroups[group.id])
    rows.push({
      kind: 'group',
      id: `group:${group.id}`,
      group,
      collapsed,
      count: totals?.get(group.id) ?? countNodes(roots),
    })
    if (collapsed) continue
    if (roots.length === 0) {
      rows.push({ kind: 'empty', id: `empty:${group.id}`, groupId: group.id })
      continue
    }
    const walk = (list) => {
      for (const node of list) {
        const hasChildren = node.children.length > 0
        const isExpanded =
          hasChildren &&
          (Boolean(expanded[node.item.id]) ||
            forceExpanded === true ||
            Boolean(forceExpanded?.has?.(node.item.id)))
        rows.push({
          kind: 'item',
          id: node.item.id,
          item: node.item,
          depth: node.depth,
          hasChildren,
          isExpanded,
          groupId: group.id,
        })
        if (isExpanded) walk(node.children)
      }
    }
    walk(roots)
  }
  return rows
}

function countNodes(list) {
  let n = 0
  for (const node of list) n += 1 + countNodes(node.children)
  return n
}

/** Ids of every descendant of `id` (not including it). */
export function getDescendantIds(items, id) {
  const childrenOf = new Map()
  for (const item of items) {
    if (!item.parentId) continue
    if (!childrenOf.has(item.parentId)) childrenOf.set(item.parentId, [])
    childrenOf.get(item.parentId).push(item.id)
  }
  const out = []
  const stack = [...(childrenOf.get(id) ?? [])]
  while (stack.length) {
    const next = stack.pop()
    out.push(next)
    stack.push(...(childrenOf.get(next) ?? []))
  }
  return out
}

/** Number of items (all levels) per group. */
export function countByGroup(items) {
  const counts = new Map()
  for (const item of items) {
    counts.set(item.groupId, (counts.get(item.groupId) ?? 0) + 1)
  }
  return counts
}
