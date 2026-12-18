import { useRef } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { HEADER_ROW_ID } from './gridLayout'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus'

const ARIA_SORT = { asc: 'ascending', desc: 'descending' }

export function HeaderCell({
  column,
  index,
  sortDirection,
  onSort,
  onResize,
  onColumnContextMenu,
  isActive,
  dnd,
}) {
  const drag = useRef(null)
  const sortable = Boolean(column.sortable)
  const label = (
    <>
      <span className="truncate">{column.header}</span>
      {sortDirection === 'asc' && (
        <ArrowUp aria-hidden="true" className="size-3 shrink-0" />
      )}
      {sortDirection === 'desc' && (
        <ArrowDown aria-hidden="true" className="size-3 shrink-0" />
      )}
    </>
  )

  const startResize = (event) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, width: column.width }
  }
  const moveResize = (event) => {
    if (drag.current) {
      onResize(column, drag.current.width + event.clientX - drag.current.x)
    }
  }
  const endResize = (event) => {
    drag.current = null
    event.currentTarget.releasePointerCapture?.(event.pointerId)
  }

  return (
    <th
      ref={dnd?.ref}
      role="columnheader"
      scope="col"
      aria-sort={
        sortDirection ? ARIA_SORT[sortDirection] : sortable ? 'none' : undefined
      }
      aria-colindex={index + 1}
      data-grid-cell=""
      data-row-id={HEADER_ROW_ID}
      data-col-id={column.id}
      onContextMenu={
        onColumnContextMenu
          ? (event) => onColumnContextMenu(column, event)
          : undefined
      }
      tabIndex={isActive ? 0 : -1}
      style={{
        width: column.width,
        minWidth: column.width,
        maxWidth: column.width,
        left: column.pinned ? column.left : undefined,
      }}
      className={`${column.pinned ? 'z-30' : 'z-20'} sticky top-0 border-b border-border bg-page px-2 text-xs font-semibold text-fg-secondary ${column.align === 'end' ? 'text-right' : 'text-left'} ${FOCUS} ${dnd?.className ?? ''}`}
    >
      <div className="flex items-center gap-1">
        {dnd?.handle}
        <div className="min-w-0 flex-1">
          {sortable && onSort ? (
            <button
              type="button"
              tabIndex={-1}
              data-grid-control=""
              onClick={() => onSort(column)}
              className="flex w-full min-w-0 items-center gap-1 text-left"
            >
              {label}
            </button>
          ) : (
            <div className="flex min-w-0 items-center gap-1">{label}</div>
          )}
        </div>
      </div>
      {onResize && (
        <div
          aria-hidden="true"
          data-grid-control=""
          data-testid={`resize-${column.id}`}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={endResize}
          onPointerCancel={endResize}
          className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize touch-none hover:bg-brand"
        />
      )}
    </th>
  )
}

/**
 * Header row. Presentational: sorting and resizing are reported through
 * callbacks; nothing is sorted or stored here.
 */
export default function GridHeader({
  CellComponent = HeaderCell,
  columns,
  sorting,
  onSort,
  onResize,
  onColumnContextMenu,
  isActiveCell,
  rowHeight,
}) {
  return (
    <thead>
      <tr role="row" aria-rowindex={1} style={{ height: rowHeight }}>
        {columns.map((column, index) => (
          <CellComponent
            key={column.id}
            column={column}
            index={index}
            sortDirection={
              sorting?.columnId === column.id ? sorting.direction : null
            }
            onSort={onSort}
            onResize={onResize}
            onColumnContextMenu={onColumnContextMenu}
            isActive={isActiveCell(HEADER_ROW_ID, column.id)}
          />
        ))}
      </tr>
    </thead>
  )
}
