import {
  BookOpen,
  CheckCircle2,
  Circle,
  CircleDot,
  Code2,
  FileText,
  FolderKanban,
  HardDrive,
  Layers,
  MessageCircle,
  PenTool,
  QrCode,
  Shield,
} from 'lucide-react'
import { percentOf } from '@/modules/workspace/model/homeData'
import BarChart from '@/shared/ui/charts/BarChart'
import DonutChart from '@/shared/ui/charts/DonutChart'
import ProgressBar from '@/shared/ui/charts/ProgressBar'
import DashboardCard from '@/shared/ui/DashboardCard'

// The small cards of the Home dashboard (Figma 132:624). Each takes its slice
// of the HomeData (see model/homeData.js) and its "…" menu items; none knows
// where the data comes from.

const RECENT_ICON = {
  done: <CheckCircle2 className="size-4 text-brand" aria-hidden="true" />,
  task: <CircleDot className="size-4 text-fg-muted" aria-hidden="true" />,
  review: <Circle className="size-4 text-border-control" aria-hidden="true" />,
  meeting: (
    <MessageCircle className="size-4 text-fg-muted" aria-hidden="true" />
  ),
}
const BOOKMARK_ICON = {
  design: <PenTool className="size-4 text-rose-500" aria-hidden="true" />,
  tracker: <FolderKanban className="size-4 text-brand" aria-hidden="true" />,
  drive: <HardDrive className="size-4 text-emerald-600" aria-hidden="true" />,
  notes: <BookOpen className="size-4 text-fg" aria-hidden="true" />,
}
const RESOURCE_ICON = {
  development: <Code2 className="size-4 text-brand" aria-hidden="true" />,
  design: <PenTool className="size-4 text-brand" aria-hidden="true" />,
  qa: <Shield className="size-4 text-violet-600" aria-hidden="true" />,
  ba: <FileText className="size-4 text-violet-600" aria-hidden="true" />,
}

const Row = ({ icon, children, aside }) => (
  <li className="flex items-center gap-3 py-1.5 text-sm text-fg">
    <span className="flex size-5 shrink-0 items-center justify-center">
      {icon}
    </span>
    <span className="min-w-0 flex-1 truncate">{children}</span>
    {aside && <span className="shrink-0 text-xs text-fg-muted">{aside}</span>}
  </li>
)

const Empty = ({ children }) => (
  <p className="py-4 text-sm text-fg-muted">{children}</p>
)

export function RecentCard({ items, menuItems, onOpen }) {
  return (
    <DashboardCard title="Recent" menuItems={menuItems}>
      {items.length === 0 ? (
        <Empty>Nothing opened recently.</Empty>
      ) : (
        <ul>
          {items.map((item) => (
            <Row
              key={item.id}
              icon={RECENT_ICON[item.kind] ?? RECENT_ICON.task}
              aside={item.when}
            >
              <button
                type="button"
                onClick={() => onOpen?.(item)}
                className={`max-w-full truncate rounded text-left hover:underline focus-visible:outline-2 focus-visible:outline-focus ${item.completed ? 'text-fg-muted line-through' : ''}`}
              >
                {item.title}
              </button>
            </Row>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}

export function DocsCard({ items, menuItems, onOpen }) {
  return (
    <DashboardCard title="Docs" menuItems={menuItems}>
      {items.length === 0 ? (
        <Empty>No docs yet.</Empty>
      ) : (
        <ul>
          {items.map((doc) => (
            <Row
              key={doc.id}
              icon={
                <FileText className="size-4 text-brand" aria-hidden="true" />
              }
              aside={doc.date}
            >
              <button
                type="button"
                onClick={() => onOpen?.(doc)}
                className="max-w-full truncate rounded text-left hover:underline focus-visible:outline-2 focus-visible:outline-focus"
              >
                {doc.title}
              </button>
            </Row>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}

export function BookmarksCard({ items, menuItems, onOpen }) {
  return (
    <DashboardCard title="Bookmarks" menuItems={menuItems}>
      {items.length === 0 ? (
        <Empty>No bookmarks yet.</Empty>
      ) : (
        <ul>
          {items.map((mark) => (
            <Row
              key={mark.id}
              icon={
                BOOKMARK_ICON[mark.icon] ?? (
                  <QrCode className="size-4" aria-hidden="true" />
                )
              }
            >
              <button
                type="button"
                onClick={() => onOpen?.(mark)}
                className="max-w-full truncate rounded text-left hover:underline focus-visible:outline-2 focus-visible:outline-focus"
              >
                {mark.title}
              </button>
            </Row>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}

export function ResourcesCard({ items, onViewAll, menuItems }) {
  return (
    <DashboardCard
      title="Resources"
      info="Team capacity by discipline"
      action={
        <button
          type="button"
          onClick={onViewAll}
          className="rounded text-sm font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-focus"
        >
          View All
        </button>
      }
      menuItems={menuItems}
    >
      {items.length === 0 ? (
        <Empty>No resource data.</Empty>
      ) : (
        <ul className="space-y-4">
          {items.map((r) => {
            const percent = percentOf(r.used, r.total)
            return (
              <li
                key={r.id}
                className="grid grid-cols-[2rem_6.5rem_3rem_1fr_2.5rem] items-center gap-3 text-sm"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand-subtle">
                  {RESOURCE_ICON[r.icon] ?? (
                    <Layers className="size-4" aria-hidden="true" />
                  )}
                </span>
                <span className="truncate text-fg">{r.label}</span>
                <span className="text-fg-secondary">
                  {r.used} / {r.total}
                </span>
                <ProgressBar value={percent} label={`${r.label} utilisation`} />
                <span className="text-right font-medium text-fg">
                  {percent}%
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </DashboardCard>
  )
}

const HEALTH = [
  { key: 'onTime', label: 'On Time', color: '#10b981' },
  { key: 'atRisk', label: 'At Risk', color: '#f59e0b' },
  { key: 'delayed', label: 'Delayed', color: '#ef4444' },
]

export function ProjectHealthCard({ health }) {
  const segments = HEALTH.map((h) => ({
    label: h.label,
    value: health[h.key],
    color: h.color,
  }))
  return (
    <DashboardCard title="Project Health" info="Projects by delivery status">
      {health.total === 0 ? (
        <Empty>No projects to measure.</Empty>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-8 py-2">
          <DonutChart
            segments={segments}
            centerValue={health.total}
            centerLabel="Projects"
            label="Project health"
          />
          <ul className="space-y-3 text-sm">
            {HEALTH.map((h) => (
              <li key={h.key} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ background: h.color }}
                />
                <span className="w-16 text-fg">{h.label}</span>
                <span className="font-semibold text-fg">{health[h.key]}</span>
                <span className="text-fg-muted">
                  ({percentOf(health[h.key], health.total)}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashboardCard>
  )
}

const WORKLOAD_COLORS = ['#c7d2fe', 'var(--color-brand)', '#6ee7b7']

export function WorkloadCard({ items }) {
  const max = Math.max(20, ...items.map((i) => i.value))
  return (
    <DashboardCard title="Workload by Status" info="Tasks by status">
      {items.length === 0 ? (
        <Empty>No tasks yet.</Empty>
      ) : (
        <BarChart
          label="Workload by status"
          max={Math.ceil(max / 5) * 5}
          bars={items.map((i, index) => ({
            ...i,
            color: WORKLOAD_COLORS[index % WORKLOAD_COLORS.length],
          }))}
        />
      )}
    </DashboardCard>
  )
}
