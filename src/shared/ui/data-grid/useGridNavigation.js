import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GROUP_COLUMN_ID, HEADER_ROW_ID } from './gridLayout'

// Roving-focus keyboard model for DataGrid: exactly one cell is a tab stop,
// arrow keys move between cells, and the focused cell is derived from state
// that survives rows and columns appearing, disappearing or moving.
//
// Positions: the header is row index -1; body rows use their index in the
// full `rows` array (the logical index, also used for aria-rowindex and
// virtualization). Rows of kind "empty" and "create" are never focusable.

const RESIZE_STEP = 10
// Alt+Arrow asks the caller to move the focused row (the caller decides what
// that means); Alt+Shift+Arrow Up/Down asks for the previous or next container.
const STEP_INTENTS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowRight: 'deeper',
  ArrowLeft: 'shallower',
}
const CONTAINER_INTENTS = {
  ArrowUp: 'previous-container',
  ArrowDown: 'next-container',
}
const FOCUSABLE =
  'button:not([data-grid-control]), input, select, textarea, a[href], [tabindex]:not([data-grid-cell]):not([data-grid-control])'

const isNavigable = (row) => row.kind !== 'empty' && row.kind !== 'create'

function navigableIndexes(rows) {
  const result = []
  rows.forEach((row, index) => {
    if (isNavigable(row)) result.push(index)
  })
  return result
}

/**
 * Turns the remembered position into a position that exists now.
 * A removed row falls back to the nearest navigable row (the one that took its
 * place, else the one before it, else the header); a removed or hidden column
 * falls back to the column now at its old index.
 */
export function resolvePosition(position, rows, columns) {
  const lastColumn = columns.length - 1
  let colIndex = 0
  if (position) {
    const found = columns.findIndex((column) => column.id === position.columnId)
    colIndex = found >= 0 ? found : Math.min(position.colIndex, lastColumn)
  }
  colIndex = Math.max(0, colIndex)

  let rowIndex = -1
  if (position && position.rowId !== HEADER_ROW_ID) {
    const found = rows.findIndex((row) => row.id === position.rowId)
    if (found >= 0) {
      rowIndex = found
    } else {
      const wanted = Math.min(position.rowIndex, rows.length - 1)
      const navigable = navigableIndexes(rows)
      rowIndex =
        navigable.find((index) => index >= wanted) ??
        navigable[navigable.length - 1] ??
        -1
    }
  }
  const row = rowIndex >= 0 ? rows[rowIndex] : null
  const columnId =
    row?.kind === 'group' ? GROUP_COLUMN_ID : (columns[colIndex]?.id ?? null)
  return {
    rowId: row ? row.id : HEADER_ROW_ID,
    rowIndex,
    columnId,
    colIndex,
  }
}

/**
 * Target for a navigation key, or null when the key does not move focus.
 * `current` is a resolved position.
 */
export function moveTarget(key, ctrl, current, rows, columns, pageSize) {
  const navigable = navigableIndexes(rows)
  const lastCol = columns.length - 1
  const onGroup = current.columnId === GROUP_COLUMN_ID
  const at = (rowIndex, colIndex = current.colIndex) => ({ rowIndex, colIndex })
  const step = (count) => {
    const position = navigable.indexOf(current.rowIndex)
    // The header sits before the first navigable row.
    const from = current.rowIndex === -1 ? -1 : position
    const to = Math.max(-1, Math.min(navigable.length - 1, from + count))
    return to === -1 ? -1 : navigable[to]
  }

  switch (key) {
    case 'ArrowDown':
      return at(step(1))
    case 'ArrowUp':
      return at(step(-1))
    case 'PageDown':
      return at(step(pageSize))
    case 'PageUp':
      return at(step(-pageSize))
    case 'ArrowRight':
      return onGroup
        ? null
        : at(current.rowIndex, Math.min(lastCol, current.colIndex + 1))
    case 'ArrowLeft':
      return onGroup
        ? null
        : at(current.rowIndex, Math.max(0, current.colIndex - 1))
    case 'Home':
      return ctrl ? at(-1, 0) : onGroup ? null : at(current.rowIndex, 0)
    case 'End':
      return ctrl
        ? at(navigable[navigable.length - 1] ?? -1, lastCol)
        : onGroup
          ? null
          : at(current.rowIndex, lastCol)
    default:
      return null
  }
}

