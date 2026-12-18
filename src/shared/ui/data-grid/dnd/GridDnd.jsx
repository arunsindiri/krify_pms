// Drag-and-drop adapter for DataGrid: the only place that knows dnd-kit.
// Replacing the library means rewriting this folder; nothing else in the grid
// or in any feature changes.
//
// What it does: a drag handle in each row (and header) starts a drag; the drop
// target is whatever row (or column header) is under the pointer, with a
// "before" or "after" placement from the pointer position; the grid reports the
// drop through callbacks and the caller decides what it means. dnd-kit's
// sortable preview (which edits the DOM) is not used, so React state stays the
// only source of order, and the edge auto-scroll is implemented here because it
// has to account for the sticky header and pinned columns (the library's own
// scroller was measured to be unreliable for this layout).
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  DragDropProvider,
  DragOverlay,
  useDragDropManager,
  useDraggable,
} from '@dnd-kit/react'
import { GripVertical } from 'lucide-react'
import { HeaderCell } from '../GridHeader'
import GridRow from '../GridRow'
import { placementFor, scrollDelta } from './dndGeometry'

const FRAME_MS = 1000 / 60
const ROW = 'row'
const COLUMN = 'column'
const rowKey = (id) => `row:${id}`
const columnKey = (id) => `col:${id}`
const OVER_CLASS = {
  before: 'shadow-[inset_0_2px_0_0_var(--color-brand)]',
  after: 'shadow-[inset_0_-2px_0_0_var(--color-brand)]',
}

const DndStateContext = createContext({ active: null, over: null })

function Handle({ label, handleRef, handleId }) {
  return (
    <button
      ref={handleRef}
      type="button"
      tabIndex={-1}
      data-grid-control=""
      aria-hidden="true"
      data-drag-handle={handleId}
      title={label}
      className="inline-flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-fg-muted hover:bg-page"
    >
      <GripVertical aria-hidden="true" className="size-4" />
    </button>
  )
}

function overClass(over, type, id) {
  if (!over || over.type !== type || over.id !== id) return ''
  if (!over.valid) return 'bg-danger-subtle'
  return OVER_CLASS[over.placement] ?? ''
}

/** A GridRow that can be dragged by its handle and dropped on. */
export function DraggableRow({ row, rowProps, ...rest }) {
  const { over, active } = useContext(DndStateContext)
  const draggable = useDraggable({ id: rowKey(row.id), type: ROW })
  const isDragging = active?.type === ROW && active.id === row.id
  const dnd = {
    ref: draggable.ref,
    className: `${overClass(over, ROW, row.id)} ${isDragging ? 'opacity-50' : ''}`,
    handle:
      row.kind !== 'empty' && row.draggable !== false ? (
        <Handle
          label={`Move ${rowProps.label}`}
          handleId={rowKey(row.id)}
          handleRef={draggable.handleRef}
        />
      ) : null,
  }
  return <GridRow row={row} rowProps={rowProps} dnd={dnd} {...rest} />
}

/** A header cell that can be reordered by its handle. */
export function DraggableHeaderCell({ column, ...rest }) {
  const { over, active } = useContext(DndStateContext)
  const draggable = useDraggable({ id: columnKey(column.id), type: COLUMN })
  const isDragging = active?.type === COLUMN && active.id === column.id
  const dnd = {
    ref: draggable.ref,
    className: `${overClass(over, COLUMN, column.id)} ${isDragging ? 'opacity-50' : ''}`,
    handle: column.pinned ? null : (
      <Handle
        label={`Reorder column ${column.header}`}
        handleId={columnKey(column.id)}
        handleRef={draggable.handleRef}
      />
    ),
  }
  return <HeaderCell column={column} dnd={dnd} {...rest} />
}

