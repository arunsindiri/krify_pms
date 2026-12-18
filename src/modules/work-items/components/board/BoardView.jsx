import { useState } from 'react'
import { GripVertical, MessageSquare, MoreHorizontal, Plus } from 'lucide-react'
import { renderCell } from '@/modules/work-items/components/cells/cellRegistry'
import {
  COLUMN,
  isHexColor,
} from '@/modules/work-items/components/cells/optionColors'
import { NO_STATUS, columnValue } from '@/modules/work-items/model/board'
import { detailsOf } from '@/modules/work-items/model/taskDetails'
import Avatar from '@/shared/ui/Avatar'
import Menu from '@/shared/ui/Menu'

const TAG_TONES = [
  'bg-brand-subtle text-brand',
  'bg-success-subtle text-success',
  'bg-purple-50 text-purple-700',
  'bg-danger-subtle text-danger',
]

// A card's read-only displays reuse the grid's (assignee, due date, priority).
function Display({ field, item, ctx }) {
  if (!field) return null
  const env = { ctx, isEditable: () => false, onItemChange: undefined }
  return renderCell(field, { data: item, value: item.values[field.id] }, env)
}

// The assignee as an avatar only (Figma), named for assistive technology.
function Assignee({ field, item, ctx }) {
  const who =
    field && (ctx.people ?? []).find((p) => p.value === item.values[field.id])
  return who ? <Avatar name={who.label} size="sm" /> : null
}