const isGroupRow = (row) => row.kind === 'group'
const isExpandable = (row) => isGroupRow(row) || Boolean(row.expandable)
const isExpanded = (row) =>
  isGroupRow(row) ? row.expanded !== false : row.expanded === true

/**
 * @param {object} args
 * @param {object[]} args.rows Sanitized rows.
 * @param {object[]} args.columns Resolved visible columns.
 * @param {{ current: HTMLElement | null }} args.containerRef Scroll container.
 * @param {() => number} args.getPageSize Rows moved by PageUp and PageDown.
 * @param {object} args.actions Controlled callbacks, each optional:
 *   sortColumn(column), resizeColumn(column, delta), toggleExpanded(row),
 *   toggleSelected(row), startEdit(row, column) -> boolean (true when the
 *   cell is editable and editing started), moveRow(row, intent),
 *   moveColumn(column, direction).
 */
export function useGridNavigation({
  rows,
  columns,
  containerRef,
  getPageSize,
  actions,
}) {
  const [position, setPosition] = useState(null)
  const focusWithin = useRef(false)
  const pendingFocus = useRef(false)

  const current = useMemo(
    () => resolvePosition(position, rows, columns),
    [position, rows, columns],
  )

  const findCell = useCallback(
    (rowId, columnId) =>
      Array.from(
        containerRef.current.querySelectorAll('[data-grid-cell]'),
      ).find(
        (cell) =>
          cell.dataset.rowId === rowId && cell.dataset.colId === columnId,
      ),
    [containerRef],
  )

  // After every commit: if a keyboard move is pending, or the focused cell was
  // removed from the DOM while focus was inside the grid, focus the cell the
  // position now resolves to.
  useEffect(() => {
    const container = containerRef.current
    if (!container || current.columnId === null) return
    const focusLost =
      focusWithin.current && !container.contains(document.activeElement)
    if (!pendingFocus.current && !focusLost) return
    pendingFocus.current = false
    // The tab-stop row is always mounted (see useGridVirtualization), so the
    // cell exists; focusing it also scrolls it into view.
    findCell(current.rowId, current.columnId)?.focus()
  })

  const moveTo = (rowIndex, colIndex) => {
    const row = rowIndex >= 0 ? rows[rowIndex] : null
    pendingFocus.current = true
    // The header is sticky, so focusing it would not scroll by itself: bring
    // the body back to the top when focus goes to the header.
    if (rowIndex === -1) containerRef.current.scrollTop = 0
    setPosition({
      rowId: row ? row.id : HEADER_ROW_ID,
      rowIndex,
      columnId: columns[colIndex].id,
      colIndex,
    })
  }

  const onFocus = (event) => {
    focusWithin.current = true
    const cell = event.target.closest?.('[data-grid-cell]')
    if (!cell || event.target !== cell) return
    const rowId = cell.dataset.rowId
    const rowIndex =
      rowId === HEADER_ROW_ID ? -1 : rows.findIndex((r) => r.id === rowId)
    const colIndex = columns.findIndex((c) => c.id === cell.dataset.colId)
    setPosition((previous) => ({
      rowId,
      rowIndex,
      // A group row has no column of its own: remember the last real one.
      columnId:
        colIndex >= 0
          ? cell.dataset.colId
          : (previous?.columnId ?? columns[0]?.id),
      colIndex: colIndex >= 0 ? colIndex : (previous?.colIndex ?? 0),
    }))
  }

  const onBlur = (event) => {
    const target = event.target
    const container = containerRef.current
    setTimeout(() => {
      // Focus left the grid for good only if the blurred element is still
      // attached; a removed element means the grid is about to restore focus.
      if (
        container &&
        !container.contains(document.activeElement) &&
        target.isConnected
      ) {
        focusWithin.current = false
      }
    }, 0)
  }

  const onKeyDown = (event) => {
    const cell = event.target.closest?.('[data-grid-cell]')
    if (!cell) return
    if (event.target !== cell) {
      // Inside interactive cell content: Escape returns to the cell; every
      // other key belongs to the content.
      if (event.key === 'Escape') {
        event.preventDefault()
        cell.focus()
      }
      return
    }
    const { key, ctrlKey, metaKey, shiftKey, altKey } = event
    const isHeader = cell.dataset.rowId === HEADER_ROW_ID
    const row = isHeader ? null : rows[current.rowIndex]
    const column = columns[current.colIndex]

    if (isHeader) {
      if ((key === 'Enter' || key === ' ') && !shiftKey) {
        if (actions.sortColumn) {
          event.preventDefault()
          actions.sortColumn(column)
        }
        return
      }
      if (altKey && shiftKey && (key === 'ArrowLeft' || key === 'ArrowRight')) {
        if (actions.moveColumn) {
          event.preventDefault()
          actions.moveColumn(column, key === 'ArrowRight' ? 'right' : 'left')
        }
        return
      }
      if (
        !altKey &&
        shiftKey &&
        (key === 'ArrowLeft' || key === 'ArrowRight')
      ) {
        if (actions.resizeColumn) {
          event.preventDefault()
          actions.resizeColumn(
            column,
            key === 'ArrowRight' ? RESIZE_STEP : -RESIZE_STEP,
          )
        }
        return
      }
    } else {
      const onFirstColumn = current.colIndex === 0 || isGroupRow(row)
      if (
        key === 'ArrowRight' &&
        actions.toggleExpanded &&
        isExpandable(row) &&
        !isExpanded(row) &&
        onFirstColumn
      ) {
        event.preventDefault()
        actions.toggleExpanded(row)
        return
      }
      if (
        key === 'ArrowLeft' &&
        actions.toggleExpanded &&
        isExpandable(row) &&
        isExpanded(row) &&
        onFirstColumn
      ) {
        event.preventDefault()
        actions.toggleExpanded(row)
        return
      }
      if (altKey && actions.moveRow) {
        const intents = shiftKey ? CONTAINER_INTENTS : STEP_INTENTS
        if (intents[key]) {
          event.preventDefault()
          actions.moveRow(row, intents[key])
          return
        }
      }
      if (key === ' ' && actions.toggleSelected && !isGroupRow(row)) {
        event.preventDefault()
        actions.toggleSelected(row)
        return
      }
      if (
        (key === 'Enter' || key === 'F2') &&
        !isGroupRow(row) &&
        actions.startEdit?.(row, column)
      ) {
        event.preventDefault()
        return
      }
      if (key === 'Enter' || key === 'F2') {
        // Enter the cell's interactive content, if it has any.
        const control = cell.querySelector(FOCUSABLE)
        if (control) {
          event.preventDefault()
          control.focus()
        } else if (isGroupRow(row) && actions.toggleExpanded) {
          event.preventDefault()
          actions.toggleExpanded(row)
        }
        return
      }
    }

    const target = moveTarget(
      key,
      ctrlKey || metaKey,
      current,
      rows,
      columns,
      getPageSize(),
    )
    if (target) {
      event.preventDefault()
      moveTo(target.rowIndex, target.colIndex)
    }
  }

  const focusCell = (rowId, columnId) => {
    const rowIndex = rows.findIndex((row) => row.id === rowId)
    const colIndex = columns.findIndex((column) => column.id === columnId)
    if (rowIndex >= 0 && colIndex >= 0) moveTo(rowIndex, colIndex)
  }

  return {
    focusCell,
    activeRowIndex: current.rowIndex,
    isActiveCell: (rowId, columnId) =>
      current.rowId === rowId && current.columnId === columnId,
    onKeyDown,
    onFocus,
    onBlur,
  }
}
