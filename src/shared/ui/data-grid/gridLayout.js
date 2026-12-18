// Pure layout and validation helpers for DataGrid. No React, no DOM.

export const DEFAULT_COLUMN_WIDTH = 150
const DEFAULT_MIN_COLUMN_WIDTH = 60
export const GROUP_COLUMN_ID = '__group__'
export const HEADER_ROW_ID = '__header__'

const isValidId = (id) => typeof id === 'string' && id !== ''

/**
 * Drops columns whose id is missing, not a non-empty string, or a duplicate of
 * an earlier column (the first one wins).
 * @returns {{ columns: object[], problems: string[] }}
 */
export function sanitizeColumns(columns) {
  const seen = new Set()
  const problems = []
  const valid = []
  for (const column of columns ?? []) {
    if (!isValidId(column?.id)) {
      problems.push(`A column has an invalid id (${String(column?.id)}).`)
    } else if (seen.has(column.id)) {
      problems.push(`Duplicate column id "${column.id}" ignored.`)
    } else {
      seen.add(column.id)
      valid.push(column)
    }
  }
  return { columns: valid, problems }
}

/** Same rules as sanitizeColumns, for rows. */
export function sanitizeRows(rows) {
  const seen = new Set()
  const problems = []
  const valid = []
  for (const row of rows ?? []) {
    if (!isValidId(row?.id)) {
      problems.push(`A row has an invalid id (${String(row?.id)}).`)
    } else if (seen.has(row.id)) {
      problems.push(`Duplicate row id "${row.id}" ignored.`)
    } else {
      seen.add(row.id)
      valid.push(row)
    }
  }
  return { rows: valid, problems }
}

/**
 * Applies controlled column state to the column definitions.
 *
 * State may mention ids that no longer exist (ignored) and may omit new
 * columns (they follow the ordered ones, in definition order), so adding or
 * removing columns never requires a state migration.
 *
 * @param {object[]} columns Sanitized column definitions.
 * @param {{ order?: string[], visibility?: Record<string, boolean>,
 *   sizing?: Record<string, number>, pinned?: string[] }} [state]
 * @returns {{ columns: object[], totalWidth: number }} Visible columns in
 *   display order (pinned first), each with `width`, `pinned` and `left`.
 */
export function resolveColumns(columns, state = {}) {
  const { order = [], visibility = {}, sizing = {}, pinned = [] } = state
  const byId = new Map(columns.map((column) => [column.id, column]))
  const ordered = []
  const placed = new Set()
  for (const id of order) {
    if (byId.has(id) && !placed.has(id)) {
      ordered.push(byId.get(id))
      placed.add(id)
    }
  }
  for (const column of columns) {
    if (!placed.has(column.id)) ordered.push(column)
  }
  const visible = ordered.filter((column) => visibility[column.id] !== false)
  const isPinned = (column) => pinned.includes(column.id)
  const arranged = [
    ...visible.filter(isPinned),
    ...visible.filter((column) => !isPinned(column)),
  ]

  let left = 0
  const resolved = arranged.map((column) => {
    const minWidth = column.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH
    const requested = sizing[column.id] ?? column.width ?? DEFAULT_COLUMN_WIDTH
    const width = Math.max(minWidth, requested)
    const result = {
      ...column,
      width,
      minWidth,
      pinned: isPinned(column),
      left,
    }
    if (result.pinned) left += width
    return result
  })
  return {
    columns: resolved,
    totalWidth: resolved.reduce((sum, column) => sum + column.width, 0),
  }
}

/** Next sorting value when a column header is activated: asc, desc, none. */
export function nextSorting(sorting, columnId) {
  if (sorting?.columnId !== columnId) return { columnId, direction: 'asc' }
  return sorting.direction === 'asc' ? { columnId, direction: 'desc' } : null
}

/** Text used as a row's accessible name when the caller gives none. */
export function defaultRowLabel(row, column) {
  if (row.kind === 'group') return String(row.data?.label ?? row.id)
  if (row.kind !== 'empty' && row.kind !== 'create' && column?.accessor) {
    const value = column.accessor(row.data, row)
    if (value !== undefined && value !== null && value !== '') {
      return String(value)
    }
  }
  return row.id
}

/**
 * Turns the row indexes to mount into an ordered list of rows and spacers.
 * Rows have a fixed height, so every unmounted stretch (before the first
 * mounted row, between two non-adjacent ones, after the last) is exactly one
 * spacer of `count * rowHeight` pixels. A retained off-screen row (the focused
 * one) therefore keeps its true position.
 * @param {number[]} indexes Ascending row indexes to mount.
 * @returns {({ type: 'row', index: number } | { type: 'spacer', key: string, height: number })[]}
 */
export function buildRenderPlan(indexes, count, rowHeight) {
  const plan = []
  let next = 0
  for (const index of indexes) {
    if (index > next) {
      plan.push({
        type: 'spacer',
        key: `gap-${next}`,
        height: (index - next) * rowHeight,
      })
    }
    plan.push({ type: 'row', index })
    next = index + 1
  }
  if (next < count) {
    plan.push({
      type: 'spacer',
      key: `gap-${next}`,
      height: (count - next) * rowHeight,
    })
  }
  return plan
}

/**
 * Every column id (visible or hidden) in display order, from the controlled
 * state: ids in `order` that exist, then the remaining columns in definition
 * order. Used to reorder columns without losing hidden ones.
 */
export function fullColumnOrder(columns, state = {}) {
  const ids = new Set(columns.map((column) => column.id))
  const ordered = []
  for (const id of state.order ?? []) {
    if (ids.has(id) && !ordered.includes(id)) ordered.push(id)
  }
  for (const column of columns) {
    if (!ordered.includes(column.id)) ordered.push(column.id)
  }
  return ordered
}

/** Moves `id` before or after `targetId`. Returns the same array if nothing changes. */
export function moveColumnOrder(order, id, targetId, placement) {
  if (id === targetId || !order.includes(id) || !order.includes(targetId)) {
    return order
  }
  const rest = order.filter((entry) => entry !== id)
  const at = rest.indexOf(targetId)
  rest.splice(placement === 'before' ? at : at + 1, 0, id)
  return rest
}
