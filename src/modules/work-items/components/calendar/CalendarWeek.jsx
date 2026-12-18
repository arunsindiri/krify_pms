import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import CalendarBar from '@/modules/work-items/components/calendar/CalendarBar'
import { layoutWeek } from '@/modules/work-items/model/calendar'
import { dayOfMonth, monthOf } from '@/shared/lib/date/days'
import { formatShortDate } from '@/shared/lib/format/date'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/**
 * One week row: seven clickable day cells (click one to add a task that day)
 * under the bars of the tasks that touch the week. It is also the drop zone:
 * the day under the pointer is read from its position, so a bar can be dropped
 * anywhere over the week, bars included.
 */
function CalendarWeek({
  days,
  entries,
  today,
  inMonth,
  tall,
  canAdd = true,
  viewOf,
  titleOf,
  onAdd,
  onOpen,
  onNudge,
  onGrab,
  onDropOn,
}) {
  const ref = useRef(null)
  const [over, setOver] = useState(null)
  const { bars, laneCount } = layoutWeek(days, entries, titleOf)
  const dayAt = (event) => {
    const box = ref.current.getBoundingClientRect()
    const col = Math.floor(((event.clientX - box.left) / box.width) * 7)
    return days[Math.min(6, Math.max(0, col))]
  }
  return (
    <div
      ref={ref}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setOver(dayAt(event))
      }}
      onDragLeave={(event) => {
        if (!ref.current.contains(event.relatedTarget)) setOver(null)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(null)
        onDropOn(dayAt(event))
      }}
      className={`relative border-b border-border ${tall ? 'min-h-72' : 'min-h-28'}`}
    >
      <div className="absolute inset-0 grid grid-cols-7">
        {days.map((day) =>
          canAdd ? (
            <button
              key={day}
              type="button"
              aria-label={`Add task on ${formatShortDate(day)}`}
              title={`Add task on ${formatShortDate(day)}`}
              onClick={() => onAdd(day)}
              className={`group border-r border-border text-right last:border-r-0 hover:bg-brand-subtle/40 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${over === day ? 'bg-brand-subtle' : inMonth(day) ? 'bg-surface' : 'bg-page'}`}
            >
              <span className="mt-1.5 mr-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Plus aria-hidden="true" className="size-3.5" />
                Add
              </span>
            </button>
          ) : (
            <div
              key={day}
              className={`border-r border-border last:border-r-0 ${over === day ? 'bg-brand-subtle' : inMonth(day) ? 'bg-surface' : 'bg-page'}`}
            />
          ),
        )}
      </div>
      <div
        className="pointer-events-none relative z-20 grid grid-cols-7 content-start gap-y-1 pb-2"
        style={{ gridTemplateRows: `auto repeat(${laneCount}, auto)` }}
      >
        {days.map((day, col) => (
          <span
            key={day}
            style={{ gridColumn: col + 1, gridRow: 1 }}
            className="px-2 pt-1.5 text-xs font-medium"
          >
            <span
              className={`inline-flex min-w-6 items-center justify-center rounded-full px-1 py-0.5 ${day === today ? 'bg-brand text-fg-inverse' : inMonth(day) ? 'text-fg-secondary' : 'text-fg-muted'}`}
            >
              {dayOfMonth(day) === 1 || (col === 0 && !tall)
                ? `${MONTHS[monthOf(day)]} ${dayOfMonth(day)}`
                : dayOfMonth(day)}
            </span>
          </span>
        ))}
        {bars.map((bar) => (
          <div
            key={bar.entry.item.id}
            role="presentation"
            style={{
              gridColumn: `${bar.startCol + 1} / ${bar.endCol + 2}`,
              gridRow: bar.lane + 2,
            }}
            className={`flex min-w-0 ${bar.continuesBefore ? '' : 'pl-1'} ${bar.continuesAfter ? '' : 'pr-1'}`}
          >
            <CalendarBar
              id={bar.entry.item.id}
              view={viewOf(bar.entry)}
              rich={tall}
              continuesBefore={bar.continuesBefore}
              continuesAfter={bar.continuesAfter}
              onOpen={onOpen}
              onNudge={onNudge}
              onDragStart={(event) =>
                onGrab({ id: bar.entry.item.id, grabbedDay: dayAt(event) })
              }
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export default CalendarWeek