function Card({
  item,
  titleFieldId,
  fields,
  ctx,
  columns,
  menuItems,
  onOpen,
  onMove,
}) {
  const details = detailsOf(item)
  const pick = (type) => fields.find((f) => f.type === type)
  const title = String(item.values[titleFieldId] ?? '')
  const moveItems = columns.map((c) => ({
    id: `move-${c.id}`,
    label: `Move to ${c.label}`,
    onSelect: () => onMove(item, c.id),
  }))
  return (
    <li
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', item.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      className="group relative cursor-grab rounded-xl border border-border bg-surface p-4 shadow-sm active:cursor-grabbing"
    >
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        aria-label={`Open details: ${title}`}
        className="block w-full pr-6 text-left text-sm leading-5 font-semibold text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus"
      >
        {title}
      </button>
      <span className="absolute top-3 right-2">
        <Menu
          label={`${title} actions`}
          items={[...moveItems, ...menuItems]}
          renderTrigger={(props) => (
            <button
              type="button"
              aria-label={`${title} actions`}
              className="rounded p-0.5 text-fg-muted opacity-0 hover:bg-page focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100"
              {...props}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          )}
        />
      </span>
      {details.tags.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {details.tags.slice(0, 3).map((tag, index) => (
            <li
              key={tag}
              className={`rounded-md px-2 py-0.5 text-xs font-medium ${TAG_TONES[index % TAG_TONES.length]}`}
            >
              {tag.replace(/^#/, '')}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center gap-3 border-t border-border pt-3 text-xs text-fg-secondary">
        <Assignee field={pick('people')} item={item} ctx={ctx} />
        <span className="whitespace-nowrap [&_*]:whitespace-nowrap">
          <Display field={pick('date')} item={item} ctx={ctx} />
        </span>
        <span className="ml-auto flex items-center gap-3 whitespace-nowrap [&_*]:whitespace-nowrap">
          <Display field={pick('priority')} item={item} ctx={ctx} />
          <span
            className="flex items-center gap-1 text-fg-muted"
            title={`${details.comments.length} comments`}
          >
            <MessageSquare className="size-3.5" aria-hidden="true" />
            {details.comments.length}
          </span>
        </span>
      </div>
    </li>
  )
}

/**
 * The Board (Figma 318:2658): a column per status with its task cards (drag a
 * card to another column, or use its menu), a "+ Add Task" at the foot of each
 * column and a "…" menu on its header. Presentational: it renders the
 * `board` (see model/board.js) and reports moves and additions.
 *
 * @param {object} props
 * @param {{ field: object, columns: object[] }} props.board
 * @param {object[]} props.fields
 * @param {object} props.ctx
 * @param {(item: object) => object[]} props.menuFor Extra menu items of a card (the task menu).
 * @param {(itemId: string) => void} props.onOpen
 * @param {(itemId: string, statusValue: string) => void} props.onMove
 * @param {(column: { id: string, label: string }) => void} props.onAddTask
 */
function BoardView({
  board,
  fields,
  ctx,
  menuFor,
  onOpen,
  onMove,
  onAddTask,
  canAddTask = true,
  canMoveColumn = false,
  onMoveColumn,
}) {
  const [over, setOver] = useState(null)
  const [draggedColumn, setDraggedColumn] = useState(null)
  const [overColumn, setOverColumn] = useState(null)
  const titleFieldId = fields[0].id
  const move = (item, columnId) => onMove(item.id, columnValue(columnId))
  return (
    <div
      className="flex gap-4 overflow-x-auto pb-4"
      role="group"
      aria-label="Board"
    >
      {board.columns.map((column) => {
        const hex = isHexColor(column.color)
        const tone = hex ? COLUMN.gray : (COLUMN[column.color] ?? COLUMN.gray)
        const columnDraggable =
          canMoveColumn && Boolean(onMoveColumn) && column.id !== NO_STATUS
        const isColumnDropTarget =
          draggedColumn &&
          overColumn === column.id &&
          draggedColumn !== column.id &&
          column.id !== NO_STATUS
        const isCardDropTarget = !draggedColumn && over === column.id
        return (
          <section
            key={column.id}
            aria-label={column.label}
            onDragOver={(event) => {
              if (draggedColumn) {
                if (column.id !== NO_STATUS && column.id !== draggedColumn) {
                  event.preventDefault()
                  setOverColumn(column.id)
                }
                return
              }
              event.preventDefault()
              setOver(column.id)
            }}
            onDragLeave={() => {
              setOver(null)
              setOverColumn(null)
            }}
            onDrop={(event) => {
              if (draggedColumn) {
                event.preventDefault()
                const from = draggedColumn
                setDraggedColumn(null)
                setOverColumn(null)
                if (from && column.id !== NO_STATUS && from !== column.id) {
                  onMoveColumn?.(from, column.id)
                }
                return
              }
              event.preventDefault()
              setOver(null)
              const id = event.dataTransfer.getData('text/plain')
              if (id) onMove(id, columnValue(column.id))
            }}
            style={hex ? { backgroundColor: `${column.color}12` } : undefined}
            className={`flex min-h-[calc(100vh-17rem)] w-72 shrink-0 flex-col rounded-2xl p-3 transition ${tone.tint} ${isCardDropTarget || isColumnDropTarget ? 'outline-2 outline-brand' : ''} ${draggedColumn === column.id ? 'opacity-60' : ''}`}
          >
            <header
              draggable={columnDraggable}
              title={columnDraggable ? 'Drag to reorder column' : undefined}
              onDragStart={(event) => {
                if (!columnDraggable) return
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData(
                  'application/x-krify-board-column',
                  column.id,
                )
                setDraggedColumn(column.id)
              }}
              onDragEnd={() => {
                setDraggedColumn(null)
                setOverColumn(null)
              }}
              className={`mb-3 flex items-center gap-2 px-1 text-sm font-semibold text-fg ${columnDraggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
            >
              {columnDraggable && (
                <GripVertical
                  className="size-3.5 shrink-0 text-fg-muted"
                  aria-hidden="true"
                />
              )}
              <span
                aria-hidden="true"
                style={hex ? { backgroundColor: column.color } : undefined}
                className={`size-3 rounded-full ${hex ? '' : tone.dot}`}
              />
              {column.label}
              <span className="font-normal text-fg-muted">
                {column.items.length}
              </span>
            </header>
            <ul className="flex-1 space-y-3">
              {column.items.map((item) => (
                <Card
                  key={item.id}
                  item={item}
                  titleFieldId={titleFieldId}
                  fields={fields}
                  ctx={ctx}
                  columns={board.columns.filter((c) => c.id !== column.id)}
                  menuItems={menuFor(item)}
                  onOpen={onOpen}
                  onMove={move}
                />
              ))}
            </ul>
            {canAddTask && (
              <button
                type="button"
                onClick={() => onAddTask(column)}
                className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-control py-2 text-sm text-fg-secondary hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Plus className="size-4" aria-hidden="true" /> Add Task
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
}

export default BoardView
