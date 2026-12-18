import { useMemo, useState } from 'react'
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Circle,
  CirclePlay,
  Plus,
  Search,
  UserRound,
  Users,
} from 'lucide-react'
import { buildOverview } from '@/modules/work-items/model/overview'
import { formatShortDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'
import Button from '@/shared/ui/Button'
import PieChart from '@/shared/ui/charts/PieChart'
import StackedBar from '@/shared/ui/charts/StackedBar'
import DashboardCard from '@/shared/ui/DashboardCard'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import Menu from '@/shared/ui/Menu'
import Select from '@/shared/ui/Select'
import BrandLoader from '@/shared/ui/BrandLoader'

const PIE_COLORS = [
  '#0f766e',
  '#7c3aed',
  '#92400e',
  '#1f2937',
  '#64748b',
  '#ef4444',
  '#f59e0b',
]
const RANGES = [7, 30, 90]
const CARD_IDS = [
  ['kpis', 'Summary'],
  ['workload', 'Workload by Status'],
  ['assignee', 'Total Tasks by Assignee'],
  ['due', 'Tasks Due This Week or Overdue'],
]

function Kpi({ icon, tone, label, value }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <span
        className={`flex size-12 items-center justify-center rounded-full ${tone}`}
      >
        {icon}
      </span>
      <div>
        <p className="text-sm text-fg-secondary">{label}</p>
        <p className="text-2xl leading-8 font-bold text-fg">{value}</p>
        <p className="text-xs text-fg-muted">tasks</p>
      </div>
    </div>
  )
}

function DueRow({ task, done, fields, titleFieldId, people, onOpen, now }) {
  const dueField = fields.find((f) => f.type === 'date')
  const priority = fields.find((f) => f.type === 'priority')
  const who = people.find(
    (p) => p.value === task.values[fields.find((f) => f.type === 'people')?.id],
  )
  const due = dueField ? task.values[dueField.id] : null
  const overdue =
    !done &&
    due &&
    new Date(`${due}T00:00:00`) <
      new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const level = priority?.config?.options?.find(
    (o) => o.value === task.values[priority.id],
  )
  return (
    <li className="grid grid-cols-[1fr_2.5rem_6rem_6rem] items-center gap-3 border-t border-border px-2 py-3 text-sm">
      <span className="flex min-w-0 items-center gap-3">
        <Circle className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
        <button
          type="button"
          onClick={() => onOpen(task.id)}
          className="min-w-0 truncate rounded text-left font-medium text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus"
        >
          {String(task.values[titleFieldId] ?? '')}
        </button>
      </span>
      {who ? (
        <Avatar name={who.label} size="sm" />
      ) : (
        <UserRound className="size-4 text-fg-muted" aria-label="Unassigned" />
      )}
      <span
        className={overdue ? 'font-medium text-danger' : 'text-fg-secondary'}
      >
        {formatShortDate(due)}
      </span>
      <span className="text-fg-secondary">{level?.label ?? ''}</span>
    </li>
  )
}

/**
 * The project Overview (Figma 312:1139): summary counts, Workload by Status,
 * Total Tasks by Assignee and the tasks due this week or overdue. Everything
 * is derived from the project's tasks (model/overview.js), so it always agrees
 * with the List and Board. Cards can be removed and added back with Add Card;
 * the range sets how far back overdue tasks are listed.
 *
 * @param {object} props
 * @param {object[]} props.items
 * @param {object[]} props.fields
 * @param {{ value: string, label: string }[]} [props.people]
 * @param {(itemId: string) => void} props.onOpenTask
 * @param {Date} [props.now]
 */