// Runs while a drag is active: scrolls the grid near its edges and keeps the
// drop target and placement up to date (also while only the scroll changes).
function DragLoop({
  active,
  scrollRef,
  rowHeight,
  pinnedWidth,
  canDrop,
  overRef,
  onOver,
}) {
  const manager = useDragDropManager()
  const latest = useRef({ canDrop, onOver })
  useEffect(() => {
    latest.current = { canDrop, onOver }
  })

  useEffect(() => {
    if (!active) return undefined
    let frame = 0
    let last = null
    const tick = (timestamp) => {
      // Scroll by elapsed time, not per frame, so the speed does not depend on
      // the frame rate (a busy page runs at fewer frames per second).
      const now = timestamp ?? performance.now()
      const scale = last === null ? 1 : Math.min(now - last, 64) / FRAME_MS
      last = now
      const container = scrollRef.current
      const position = manager?.dragOperation.position.current
      if (container && position) {
        const rect = container.getBoundingClientRect()
        if (active.type === ROW) {
          container.scrollTop +=
            scrollDelta(position.y, rect.top, rect.bottom, rowHeight) * scale
        } else {
          container.scrollLeft +=
            scrollDelta(position.x, rect.left, rect.right, pinnedWidth) * scale
        }
        latest.current.onOver(
          hitTest(
            container,
            active,
            position,
            latest.current.canDrop,
            overRef.current,
          ),
        )
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, manager, scrollRef, rowHeight, pinnedWidth, overRef])

  return null
}

function hitTest(container, active, position, canDrop, previous) {
  const element = document.elementFromPoint(position.x, position.y)
  const cell =
    active.type === ROW
      ? element?.closest('tr[data-row-id]')
      : element?.closest('th[data-col-id]')
  if (!cell || !container.contains(cell)) return null
  const id = active.type === ROW ? cell.dataset.rowId : cell.dataset.colId
  if (id === active.id || id === '__header__') return null
  const rect = cell.getBoundingClientRect()
  const placement =
    active.type === ROW
      ? placementFor(position.y, rect.top, rect.height)
      : placementFor(position.x, rect.left, rect.width)
  // Reuse the previous answer while the target and placement are unchanged:
  // validating a move can be costly and this runs every frame.
  if (previous && previous.id === id && previous.placement === placement) {
    return previous
  }
  const valid = canDrop
    ? canDrop({ type: active.type, id: active.id, targetId: id, placement })
    : true
  return { type: active.type, id, placement, valid }
}

/**
 * Wraps the grid. Reports row drops with `onRowMove({ rowId, targetId,
 * placement })` and column drops with `onColumnMove({ columnId, targetId,
 * placement })`. `canDrop` (optional) only colors the drop indicator; the
 * caller still validates what it receives.
 */
export function GridDndProvider({
  children,
  scrollRef,
  rowHeight,
  pinnedWidth,
  labelOf,
  canDrop,
  onRowMove,
  onColumnMove,
  onActiveRowChange,
}) {
  const [active, setActive] = useState(null)
  const [over, setOver] = useState(null)
  const overRef = useRef(null)
  const activeRef = useRef(null)

  const updateOver = (next) => {
    const previous = overRef.current
    const same =
      previous === next ||
      (previous &&
        next &&
        previous.id === next.id &&
        previous.placement === next.placement &&
        previous.valid === next.valid)
    if (same) return
    overRef.current = next
    setOver(next)
  }

  const finish = () => {
    activeRef.current = null
    setActive(null)
    updateOver(null)
    onActiveRowChange?.(null)
  }

  const handlers = {
    onDragStart: (event) => {
      const source = event.operation.source
      const type = source.type
      const id = String(source.id).slice(4)
      activeRef.current = { type, id }
      setActive(activeRef.current)
      if (type === ROW) onActiveRowChange?.(id)
    },
    onDragEnd: (event) => {
      // Re-evaluate at the drop position: a quick release can come before the
      // next animation frame has updated the target.
      const position = event.operation.position?.current
      const container = scrollRef.current
      const target =
        position && container && activeRef.current
          ? hitTest(
              container,
              activeRef.current,
              position,
              canDrop,
              overRef.current,
            )
          : overRef.current
      const source = event.operation.source
      const type = source?.type
      const id = source ? String(source.id).slice(4) : null
      finish()
      if (event.canceled || !target || !id) return
      if (type === ROW) {
        onRowMove?.({
          rowId: id,
          targetId: target.id,
          placement: target.placement,
        })
      } else {
        onColumnMove?.({
          columnId: id,
          targetId: target.id,
          placement: target.placement,
        })
      }
    },
  }

  const value = useMemo(() => ({ active, over }), [active, over])

  return (
    <DragDropProvider {...handlers}>
      <DndStateContext.Provider value={value}>
        <DragLoop
          active={active}
          scrollRef={scrollRef}
          rowHeight={rowHeight}
          pinnedWidth={pinnedWidth}
          canDrop={canDrop}
          overRef={overRef}
          onOver={updateOver}
        />
        {children}
        <DragOverlay dropAnimation={null}>
          {(source) => (
            <div className="pointer-events-none rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-fg shadow-lg">
              {labelOf(source.type, String(source.id).slice(4))}
            </div>
          )}
        </DragOverlay>
      </DndStateContext.Provider>
    </DragDropProvider>
  )
}
