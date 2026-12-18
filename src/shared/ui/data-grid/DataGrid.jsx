import { useEffect, useMemo, useRef, useState } from 'react'
import ErrorState from '@/shared/ui/ErrorState'
import {
  GridDndProvider,
  DraggableHeaderCell,
  DraggableRow,
} from './dnd/GridDnd'
import GridHeader from './GridHeader'
import GridRow from './GridRow'
import {
  buildRenderPlan,
  defaultRowLabel,
  fullColumnOrder,
  moveColumnOrder,
  nextSorting,
  resolveColumns,
  sanitizeColumns,
  sanitizeRows,
} from './gridLayout'
import { useGridNavigation } from './useGridNavigation'
import { useGridVirtualization } from './useGridVirtualization'

// Generic, presentation-only data grid. It renders the rows and columns it is
// given and reports every change through callbacks; it holds no data, no
// column, sorting, selection or expansion state (only focus, which is local
// interaction state), and knows nothing about tasks, projects, permissions,
// the API or the router. Hierarchy, grouping, filtering, sorting and movement
// are the caller's job: it passes a flat, already ordered `rows` array.
//
// A control is active only when its callback is supplied: no
// `onColumnStateChange` means no column resizing, no `onSortingChange` means
// headers show the sort indicator but do not sort, no `onToggleExpanded`
// means a static chevron, no `onToggleSelected` means no selection column.
//
// Rows are { id, data, kind?, depth?, expandable?, expanded?, selection? }:
// - id: unique non-empty string (invalid or duplicate ids are ignored and
//   reported with console.error in development).
// - kind: "item" (default), "group" (one spanning cell, see renderGroupRow;
//   `expanded` defaults to true), "empty" (a marker row, not focusable) or
//   "create" (a spanning, non-focusable row for an inline form, see
//   renderCreateRow).
// - depth: indentation level of an item row (0 = top level).
// - expandable/expanded: an item shows a chevron when expandable.
// - selection: "all" | "some" | "none", for tri-state hierarchical selection.
//
// Columns are { id, header, accessor?, cell?, width?, minWidth?, pinned?,
// sortable?, align? }; `pinned` is only the initial value used by
// useColumnState, pinning itself lives in columnState.
//
// Accessibility: role grid, or treegrid when any row is expandable or a group.
// One tab stop (roving focus). Arrow keys, Home/End, Ctrl+Home/End and
// PageUp/PageDown move between cells; on the first cell of an expandable row,
// Right and Left expand and collapse; Space selects; on a header cell, Enter or
// Space sorts and Shift+Left/Right resizes. Enter moves into a cell's
// interactive content and Escape returns to the cell. Interactive controls in
// custom cells should use tabIndex={-1} so the grid keeps a single tab stop.
//
// Virtualization: fixed-height rows only (`rowHeight`), by rows, when the row
// count reaches `virtualization.threshold`. Pass `virtualization={false}` to
// turn it off.

const DEFAULT_ROW_HEIGHT = 40
// Measured in the Phase 2.2B/Phase 1 benchmarks (docs/data-grid.md): see the
// threshold section there. Overridable per grid.
const DEFAULT_THRESHOLD = 100

function reportProblems(problems) {
  if (import.meta.env.DEV && problems.length > 0) {
    console.error(`[DataGrid] ${problems.join(' ')}`)
  }
}