function ProjectOverview({
  items,
  fields,
  people = [],
  onOpenTask,
  now = new Date(),
  status = 'ready',
  readOnly = false,
  canCreateTask = true,
  onCreateTask,
}) {
  const [rangeDays, setRangeDays] = useState(30)
  const [subtasks, setSubtasks] = useState(true)
  const [showClosed, setShowClosed] = useState(true)
  const [query, setQuery] = useState(null)
  const [hidden, setHidden] = useState({})
  const overview = useMemo(
    () =>
      buildOverview({
        items,
        fields,
        people,
        now,
        rangeDays,
        includeSubtasks: subtasks,
      }),
    [items, fields, people, now, rangeDays, subtasks],
  )
  if (status === 'loading') {
    return (
      <div className="flex min-h-48 items-center justify-center p-6">
        <BrandLoader size="md" label="Loading overview" />
      </div>
    )
  }
  if (status !== 'ready') {
    return (
      <ErrorState
        title="Overview unavailable"
        message="Project summary metrics cannot be shown until project data loads."
      />
    )
  }

  const hasTasks = items.length > 0
  const allowCreate =
    canCreateTask && !readOnly && typeof onCreateTask === 'function'
  const createAction = allowCreate ? (
    <Button size="sm" onClick={onCreateTask}>
      Create First Task
    </Button>
  ) : null
  const titleFieldId = fields[0].id
  const groups = overview.dueGroups
    .filter((g) => showClosed || g.id !== 'done')
    .map((g) => ({
      ...g,
      tasks: g.tasks.filter(
        (t) =>
          !query ||
          String(t.values[titleFieldId] ?? '')
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    }))
    .filter((g) => g.tasks.length > 0)
  const hiddenCards = CARD_IDS.filter(([id]) => hidden[id])
  const remove = (id) => [
    {
      id: 'remove',
      label: 'Remove card',
      onSelect: () => setHidden((h) => ({ ...h, [id]: true })),
    },
  ]
  const chip = (on) =>
    `rounded-full border px-3 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-focus ${on ? 'border-brand/30 bg-brand-subtle text-brand' : 'border-border text-fg-secondary'}`

  return (
    <div className="space-y-5 font-ui">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-fg">Overview</h2>
        <div className="flex items-center gap-2">
          {hasTasks && (
            <div className="w-44">
              <Select
                aria-label="Date range"
                value={rangeDays}
                onChange={(e) => setRangeDays(Number(e.target.value))}
              >
                {RANGES.map((d) => (
                  <option key={d} value={d}>
                    Last {d} days
                  </option>
                ))}
              </Select>
            </div>
          )}
          <Menu
            label="Add card"
            items={
              hiddenCards.length
                ? hiddenCards.map(([id, label]) => ({
                    id,
                    label,
                    onSelect: () => setHidden((h) => ({ ...h, [id]: false })),
                  }))
                : [{ id: 'none', label: 'All cards are shown', disabled: true }]
            }
            renderTrigger={(props) => (
              <Button className="gap-2" {...props}>
                <Plus className="size-4" aria-hidden="true" /> Add Card
              </Button>
            )}
          />
        </div>
      </div>

      {!hidden.kpis && (
        <div className="grid gap-5 md:grid-cols-3">
          <Kpi
            icon={
              <UserRound className="size-5 text-brand" aria-hidden="true" />
            }
            tone="bg-brand-subtle"
            label="Unassigned"
            value={overview.unassigned}
          />
          <Kpi
            icon={
              <CirclePlay className="size-5 text-success" aria-hidden="true" />
            }
            tone="bg-success-subtle"
            label="In Progress"
            value={overview.inProgress}
          />
          <Kpi
            icon={
              <CheckCircle2
                className="size-5 text-purple-600"
                aria-hidden="true"
              />
            }
            tone="bg-purple-50"
            label="Completed"
            value={overview.completed}
          />
        </div>
      )}

      {!hidden.workload && (
        <DashboardCard
          title="Workload by Status"
          menuItems={remove('workload')}
        >
          {!hasTasks ? (
            <EmptyState
              compact
              icon={BarChart3}
              title="No workload data yet"
              description={
                readOnly
                  ? 'This project is archived and has no tasks.'
                  : 'Tasks will appear here by status once you create your first task.'
              }
              actions={createAction}
            />
          ) : overview.byStatus.length === 0 ? (
            <p className="py-4 text-sm text-fg-muted">
              This project has no Status column.
            </p>
          ) : (
            <>
              <StackedBar
                label="Workload by status"
                segments={overview.byStatus}
                max={Math.max(100, Math.ceil(overview.total / 10) * 10)}
              />
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-fg-secondary">
                {overview.byStatus.map((s) => (
                  <li key={s.label} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{ background: s.color }}
                    />
                    {s.label} <strong className="text-fg">{s.value}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </DashboardCard>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        {!hidden.assignee && (
          <DashboardCard
            title="Total Tasks by Assignee"
            menuItems={remove('assignee')}
          >
            {!hasTasks ? (
              <EmptyState
                compact
                icon={Users}
                title="No tasks assigned yet"
                description="Assignees and distribution will appear once tasks are added."
              />
            ) : overview.byAssignee.length === 0 ? (
              <p className="py-4 text-sm text-fg-muted">No assigned tasks.</p>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-8 py-4">
                <div className="size-44">
                  <PieChart
                    label="Tasks by assignee"
                    slices={overview.byAssignee.map((a, i) => ({
                      label: a.label,
                      value: a.value,
                      color: PIE_COLORS[i % PIE_COLORS.length],
                    }))}
                  />
                </div>
                <ul className="space-y-2 text-sm">
                  {overview.byAssignee.map((a, i) => (
                    <li key={a.id} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-2.5 rounded-full"
                        style={{
                          background: PIE_COLORS[i % PIE_COLORS.length],
                        }}
                      />
                      <span className="text-fg">{a.label}</span>
                      <span className="text-fg-muted">{a.percent}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </DashboardCard>
        )}
        {!hidden.due && (
          <DashboardCard
            title="Tasks Due This Week or Overdue"
            menuItems={remove('due')}
          >
            {!hasTasks ? (
              <EmptyState
                compact
                icon={CalendarClock}
                title="No upcoming due dates"
                description="Tasks with due dates will appear here automatically."
                actions={createAction}
              />
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className={chip(true)}>Group: Due date</span>
                  <button
                    type="button"
                    aria-pressed={subtasks}
                    onClick={() => setSubtasks(!subtasks)}
                    className={chip(subtasks)}
                  >
                    Subtasks
                  </button>
                  <button
                    type="button"
                    aria-pressed={showClosed}
                    onClick={() => setShowClosed(!showClosed)}
                    className={chip(showClosed)}
                  >
                    Closed
                  </button>
                  <button
                    type="button"
                    aria-label="Search tasks"
                    aria-pressed={query !== null}
                    onClick={() => setQuery(query === null ? '' : null)}
                    className="rounded p-1.5 text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <Search className="size-4" aria-hidden="true" />
                  </button>
                  {query !== null && (
                    <input
                      autoFocus
                      type="search"
                      aria-label="Search the due list"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="h-8 rounded-lg border border-border-control px-3 text-sm focus-visible:outline-2 focus-visible:outline-focus"
                    />
                  )}
                </div>
                {groups.length === 0 ? (
                  <p className="py-6 text-center text-sm text-fg-muted">
                    Nothing is due this week.
                  </p>
                ) : (
                  groups.map((group) => (
                    <section
                      key={group.id}
                      aria-label={group.label}
                      className="mb-2"
                    >
                      <h3
                        className={`flex items-center gap-2 px-2 py-2 text-sm font-semibold ${group.id === 'overdue' ? 'text-danger' : 'text-fg'}`}
                      >
                        {group.label}
                        <span className="font-normal text-fg-muted">
                          {group.tasks.length}
                        </span>
                      </h3>
                      <ul>
                        {group.tasks.map((task) => (
                          <DueRow
                            key={task.id}
                            task={task}
                            fields={fields}
                            titleFieldId={titleFieldId}
                            people={people}
                            onOpen={onOpenTask}
                            now={now}
                          />
                        ))}
                      </ul>
                    </section>
                  ))
                )}
              </>
            )}
          </DashboardCard>
        )}
      </div>
    </div>
  )
}

export default ProjectOverview
