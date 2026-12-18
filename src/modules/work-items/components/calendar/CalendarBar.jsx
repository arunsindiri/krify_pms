import { PILL } from '@/modules/work-items/components/cells/optionColors'
import Avatar from '@/shared/ui/Avatar'

const ARROWS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/**
 * One task on the calendar: a bar over the days it spans. Click or Enter opens
 * its details; drag it to another day to reschedule; Alt + arrow keys move it
 * a day (left, right) or a week (up, down) for keyboard users.
 *
 * @param {object} props
 * @param {{ title: string, color: string, assignee?: string, status?: string, priority?: string, overdue: boolean, completed: boolean, range: string }} props.view What to show (see CalendarGrid).
 * @param {boolean} props.rich Week view: also show status, priority and the assignee's name.
 */
function CalendarBar({
  id,
  view,
  rich,
  continuesBefore,
  continuesAfter,
  onOpen,
  onNudge,
  onDragStart,
}) {
  const { title, color, assignee, status, priority, overdue, completed } = view
  const described = [
    title,
    view.range,
    status,
    priority && `${priority} priority`,
    assignee && `assigned to ${assignee}`,
    overdue && 'overdue',
    completed && 'completed',
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <button
      type="button"
      draggable
      data-task-id={id}
      aria-label={described}
      aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
      title={`${described}. Alt + arrow keys reschedule.`}
      onClick={() => onOpen(id)}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', id)
        onDragStart(event)
      }}
      onKeyDown={(event) => {
        if (event.altKey && ARROWS[event.key]) {
          event.preventDefault()
          onNudge(id, ARROWS[event.key])
        }
      }}
      className={`pointer-events-auto flex w-full min-w-0 cursor-grab items-center gap-1.5 border px-2 py-1 text-left text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus active:cursor-grabbing ${PILL[color] ?? PILL.gray} ${continuesBefore ? 'rounded-l-none border-l-0' : 'rounded-l-md'} ${continuesAfter ? 'rounded-r-none border-r-0' : 'rounded-r-md'} ${overdue ? 'ring-1 ring-danger' : ''} ${completed ? 'opacity-60' : ''}`}
    >
      {overdue && (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-danger"
        />
      )}
      <span
        className={`min-w-0 flex-1 truncate ${completed ? 'line-through' : ''}`}
      >
        {title}
      </span>
      {rich && priority && (
        <span className="shrink-0 font-normal opacity-80">{priority}</span>
      )}
      {rich && status && (
        <span className="shrink-0 rounded bg-surface/70 px-1 font-normal">
          {status}
        </span>
      )}
      {assignee && <Avatar name={assignee} size="sm" decorative />}
    </button>
  )
}

export default CalendarBar
