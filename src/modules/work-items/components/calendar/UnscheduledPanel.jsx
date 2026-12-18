import { useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { addDays, isDay, startOfWeek } from '@/shared/lib/date/days'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Menu from '@/shared/ui/Menu'

/** Tasks with no date. Each can be dragged onto a day, or scheduled from its menu. */
function UnscheduledPanel({
  tasks,
  titleOf,
  today,
  onSchedule,
  onOpen,
  onGrab,
}) {
  const [picking, setPicking] = useState(null) // the task being given a chosen date
  const [chosen, setChosen] = useState(today)
  const presets = (task) => [
    { id: 'today', label: 'Today', onSelect: () => onSchedule(task.id, today) },
    {
      id: 'tomorrow',
      label: 'Tomorrow',
      onSelect: () => onSchedule(task.id, addDays(today, 1)),
    },
    {
      id: 'next-week',
      label: 'Next week',
      onSelect: () => onSchedule(task.id, addDays(startOfWeek(today), 8)),
    },
    {
      id: 'pick',
      label: 'Pick a date…',
      separatorBefore: true,
      onSelect: () => {
        setChosen(today)
        setPicking(task)
      },
    },
  ]
  return (
    <aside
      aria-label="Unscheduled tasks"
      className="w-full shrink-0 rounded-xl border border-border bg-surface lg:w-64"
    >
      <h2 className="border-b border-border px-4 py-3 text-sm font-semibold text-fg">
        Unscheduled tasks{' '}
        <span className="font-normal text-fg-muted">({tasks.length})</span>
      </h2>
      {tasks.length === 0 ? (
        <p className="p-4 text-sm text-fg-muted">Every task has a date.</p>
      ) : (
        <ul className="max-h-[32rem] divide-y divide-border overflow-y-auto">
          {tasks.map((task) => {
            const title = titleOf(task)
            return (
              <li
                key={task.id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', task.id)
                  onGrab({ id: task.id, grabbedDay: null })
                }}
                className="flex cursor-grab items-center gap-1 px-3 py-2 active:cursor-grabbing"
              >
                <button
                  type="button"
                  onClick={() => onOpen(task.id)}
                  aria-label={`Open details: ${title}`}
                  className="min-w-0 flex-1 truncate text-left text-sm text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {title}
                </button>
                <Menu
                  label={`Schedule ${title}`}
                  items={presets(task)}
                  renderTrigger={(props) => (
                    <button
                      type="button"
                      aria-label={`Schedule ${title}`}
                      className="rounded p-1 text-fg-muted hover:bg-page hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
                      {...props}
                    >
                      <CalendarPlus className="size-4" aria-hidden="true" />
                    </button>
                  )}
                />
              </li>
            )
          })}
        </ul>
      )}
      <Dialog
        open={Boolean(picking)}
        onClose={() => setPicking(null)}
        title="Schedule task"
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!isDay(chosen)) return
            onSchedule(picking.id, chosen)
            setPicking(null)
          }}
        >
          <Input
            label="Due date"
            type="date"
            value={chosen}
            onChange={(e) => setChosen(e.target.value)}
          />
          <DialogActions
            onCancel={() => setPicking(null)}
            submitLabel="Schedule"
            disabled={!isDay(chosen)}
          />
        </form>
      </Dialog>
    </aside>
  )
}

export default UnscheduledPanel
