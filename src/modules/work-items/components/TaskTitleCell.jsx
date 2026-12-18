import {
  CheckCircle2,
  Circle,
  MessageSquare,
  Paperclip,
  Plus,
} from 'lucide-react'
import { detailsOf } from '@/modules/work-items/model/taskDetails'

const CONTROL = 'rounded focus-visible:outline-2 focus-visible:outline-focus'

// Figma list rows: the attachment and comment counts and the first tag, after the name.
function Badges({ details }) {
  const comments = details.comments.length
  const files = details.attachments.length
  const tag = details.tags[0]
  if (!comments && !files && !tag) return null
  return (
    <span className="flex shrink-0 items-center gap-2 text-xs text-fg-muted">
      {files > 0 && (
        <span
          className="flex items-center gap-0.5"
          title={`${files} attachment${files === 1 ? '' : 's'}`}
        >
          <Paperclip className="size-3" aria-hidden="true" />
          {files}
        </span>
      )}
      {comments > 0 && (
        <span
          className="flex items-center gap-0.5"
          title={`${comments} comment${comments === 1 ? '' : 's'}`}
        >
          <MessageSquare className="size-3" aria-hidden="true" />
          {comments}
        </span>
      )}
      {tag && (
        <span className="rounded-md bg-purple-50 px-1.5 py-0.5 font-medium text-purple-700">
          {tag.replace(/^#/, '')}
        </span>
      )}
    </span>
  )
}

/**
 * The task name cell: a completion toggle, the name (a button that opens the
 * Task Details panel) and, on row hover or focus, an Add subtask action. All
 * three report through `actions`; the cell stores nothing.
 *
 * @param {object} props
 * @param {object} props.item
 * @param {import('react').ReactNode} props.children The name as the column shows it.
 * @param {string} props.title Plain name, for accessible labels.
 * @param {{ onOpen?: (id: string) => void, onToggleComplete?: (id: string, completed: boolean) => void, onAddSubtask?: (id: string) => void, canAddSubtask?: (item: object) => boolean }} props.actions
 */
function TaskTitleCell({ item, children, title, actions }) {
  const completed = detailsOf(item).completed
  const { onOpen, onToggleComplete, onAddSubtask, canAddSubtask } = actions
  const Check = completed ? CheckCircle2 : Circle
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {onToggleComplete && (
        <button
          type="button"
          tabIndex={-1}
          data-grid-control=""
          aria-pressed={completed}
          aria-label={`${completed ? 'Mark incomplete' : 'Mark complete'}: ${title}`}
          onClick={() => onToggleComplete(item.id, !completed)}
          className={`shrink-0 ${CONTROL} ${completed ? 'text-success' : 'text-fg-muted hover:text-success'}`}
        >
          <Check className="size-4" aria-hidden="true" />
        </button>
      )}
      {onOpen ? (
        <button
          type="button"
          tabIndex={-1}
          data-grid-control=""
          aria-label={`Open details: ${title}`}
          onClick={() => onOpen(item.id)}
          // a double click edits the name in place; it must not also open the panel
          onDoubleClick={(event) => event.stopPropagation()}
          className={`min-w-0 truncate text-left hover:underline ${CONTROL} ${completed ? 'text-fg-muted line-through' : ''}`}
        >
          {children}
        </button>
      ) : (
        <span className="min-w-0 truncate">{children}</span>
      )}
      <Badges details={detailsOf(item)} />
      {onAddSubtask && (canAddSubtask?.(item) ?? true) && (
        <button
          type="button"
          tabIndex={-1}
          data-grid-control=""
          aria-label={`Add subtask to ${title}`}
          onClick={() => onAddSubtask(item.id)}
          className={`ml-auto shrink-0 p-0.5 text-fg-muted opacity-0 hover:bg-page hover:text-brand focus-visible:opacity-100 group-hover/row:opacity-100 ${CONTROL}`}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      )}
    </span>
  )
}

export default TaskTitleCell
