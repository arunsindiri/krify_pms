import { ChevronDown, ChevronRight } from 'lucide-react'
import Checkbox from '@/shared/ui/Checkbox'
import { GROUP_COLUMN_ID } from './gridLayout'

const INDENT_PX = 20
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus'

const isGroup = (row) => row.kind === 'group'

function cellValue(row, column) {
  return column.accessor ? column.accessor(row.data, row) : undefined
}

function ExpandControl({ expanded, label, onToggle }) {
  const Icon = expanded ? ChevronDown : ChevronRight
  if (!onToggle) {
    return <Icon aria-hidden="true" className="size-4 shrink-0" />
  }
  return (
    <button
      type="button"
      tabIndex={-1}
      data-grid-control=""
      aria-label={`${expanded ? 'Collapse' : 'Expand'} ${label}`}
      aria-expanded={expanded}
      onClick={onToggle}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded hover:bg-page"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}

function ItemCell({
  row,
  column,
  columnIndex,
  rowProps,
  isActive,
  isEditing,
  isEditable,
  handle,
}) {
  const { label, hasTree, onToggleExpanded, onToggleSelected, edit } = rowProps
  const value = cellValue(row, column)
  const content = isEditing
    ? column.editor({
        value,
        data: row.data,
        row,
        label: `${column.header} for ${label}`,
        commit: (next) => edit.commit(row, column, next),
        cancel: edit.cancel,
      })
    : column.cell
      ? column.cell({ data: row.data, value, row, column })
      : value === undefined || value === null
        ? ''
        : String(value)
  // The first visible column carries the row controls and the indentation.
  const isTreeColumn = columnIndex === 0

  return (
    <td
      role="gridcell"
      aria-colindex={columnIndex + 1}
      data-grid-cell=""
      data-row-id={row.id}
      data-col-id={column.id}
      tabIndex={isActive ? 0 : -1}
      onDoubleClick={isEditable ? () => edit.start(row, column) : undefined}
      style={{
        width: column.width,
        minWidth: column.width,
        maxWidth: column.width,
        left: column.pinned ? column.left : undefined,
      }}
      className={`${column.pinned ? 'sticky z-10 bg-inherit' : ''} overflow-hidden border-b border-border px-2 text-sm text-fg ${column.align === 'end' ? 'text-right' : ''} ${FOCUS}`}
    >
      {isTreeColumn ? (
        <div className="flex items-center gap-1">
          {handle}
          {onToggleSelected && (
            <span className="inline-flex w-4 shrink-0">
              <Checkbox
                aria-label={`Select ${label}`}
                tabIndex={-1}
                data-grid-control=""
                className="mt-0"
                checked={row.selection === 'all'}
                ref={(element) => {
                  if (element) element.indeterminate = row.selection === 'some'
                }}
                onChange={() => onToggleSelected(row.id)}
              />
            </span>
          )}
          <span
            className="flex min-w-0 flex-1 items-center gap-1"
            style={{ paddingLeft: (row.depth ?? 0) * INDENT_PX }}
          >
            {row.expandable ? (
              <ExpandControl
                expanded={row.expanded === true}
                label={label}
                onToggle={onToggleExpanded && (() => onToggleExpanded(row.id))}
              />
            ) : (
              hasTree && (
                <span
                  aria-hidden="true"
                  className="inline-block size-6 shrink-0"
                />
              )
            )}
            <span className="min-w-0 flex-1 truncate">{content}</span>
          </span>
        </div>
      ) : (
        <div className="truncate">{content}</div>
      )}
    </td>
  )
}

// The row's context-menu event handler, or none when the grid has no callback
// (so the browser's own menu stays available).
function contextMenuHandler(rowProps, row) {
  const { onRowContextMenu } = rowProps
  return onRowContextMenu ? (event) => onRowContextMenu(row, event) : undefined
}

/**
 * One body row: an item (cells), a group (one spanning cell rendered through
 * `renderGroupRow`) or an empty marker. Presentational: expansion, selection
 * and edits are reported through callbacks, never stored here. `dnd` is
 * supplied by the drag-and-drop adapter when dragging is enabled.
 */
export default function GridRow({
  row,
  ariaRowIndex,
  columns,
  level,
  rowHeight,
  rowProps,
  isActiveCell,
  editingColumnId = null,
  isCellEditable,
  renderGroupRow,
  renderCreateRow,
  renderEmptyRow,
  emptyRowMessage,
  dnd,
}) {
  const style = { height: rowHeight }
  const extra = dnd?.className ?? ''

  if (row.kind === 'empty') {
    return (
      <tr
        role="row"
        aria-rowindex={ariaRowIndex}
        data-row-id={row.id}
        style={style}
        className={extra}
      >
        <td
          role="gridcell"
          colSpan={columns.length}
          className="border-b border-border px-2 text-sm text-fg-muted"
        >
          <span className="sticky left-2">
            {renderEmptyRow ? renderEmptyRow(row) : emptyRowMessage}
          </span>
        </td>
      </tr>
    )
  }

  if (row.kind === 'create') {
    return (
      <tr
        role="row"
        aria-level={level}
        aria-rowindex={ariaRowIndex}
        data-row-id={row.id}
        style={style}
        className="bg-surface"
      >
        <td
          role="gridcell"
          colSpan={columns.length}
          className="border-b border-border p-0"
        >
          <div
            className="sticky left-0 flex w-max items-center px-2"
            style={{ paddingLeft: 8 + 40 + (row.depth ?? 0) * INDENT_PX }}
          >
            {renderCreateRow?.(row)}
          </div>
        </td>
      </tr>
    )
  }

  if (isGroup(row)) {
    const expanded = row.expanded !== false
    const { onToggleExpanded } = rowProps
    return (
      <tr
        ref={dnd?.ref}
        role="row"
        aria-level={1}
        aria-expanded={expanded}
        aria-rowindex={ariaRowIndex}
        data-row-id={row.id}
        style={style}
        className={`group bg-page ${extra}`}
        onContextMenu={contextMenuHandler(rowProps, row)}
      >
        <td
          role="gridcell"
          colSpan={columns.length}
          data-grid-cell=""
          data-row-id={row.id}
          data-col-id={GROUP_COLUMN_ID}
          tabIndex={isActiveCell(row.id, GROUP_COLUMN_ID) ? 0 : -1}
          className={`border-b border-border p-0 ${FOCUS}`}
        >
          <div className="sticky left-0 flex w-max items-center gap-1 px-2 text-sm font-semibold text-fg">
            {dnd?.handle}
            <ExpandControl
              expanded={expanded}
              label={rowProps.label}
              onToggle={onToggleExpanded && (() => onToggleExpanded(row.id))}
            />
            {renderGroupRow
              ? renderGroupRow(row)
              : String(row.data?.label ?? row.id)}
          </div>
        </td>
      </tr>
    )
  }

  const selected = row.selection === 'all'
  return (
    <tr
      ref={dnd?.ref}
      role="row"
      aria-level={level}
      aria-expanded={row.expandable ? row.expanded === true : undefined}
      aria-selected={rowProps.onToggleSelected ? selected : undefined}
      aria-rowindex={ariaRowIndex}
      data-row-id={row.id}
      style={style}
      className={`group/row ${selected ? 'bg-brand-subtle' : 'bg-surface'} ${extra}`}
      onContextMenu={contextMenuHandler(rowProps, row)}
    >
      {columns.map((column, columnIndex) => (
        <ItemCell
          key={column.id}
          row={row}
          column={column}
          columnIndex={columnIndex}
          rowProps={rowProps}
          isActive={isActiveCell(row.id, column.id)}
          isEditing={editingColumnId === column.id}
          isEditable={Boolean(
            column.editor && rowProps.edit && isCellEditable(row, column),
          )}
          handle={dnd?.handle}
        />
      ))}
    </tr>
  )
}