/**
 * @param {object} props
 * @param {string} props.label Accessible name of the grid (required).
 * @param {object[]} props.columns Column definitions.
 * @param {object[]} props.rows Flat, ordered row descriptors.
 * @param {{ order?: string[], visibility?: Record<string, boolean>, sizing?: Record<string, number>, pinned?: string[] }} [props.columnState] Controlled column state.
 * @param {(next: object) => void} [props.onColumnStateChange] Enables resizing; receives the next full column state.
 * @param {{ columnId: string, direction: 'asc' | 'desc' } | null} [props.sorting] Controlled sort indicator.
 * @param {(next: object | null) => void} [props.onSortingChange] Enables sorting headers; receives the next sorting (asc, desc, then null).
 * @param {(rowId: string) => void} [props.onToggleExpanded] Enables expand and collapse.
 * @param {(rowId: string) => void} [props.onToggleSelected] Shows the selection column.
 * @param {(change: { rowId: string, columnId: string, value: unknown }) => void} [props.onCellCommit] Enables inline editing for columns that define `editor` (see editors.jsx); called when an edit is committed with a changed value.
 * @param {(row: object, column: object) => boolean} [props.isCellEditable] Per-cell veto (permissions, locked rows); default true.
 * @param {(move: { rowId: string, targetId?: string, placement?: 'before' | 'after', intent?: string }) => void} [props.onRowMove] Enables row dragging and Alt+Arrow moves. Called with a drop (`targetId`, `placement`) or a keyboard `intent` (up, down, deeper, shallower, previous-container, next-container). The caller validates and applies it.
 * @param {(drop: { rowId: string, targetId: string, placement: string }) => boolean} [props.canDropRow] Colors the drop indicator only.
 * @param {boolean} [props.reorderColumns] Column reordering by drag and Alt+Shift+Left/Right (default true when `onColumnStateChange` is given).
 * @param {(column: object, event: import('react').MouseEvent) => void} [props.onColumnContextMenu] Called for a context-menu event on a column header (also from the keyboard, with the menu key). The grid does not prevent the browser menu: call `event.preventDefault()` to replace it.
 * @param {(row: object, event: import('react').MouseEvent) => void} [props.onRowContextMenu] Called when the user opens the context menu on an item or group row (the grid does not prevent the browser menu: call `event.preventDefault()` to replace it).
 * @param {(row: object) => string} [props.getRowLabel] Accessible name of a row (default: the first column's text).
 * @param {(row: object) => import('react').ReactNode} [props.renderGroupRow] Content of a group row.
 * @param {'ready' | 'loading' | 'error'} [props.status]
 * @param {string} [props.emptyMessage] Shown when there are no rows.
 * @param {(row: object) => import('react').ReactNode} [props.renderCreateRow] Content of a "create" row: a spanning, non-focusable row (never draggable) for an inline form, such as a new subtask's name.
 * @param {string} [props.emptyRowMessage] Shown in "empty" marker rows.
 * @param {string} [props.errorMessage] User-safe text for the error state.
 * @param {() => void} [props.onRetry] Adds a retry button to the error state.
 * @param {{ rowHeight?: number, threshold?: number, overscan?: number } | false} [props.virtualization]
 * @param {string} [props.maxHeight] CSS max-height of the scroll area (default 70vh).
 */
