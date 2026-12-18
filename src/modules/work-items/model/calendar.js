// The Calendar view's rules (Asana-style month and week calendar). Pure. The
// calendar reads and writes the SAME items as the List and the Board: it owns
// no task state, only how scheduled tasks are laid out on days. A task is
// scheduled by its due date (the project's first Date column) and, for a
// multi-day task, its start date (`details.startDate`). A provisional UI shape,
// NOT a backend contract.
import { matchesFilter } from './fields'
import { optionsOf } from './fieldTypes/common'
import { detailsOf, splitFields } from './taskDetails'
import { addDays, diffDays } from '@/shared/lib/date/days'

export const COLOR_BY = Object.freeze([
  { id: 'status', label: 'Status' },
  { id: 'priority', label: 'Priority' },
  { id: 'assignee', label: 'Assignee' },
  { id: 'section', label: 'Section' },
  { id: 'none', label: 'None' },
])
export const DEFAULT_CALENDAR_OPTIONS = Object.freeze({
  mode: 'month',
  colorBy: 'status',
  sectionId: '',
  showCompleted: true,
  showSubtasks: false,
})

const PALETTE = ['blue', 'purple', 'green', 'orange', 'pink', 'yellow', 'red']

/** The columns the calendar uses: due date, assignee, status and priority (by type). */
export function calendarFields(fields) {
  const { summary } = splitFields(fields)
  return {
    due: summary.due,
    assignee: summary.assignee,
    status: summary.status,
    priority: summary.priority,
  }
}

/** `{ item, start, end }` for a scheduled item (end is the due date), or null. */
export function entryOf(item, dueField) {
  const due = dueField ? item.values[dueField.id] : null
  const start = detailsOf(item).startDate
  if (!due && !start) return null
  const end = due || start
  // a start after the due date is not a range: the due date wins
  return { item, start: start && start <= end ? start : end, end }
}

/**
 * @param {object} args
 * @param {object[]} args.items
 * @param {object[]} args.fields
 * @param {{ filter?: object }} [args.view] The List's filter applies here too.
 * @param {{ sectionId: string, showCompleted: boolean, showSubtasks: boolean }} args.options
 * @param {{ fields: object[], people?: object[], links?: object[] }} args.ctx
 * @returns {{ scheduled: { item: object, start: string, end: string }[], unscheduled: object[] }}
 */
export function buildCalendar({ items, fields, view = {}, options, ctx }) {
  const { due } = calendarFields(fields)
  const shown = items.filter(
    (item) =>
      (options.showSubtasks || !item.parentId) &&
      (options.showCompleted || !detailsOf(item).completed) &&
      (!options.sectionId || item.groupId === options.sectionId) &&
      matchesFilter(item, view.filter ?? {}, fields, ctx),
  )
  const scheduled = []
  const unscheduled = []
  for (const item of shown) {
    const entry = entryOf(item, due)
    if (entry) scheduled.push(entry)
    else unscheduled.push(item)
  }
  return { scheduled, unscheduled }
}

/** Overdue: due before today and not completed. */
export const isOverdue = (entry, today) =>
  entry.end < today && !detailsOf(entry.item).completed

/**
 * Lays the entries that touch one week out as bars: the columns each spans
 * (0 to 6), whether it continues past either edge, and a lane (row) so bars
 * never overlap.
 * @param {string[]} days The week's 7 days.
 */
export function layoutWeek(days, entries, titleOf = () => '') {
  const first = days[0]
  const last = days[6]
  const bars = entries
    .filter((e) => e.start <= last && e.end >= first)
    .map((entry) => ({
      entry,
      startCol: Math.max(0, diffDays(first, entry.start)),
      endCol: Math.min(6, diffDays(first, entry.end)),
      continuesBefore: entry.start < first,
      continuesAfter: entry.end > last,
    }))
    .sort(
      (a, b) =>
        a.startCol - b.startCol ||
        b.endCol - b.startCol - (a.endCol - a.startCol) ||
        titleOf(a.entry.item).localeCompare(titleOf(b.entry.item)),
    )
  const laneEnds = []
  for (const bar of bars) {
    let lane = laneEnds.findIndex((end) => end < bar.startCol)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = bar.endCol
    bar.lane = lane
  }
  return { bars, laneCount: laneEnds.length }
}

/**
 * The dates after dragging a task from `grabbedDay` to `dropDay`: the whole span
 * moves, keeping its length. An unscheduled task (no `entry`) just gets the day.
 * @returns {{ due: string, startDate?: string }}
 */
export function movedDates(entry, grabbedDay, dropDay) {
  if (!entry) return { due: dropDay }
  const shift = diffDays(grabbedDay, dropDay)
  const hasStart = Boolean(detailsOf(entry.item).startDate)
  return {
    due: addDays(entry.end, shift),
    ...(hasStart && { startDate: addDays(entry.start, shift) }),
  }
}

/** The color name (see optionColors) of an item for a "color by" choice. */
export function colorOf(item, colorBy, { fields, groups, people = [] }) {
  const cols = calendarFields(fields)
  const pick = (index) => PALETTE[index % PALETTE.length]
  if (colorBy === 'status' || colorBy === 'priority') {
    const field = cols[colorBy]
    const option = field
      ? optionsOf(field).find((o) => o.value === item.values[field.id])
      : null
    return option?.color ?? 'gray'
  }
  if (colorBy === 'assignee') {
    const at = people.findIndex(
      (p) => p.value === item.values[cols.assignee?.id],
    )
    return at < 0 ? 'gray' : pick(at)
  }
  if (colorBy === 'section') {
    const at = groups.findIndex((g) => g.id === item.groupId)
    return at < 0 ? 'gray' : pick(at)
  }
  return 'blue'
}
