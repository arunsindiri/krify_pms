import { useEffect, useRef, useState } from 'react'
import { Calendar as CalendarIcon } from 'lucide-react'
import CalendarToolbar from '@/modules/work-items/components/calendar/CalendarToolbar'
import CalendarWeek from '@/modules/work-items/components/calendar/CalendarWeek'
import UnscheduledPanel from '@/modules/work-items/components/calendar/UnscheduledPanel'
import { optionsOf } from '@/modules/work-items/model/fieldTypes/common'
import {
  DEFAULT_CALENDAR_OPTIONS,
  buildCalendar,
  calendarFields,
  colorOf,
  isOverdue,
  movedDates,
} from '@/modules/work-items/model/calendar'
import { detailsOf } from '@/modules/work-items/model/taskDetails'
import {
  addDays,
  addMonths,
  monthOf,
  monthWeeks,
  startOfMonth,
  todayOf,
  weekOf,
  yearOf,
} from '@/shared/lib/date/days'
import { formatShortDate } from '@/shared/lib/format/date'
import Button from '@/shared/ui/Button'
import ErrorState from '@/shared/ui/ErrorState'
import BrandLoader from '@/shared/ui/BrandLoader'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const titleFor = (mode, anchor, days) =>
  mode === 'month'
    ? `${MONTH_NAMES[monthOf(anchor)]} ${yearOf(anchor)}`
    : `${formatShortDate(days[0])} – ${formatShortDate(days[6])}, ${yearOf(days[6])}`

/**
 * The Calendar view: a month or a week of the project's tasks. It owns only
 * what the calendar shows (the visible period and its options). The tasks are
 * the List's own items, so an edit made here is the List's edit, and the
 * callbacks are the screen's: no second copy of a task exists.
 *
 * @param {object} props
 * @param {object[]} props.items
 * @param {object[]} props.groups
 * @param {object[]} props.fields
 * @param {{ filter?: object }} props.view The List's view, so its filters apply here too.
 * @param {{ fields: object[], people?: object[], links?: object[] }} props.ctx
 * @param {string} [props.today] The current day, `YYYY-MM-DD` (default: today).
 * @param {(itemId: string) => void} props.onOpen
 * @param {(day: string) => void} props.onAddTask The user clicked a day.
 * @param {(change: { itemId: string, due: string, startDate?: string }) => void} props.onReschedule
 */