export default function DataGrid({
  label,
  columns,
  rows,
  columnState,
  onColumnStateChange,
  sorting = null,
  onSortingChange,
  onToggleExpanded,
  onToggleSelected,
  onCellCommit,
  isCellEditable = () => true,
  onRowMove,
  canDropRow,
  reorderColumns = true,
  onRowContextMenu,
  onColumnContextMenu,
  getRowLabel,
  renderGroupRow,
  renderCreateRow,
  renderEmptyRow,
  status = 'ready',
  emptyMessage = 'No items to display.',
  emptyRowMessage = 'Nothing here yet.',
  errorMessage,
  onRetry,
  virtualization = {},
  maxHeight = '70vh',
}) {
  const scrollRef = useRef(null)
  const rowHeight =
    (virtualization && virtualization.rowHeight) || DEFAULT_ROW_HEIGHT

  const cleanColumns = useMemo(() => sanitizeColumns(columns), [columns])
  const cleanRows = useMemo(() => sanitizeRows(rows), [rows])
  useEffect(() => {
    reportProblems(cleanColumns.problems)
  }, [cleanColumns])
  useEffect(() => {
    reportProblems(cleanRows.problems)
  }, [cleanRows])

  const layout = useMemo(
    () => resolveColumns(cleanColumns.columns, columnState),
    [cleanColumns, columnState],
  )
  const visibleColumns = layout.columns
  const dataRows = cleanRows.rows

  const resize = (column, width) =>
    onColumnStateChange({
      ...columnState,
      sizing: {
        ...columnState?.sizing,
        [column.id]: Math.max(column.minWidth, Math.round(width)),
      },
    })

  const labelOf = (row) =>
    getRowLabel ? getRowLabel(row) : defaultRowLabel(row, visibleColumns[0])

  // Local interaction state: the cell being edited and the row being dragged.
  const [editing, setEditing] = useState(null)
  const editingRef = useRef(null)
  const [dragRowId, setDragRowId] = useState(null)
  const editingNow =
    editing && dataRows.some((row) => row.id === editing.rowId) ? editing : null

  const startEdit = (row, column) => {
    if (!column.editor || !onCellCommit || !isCellEditable(row, column)) {
      return false
    }
    editingRef.current = { rowId: row.id, columnId: column.id }
    setEditing(editingRef.current)
    return true
  }

  const columnsReorderable = Boolean(onColumnStateChange) && reorderColumns
  const reorderColumn = ({ columnId, targetId, placement }) => {
    const moving = visibleColumns.find((column) => column.id === columnId)
    const target = visibleColumns.find((column) => column.id === targetId)
    if (!moving || !target || moving.pinned || target.pinned) return
    const order = fullColumnOrder(cleanColumns.columns, columnState)
    const next = moveColumnOrder(order, columnId, targetId, placement)
    if (next !== order) onColumnStateChange({ ...columnState, order: next })
  }
  const moveColumnBy = (column, direction) => {
    const index = visibleColumns.findIndex((c) => c.id === column.id)
    const target = visibleColumns[index + (direction === 'right' ? 1 : -1)]
    if (!target) return
    reorderColumn({
      columnId: column.id,
      targetId: target.id,
      placement: direction === 'right' ? 'after' : 'before',
    })
  }

  const virtualize =
    virtualization !== false &&
    dataRows.length >= (virtualization.threshold ?? DEFAULT_THRESHOLD)

  const nav = useGridNavigation({
    rows: dataRows,
    columns: visibleColumns,
    containerRef: scrollRef,
    getPageSize: () =>
      Math.max(1, Math.floor(scrollRef.current.clientHeight / rowHeight) - 1),
    actions: {
      sortColumn:
        onSortingChange &&
        ((column) => {
          if (column.sortable) {
            onSortingChange(nextSorting(sorting, column.id))
          }
        }),
      resizeColumn:
        onColumnStateChange &&
        ((column, delta) => resize(column, column.width + delta)),
      toggleExpanded: onToggleExpanded && ((row) => onToggleExpanded(row.id)),
      toggleSelected: onToggleSelected && ((row) => onToggleSelected(row.id)),
      startEdit: onCellCommit && startEdit,
      moveRow:
        onRowMove && ((row, intent) => onRowMove({ rowId: row.id, intent })),
      moveColumn: columnsReorderable && moveColumnBy,
    },
  })

  const finishEdit = (row, column, value, changed) => {
    if (!editingRef.current) return // a second commit (Enter, then blur)
    editingRef.current = null
    setEditing(null)
    if (changed) {
      onCellCommit({ rowId: row.id, columnId: column.id, value })
    }
    nav.focusCell(row.id, column.id)
  }
  const edit = onCellCommit && {
    start: startEdit,
    commit: (row, column, value) => {
      const current = column.accessor
        ? column.accessor(row.data, row)
        : undefined
      finishEdit(row, column, value, !Object.is(value, current))
    },
    cancel: () => {
      const target = editingRef.current
      if (!target) return
      const row = dataRows.find((r) => r.id === target.rowId)
      const column = visibleColumns.find((c) => c.id === target.columnId)
      editingRef.current = null
      setEditing(null)
      if (row && column) nav.focusCell(row.id, column.id)
    },
  }
  const mountedIndexes = useGridVirtualization({
    enabled: virtualize,
    count: dataRows.length,
    rowHeight,
    scrollRef,
    retainedIndexes: [
      nav.activeRowIndex,
      dragRowId ? dataRows.findIndex((row) => row.id === dragRowId) : -1,
    ],
    overscan: virtualization ? virtualization.overscan : undefined,
  })

  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        className="space-y-2.5 rounded-lg border border-border bg-surface p-4"
      >
        <span className="sr-only">Loading rows</span>
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="h-8 animate-pulse rounded bg-page"
            style={{ opacity: 1 - i * 0.15 }}
          />
        ))}
      </div>
    )
  }
  if (status === 'error') {
    return <ErrorState message={errorMessage} onRetry={onRetry} />
  }
  if (visibleColumns.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface p-4 text-sm text-fg-muted">
        No columns are visible.
      </p>
    )
  }
  if (dataRows.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface p-4 text-sm text-fg-muted">
        {emptyMessage}
      </p>
    )
  }

  const hasGroups = dataRows.some((row) => row.kind === 'group')
  const isTree = dataRows.some((row) => row.kind === 'group' || row.expandable)
  const hasTree = dataRows.some((row) => row.expandable)
  const pinnedWidth = visibleColumns
    .filter((column) => column.pinned)
    .reduce((sum, column) => sum + column.width, 0)

  const plan = buildRenderPlan(
    mountedIndexes ?? dataRows.map((_, index) => index),
    dataRows.length,
    rowHeight,
  )

  const RowComponent = onRowMove ? DraggableRow : GridRow
  const dndEnabled = Boolean(onRowMove) || columnsReorderable
  const rowById = new Map(dataRows.map((row) => [row.id, row]))

  const table = (
    <table
      role={isTree ? 'treegrid' : 'grid'}
      aria-label={label}
      aria-rowcount={dataRows.length + 1}
      aria-colcount={visibleColumns.length}
      aria-multiselectable={onToggleSelected ? true : undefined}
      style={{ width: layout.totalWidth, tableLayout: 'fixed' }}
      className="border-separate border-spacing-0"
      onKeyDown={nav.onKeyDown}
      onFocus={nav.onFocus}
      onBlur={nav.onBlur}
    >
      <GridHeader
        CellComponent={columnsReorderable ? DraggableHeaderCell : undefined}
        columns={visibleColumns}
        sorting={sorting}
        onSort={
          onSortingChange &&
          ((column) => onSortingChange(nextSorting(sorting, column.id)))
        }
        onResize={onColumnStateChange && resize}
        onColumnContextMenu={onColumnContextMenu}
        isActiveCell={nav.isActiveCell}
        rowHeight={rowHeight}
      />
      <tbody>
        {plan.map((entry) => {
          if (entry.type === 'spacer') {
            return (
              <tr
                key={entry.key}
                aria-hidden="true"
                style={{ height: entry.height }}
              >
                <td colSpan={visibleColumns.length} />
              </tr>
            )
          }
          const row = dataRows[entry.index]
          // Empty marker rows are drop targets only, never draggable.
          const Component =
            row.kind === 'empty' || row.kind === 'create'
              ? GridRow
              : RowComponent
          return (
            <Component
              key={row.id}
              row={row}
              ariaRowIndex={entry.index + 2}
              columns={visibleColumns}
              level={(row.depth ?? 0) + (hasGroups ? 2 : 1)}
              rowHeight={rowHeight}
              rowProps={{
                label: labelOf(row),
                hasTree,
                onToggleExpanded,
                onToggleSelected,
                onRowContextMenu,
                edit,
              }}
              isActiveCell={nav.isActiveCell}
              editingColumnId={
                editingNow?.rowId === row.id ? editingNow.columnId : null
              }
              isCellEditable={isCellEditable}
              renderGroupRow={renderGroupRow}
              renderCreateRow={renderCreateRow}
              renderEmptyRow={renderEmptyRow}
              emptyRowMessage={emptyRowMessage}
            />
          )
        })}
      </tbody>
    </table>
  )

  return (
    <div
      ref={scrollRef}
      className="w-full min-w-0 overflow-auto rounded-lg border border-border bg-surface"
      style={{
        maxHeight,
        scrollPaddingTop: rowHeight,
        scrollPaddingLeft: pinnedWidth,
      }}
    >
      {dndEnabled ? (
        <GridDndProvider
          scrollRef={scrollRef}
          rowHeight={rowHeight}
          pinnedWidth={pinnedWidth}
          labelOf={(type, id) =>
            type === 'row'
              ? labelOf(rowById.get(id))
              : (visibleColumns.find((column) => column.id === id)?.header ??
                id)
          }
          canDrop={({ type, id, targetId, placement }) => {
            if (type === 'row') {
              return canDropRow
                ? canDropRow({ rowId: id, targetId, placement })
                : true
            }
            return !visibleColumns.find((column) => column.id === targetId)
              ?.pinned
          }}
          onRowMove={onRowMove}
          onColumnMove={reorderColumn}
          onActiveRowChange={setDragRowId}
        >
          {table}
        </GridDndProvider>
      ) : (
        table
      )}
    </div>
  )
}
