// Turns work items and the view configuration into the flat rows the DataGrid
// renders. Pure: no React, no DOM. The grid never sees items or groups, only
// these descriptors.
import {
  buildTree,
  countByGroup,
  filterNodes,
  flattenVisible,
  sortNodes,
} from './hierarchy'
import {
  compareValues,
  getSortValue,
  isFilterActive,
  matchesFilter,
} from './fields'
import { computeSelectionStates } from './selection'

export const groupRowId = (groupId) => `group:${groupId}`
export const emptyRowId = (groupId) => `empty:${groupId}`
export const createRowId = (parentId) => `create:${parentId}`
export const createGroupRowId = (groupId) => `create-group:${groupId}`

/**
 * @param {object} args
 * @param {object[]} args.groups
 * @param {object[]} args.items
 * @param {object[]} args.fields
 * @param {{ sorting?: { columnId: string, direction: string } | null,
 *   filter?: object, expanded?: Record<string, boolean>,
 *   selected?: Record<string, boolean> }} args.view
 *   Items are collapsed unless `expanded[itemId]`; groups are expanded unless
 *   `expanded['group:<id>'] === false`. While a filter is active everything is
 *   expanded so matches are visible.
 * @param {(item: object) => boolean} [args.isDraggable] Row-level drag veto.
 * @param {{ value: string, label: string }[]} [args.people] Project members (People columns).
 * @param {object[]} [args.links] Linkable records of other projects (Connect columns).
 * @param {string | null} [args.creatingUnder] Id of the task a new subtask is being
 *   named under: a `create` row is placed after its visible subtasks.
 */
export function buildTaskRows({
  groups,
  items,
  fields,
  view,
  isDraggable,
  people,
  links,
  creatingUnder = null,
  creatingInGroup = null,
}) {
  const ctx = { fields, people, links }
  const { sorting = null, filter = {}, expanded = {}, selected = {} } = view
  const tree = buildTree(items)
  const filtering = isFilterActive(filter)
  const field = sorting && fields.find((f) => f.id === sorting.columnId)
  const factor = sorting?.direction === 'desc' ? -1 : 1

  const rootsByGroup = new Map()
  for (const group of groups) {
    let roots = tree.roots.get(group.id) ?? []
    if (filtering) {
      roots = filterNodes(roots, (item) =>
        matchesFilter(item, filter, fields, ctx),
      ).roots
    }
    if (field) {
      roots = sortNodes(
        roots,
        (a, b) =>
          factor *
          compareValues(
            getSortValue(a, field, ctx),
            getSortValue(b, field, ctx),
          ),
      )
    }
    rootsByGroup.set(group.id, roots)
  }

  const states = computeSelectionStates(tree.roots, selected)
  const flat = flattenVisible({
    groups,
    rootsByGroup,
    expanded,
    collapsedGroups: Object.fromEntries(
      groups.map((g) => [g.id, expanded[groupRowId(g.id)] === false]),
    ),
    totals: countByGroup(items),
    forceExpanded: filtering ? true : undefined,
  })

  const rows = flat.map((row) => {
    if (row.kind === 'group') {
      return {
        id: groupRowId(row.group.id),
        kind: 'group',
        data: { ...row.group, count: row.count },
        expanded: !row.collapsed,
      }
    }
    if (row.kind === 'empty') {
      return { id: emptyRowId(row.groupId), kind: 'empty', data: null }
    }
    return {
      id: row.id,
      kind: 'item',
      data: row.item,
      depth: row.depth,
      expandable: row.hasChildren,
      expanded: row.isExpanded,
      selection: states.get(row.id) ?? 'none',
      draggable: isDraggable ? isDraggable(row.item) : undefined,
    }
  })
  let result = creatingUnder ? withCreateRow(rows, creatingUnder) : rows
  if (creatingInGroup) {
    result = withGroupCreateRow(result, creatingInGroup)
  }
  return result
}

function withGroupCreateRow(rows, groupId) {
  const gId = groupRowId(groupId)
  const at = rows.findIndex((row) => row.kind === 'group' && row.id === gId)
  if (at === -1) return rows
  const eId = emptyRowId(groupId)
  const next = rows[at + 1]
  const skipEmpty = next?.kind === 'empty' && next.id === eId ? 1 : 0
  const row = {
    id: createGroupRowId(groupId),
    kind: 'create',
    depth: 0,
    data: { groupId },
  }
  return [...rows.slice(0, at + 1), row, ...rows.slice(at + 1 + skipEmpty)]
}

// Places the "name the new subtask" row after the task's visible subtasks.
function withCreateRow(rows, parentId) {
  const at = rows.findIndex((row) => row.kind === 'item' && row.id === parentId)
  if (at === -1) return rows
  const depth = rows[at].depth ?? 0
  let end = at + 1
  while (
    end < rows.length &&
    rows[end].kind === 'item' &&
    rows[end].depth > depth
  )
    end += 1
  const row = {
    id: createRowId(parentId),
    kind: 'create',
    depth: depth + 1,
    data: { parentId },
  }
  return [...rows.slice(0, end), row, ...rows.slice(end)]
}