function CalendarView({
  items,
  groups,
  fields,
  view,
  ctx,
  today = todayOf(),
  status = 'ready',
  readOnly = false,
  canAddTask = true,
  onCreateTask,
  onOpen,
  onAddTask,
  onReschedule,
}) {
  const [anchor, setAnchor] = useState(today)
  const [options, setOptions] = useState(DEFAULT_CALENDAR_OPTIONS)
  const drag = useRef(null) // { id, grabbedDay } while a task is being dragged
  const root = useRef(null)
  const refocus = useRef(null) // a task moved by keyboard keeps focus on its new bar
  useEffect(() => {
    if (!refocus.current) return
    root.current
      ?.querySelector(`[data-task-id="${CSS.escape(refocus.current)}"]`)
      ?.focus()
    refocus.current = null
  })
  const cols = calendarFields(fields)
  const titleOf = (item) => String(item.values[fields[0].id] ?? '')

  if (!cols.due) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-surface p-10 text-center text-sm text-fg-muted">
        The Calendar places tasks by a Date column. Add a Date column to this
        project to use it.
      </p>
    )
  }

  const { scheduled, unscheduled } = buildCalendar({
    items,
    fields,
    view,
    options,
    ctx,
  })
  const byId = new Map(scheduled.map((e) => [e.item.id, e]))
  const weeks = options.mode === 'month' ? monthWeeks(anchor) : [weekOf(anchor)]
  const optionLabel = (field, item) =>
    field
      ? optionsOf(field).find((o) => o.value === item.values[field.id])?.label
      : undefined

  const viewOf = (entry) => {
    const { item } = entry
    const assignee = ctx.people?.find(
      (p) => p.value === item.values[cols.assignee?.id],
    )?.label
    return {
      title: titleOf(item),
      color: colorOf(item, options.colorBy, {
        fields,
        groups,
        people: ctx.people,
      }),
      assignee,
      status: optionLabel(cols.status, item),
      priority: optionLabel(cols.priority, item),
      overdue: isOverdue(entry, today),
      completed: detailsOf(item).completed,
      range:
        entry.start === entry.end
          ? `due ${formatShortDate(entry.end)}`
          : `${formatShortDate(entry.start)} to ${formatShortDate(entry.end)}`,
    }
  }

  const reschedule = (itemId, grabbedDay, dropDay) =>
    onReschedule({
      itemId,
      ...movedDates(byId.get(itemId), grabbedDay, dropDay),
    })
  const step = (n) =>
    setAnchor((day) =>
      options.mode === 'month' ? addMonths(day, n) : addDays(day, n * 7),
    )

  if (status === 'loading') {
    return (
      <div className="flex min-h-48 items-center justify-center p-6">
        <BrandLoader size="md" label="Loading calendar" />
      </div>
    )
  }
  if (status !== 'ready') {
    return (
      <ErrorState
        title="Calendar unavailable"
        message="Tasks could not be loaded for this calendar."
      />
    )
  }

  const hasTasks = items.length > 0
  const allowAdd = canAddTask && !readOnly
  const filteredEmpty =
    hasTasks && scheduled.length === 0 && unscheduled.length === 0

  return (
    <div ref={root} className="flex flex-col gap-3">
      <CalendarToolbar
        title={titleFor(options.mode, anchor, weekOf(anchor))}
        anchor={anchor}
        options={options}
        groups={groups}
        hasTasks={hasTasks}
        onOptions={(patch) => setOptions((o) => ({ ...o, ...patch }))}
        onToday={() => setAnchor(today)}
        onStep={step}
        onPickDate={(day) => setAnchor(day)}
      />
      {!hasTasks && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs text-fg-secondary"
        >
          <span className="flex items-center gap-2">
            <CalendarIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-fg-muted"
            />
            {readOnly
              ? 'No scheduled tasks. This project is archived and read-only.'
              : 'No scheduled tasks yet. Hover a day and click Add to schedule a task.'}
          </span>
          {allowAdd && typeof onCreateTask === 'function' && (
            <Button size="sm" variant="secondary" onClick={onCreateTask}>
              Create First Task
            </Button>
          )}
        </div>
      )}
      {filteredEmpty && (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs text-fg-secondary"
        >
          No tasks match the current calendar filters.
        </p>
      )}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div
          role="group"
          aria-label={`Calendar, ${titleFor(options.mode, anchor, weekOf(anchor))}`}
          className="min-w-0 flex-1 overflow-x-auto"
        >
          <div className="min-w-[44rem] overflow-hidden rounded-xl border border-border">
            <div className="grid grid-cols-7 border-b border-border bg-page text-xs font-semibold text-fg-secondary">
              {WEEKDAYS.map((name) => (
                <span key={name} className="px-2 py-2">
                  {name}
                </span>
              ))}
            </div>
            {weeks.map((days) => (
              <CalendarWeek
                key={days[0]}
                days={days}
                entries={scheduled}
                today={today}
                tall={options.mode === 'week'}
                canAdd={allowAdd}
                inMonth={(day) =>
                  options.mode === 'week' ||
                  startOfMonth(day) === startOfMonth(anchor)
                }
                viewOf={viewOf}
                titleOf={titleOf}
                onAdd={onAddTask}
                onOpen={onOpen}
                onNudge={(id, days) => {
                  const entry = byId.get(id)
                  if (!entry) return
                  refocus.current = id
                  reschedule(id, entry.end, addDays(entry.end, days))
                }}
                onGrab={(grab) => {
                  drag.current = grab
                }}
                onDropOn={(day) => {
                  if (drag.current)
                    reschedule(drag.current.id, drag.current.grabbedDay, day)
                  drag.current = null
                }}
              />
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            {scheduled.length} scheduled tasks, {unscheduled.length}{' '}
            unscheduled.
          </p>
        </div>
        {unscheduled.length > 0 && (
          <UnscheduledPanel
            tasks={unscheduled}
            titleOf={titleOf}
            today={today}
            onOpen={onOpen}
            onGrab={(grab) => {
              drag.current = grab
            }}
            onSchedule={(itemId, day) => onReschedule({ itemId, due: day })}
          />
        )}
      </div>
    </div>
  )
}

export default CalendarView
