// The project Overview (Figma 312:1139) derived from the tasks themselves, so
// it can never disagree with the List and Board. Pure. Status categories are
// provisional (no confirmed workflow): a status whose label says "done" or
// "complete" counts as completed, one that says "progress" as in progress.
import { optionsOf } from './fieldTypes/common'
import { boardField } from './board'
import { detailsOf } from './taskDetails'

/** 'done', 'progress' or 'todo' for a status option, preferring backend category. */
export function statusKind(option) {
  if (option?.category === 'completed') return 'done'
  if (option?.category === 'in_progress') return 'progress'
  if (option?.category === 'not_started') return 'todo'
  const label = option?.label ?? ''
  if (/done|complete/i.test(label)) return 'done'
  if (/progress/i.test(label)) return 'progress'
  return 'todo'
}

const OPTION_COLOR = {
  gray: '#94a3b8',
  blue: '#0052ff',
  green: '#12b76a',
  yellow: '#f5a623',
  orange: '#f97316',
  red: '#ef4444',
  purple: '#7c3aed',
  pink: '#ec4899',
}

/**
 * @param {object} args
 * @param {object[]} args.items
 * @param {object[]} args.fields
 * @param {{ value: string, label: string }[]} [args.people]
 * @param {Date} [args.now]
 * @param {number} [args.rangeDays] How far back overdue tasks are listed (default 30).
 * @param {boolean} [args.includeSubtasks] Whether the due list includes subtasks (default true).
 */
export function buildOverview({
  items,
  fields,
  people = [],
  now = new Date(),
  rangeDays = 30,
  includeSubtasks = true,
}) {
  const tasks = items // every task and subtask counts
  const status = boardField(fields)
  const assigneeField = fields.find((f) => f.type === 'people')
  const dueField = fields.find((f) => f.type === 'date')
  const options = status ? optionsOf(status) : []
  const optionOf = (item) =>
    options.find((o) => o.value === item.values[status?.id])
  const isDone = (item) =>
    detailsOf(item).completed || statusKind(optionOf(item)) === 'done'

  const assigneeOf = (item) =>
    assigneeField ? item.values[assigneeField.id] : undefined
  const unassigned = tasks.filter((t) => !assigneeOf(t)).length
  const inProgress = tasks.filter(
    (t) => !isDone(t) && statusKind(optionOf(t)) === 'progress',
  ).length
  const completed = tasks.filter(isDone).length

  const byStatus = options.map((o) => ({
    label: o.label,
    value: tasks.filter((t) => t.values[status.id] === o.value).length,
    color:
      typeof o.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(o.color)
        ? o.color
        : (OPTION_COLOR[o.color] ?? OPTION_COLOR.gray),
  }))

  const counts = new Map()
  for (const task of tasks) {
    const who = assigneeOf(task)
    if (who) counts.set(who, (counts.get(who) ?? 0) + 1)
  }
  const assigned = [...counts.values()].reduce((a, b) => a + b, 0)
  const byAssignee = [...counts.entries()]
    .map(([id, value]) => ({
      id,
      label: people.find((p) => p.value === id)?.label ?? id,
      value,
      percent: assigned ? Math.round((value / assigned) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.value - a.value)

  // Due this week or overdue, and not closed: grouped as Overdue and Due this week.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekEnd = new Date(today)
  weekEnd.setDate(weekEnd.getDate() + 7)
  const dueOf = (t) => {
    const value = dueField ? t.values[dueField.id] : null
    return value ? new Date(`${value}T00:00:00`) : null
  }
  const from = new Date(today)
  from.setDate(from.getDate() - rangeDays)
  const listed = includeSubtasks ? tasks : tasks.filter((t) => !t.parentId)
  const due = listed
    .filter(
      (t) => !isDone(t) && dueOf(t) && dueOf(t) < weekEnd && dueOf(t) >= from,
    )
    .sort((a, b) => dueOf(a) - dueOf(b))
  const dueGroups = [
    {
      id: 'overdue',
      label: 'Overdue',
      tasks: due.filter((t) => dueOf(t) < today),
    },
    {
      id: 'week',
      label: 'Due this week',
      tasks: due.filter((t) => dueOf(t) >= today),
    },
    { id: 'done', label: 'Done', tasks: listed.filter(isDone).slice(0, 3) },
  ].filter((g) => g.tasks.length > 0)

  return {
    unassigned,
    inProgress,
    completed,
    byStatus,
    byAssignee,
    dueGroups,
    total: tasks.length,
  }
}
