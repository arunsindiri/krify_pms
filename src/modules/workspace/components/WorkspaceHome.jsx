import { useMemo, useState } from 'react'
import { Filter, Plus } from 'lucide-react'
import krifyLogoMark from '@/shared/assets/krify-logo-mark.svg'
import {
  BookmarksCard,
  DocsCard,
  ProjectHealthCard,
  RecentCard,
  ResourcesCard,
  WorkloadCard,
} from '@/modules/workspace/components/HomeCards'
import ProjectsCard from '@/modules/workspace/components/ProjectsCard'
import {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  filterProjects,
  greetingFor,
  isHomeEmpty,
} from '@/modules/workspace/model/homeData'
import Button from '@/shared/ui/Button'
import ErrorState from '@/shared/ui/ErrorState'
import Menu from '@/shared/ui/Menu'

const CARDS = [
  { id: 'recent', label: 'Recent' },
  { id: 'docs', label: 'Docs' },
  { id: 'bookmarks', label: 'Bookmarks' },
  { id: 'projects', label: 'Projects' },
  { id: 'resources', label: 'Resources' },
  { id: 'health', label: 'Project Health' },
  { id: 'workload', label: 'Workload by Status' },
]

function Skeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading the dashboard"
      className="grid grid-cols-1 gap-5 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          className="h-48 animate-pulse rounded-2xl border border-border bg-surface"
        />
      ))}
    </div>
  )
}

/**
 * The Home dashboard (Figma node 132:624): the space header with its view
 * tabs, a greeting, Filters and Add Card, then the cards: Recent, Docs and
 * Bookmarks; Projects (the shared DataGrid); Resources, Project Health and
 * Workload by Status. Controlled and data-source independent: it renders the
 * `data` it is given (see model/homeData.js) and reports intent through
 * callbacks, so a development fixture today and API hooks later are
 * interchangeable. Card visibility and the project filters are the screen's
 * own view preferences.
 *
 * @param {object} props
 * @param {{ code: string, name: string }} props.space
 * @param {{ firstName: string }} props.user
 * @param {import('@/modules/workspace/model/homeData').HomeData | null} props.data
 * @param {'ready'|'loading'|'error'} [props.status]
 * @param {() => void} [props.onRetry]
 * @param {(project: object) => void} [props.onOpenProject]
 * @param {() => void} [props.onCreateProject]
 * @param {(message: string) => void} [props.onNotice] Reports something not available yet.
 * @param {Date} [props.now] For the greeting (default: now).
 */
function WorkspaceHome({
  space,
  user,
  data,
  status = 'ready',
  onRetry,
  onOpenProject,
  onCreateProject,
  onNotice,
  now = new Date(),
}) {
  const [hidden, setHidden] = useState({})
  const [filters, setFilters] = useState({ status: [], priority: [] })
  const shown = (id) => !hidden[id]
  const projects = useMemo(
    () => (data ? filterProjects(data.projects, filters) : []),
    [data, filters],
  )
  const activeFilters = filters.status.length + filters.priority.length
  const toggle = (key, id) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(id)
        ? f[key].filter((x) => x !== id)
        : [...f[key], id],
    }))
  const cardMenu = (id) => [
    {
      id: 'remove',
      label: 'Remove card',
      onSelect: () => setHidden((h) => ({ ...h, [id]: true })),
    },
  ]
  const projectActions = useMemo(
    () => ({
      onOpen: (project) => onOpenProject?.(project),
      onCopyLink: () => onNotice?.('Link copied.'),
    }),
    [onOpenProject, onNotice],
  )
  const filterItems = [
    ...PROJECT_STATUSES.map((s) => ({
      id: `status-${s.id}`,
      label: `Status: ${s.label}`,
      checked: filters.status.includes(s.id),
      onSelect: () => toggle('status', s.id),
    })),
    ...PROJECT_PRIORITIES.map((p, index) => ({
      id: `priority-${p.id}`,
      label: `Priority: ${p.label}`,
      checked: filters.priority.includes(p.id),
      separatorBefore: index === 0,
      onSelect: () => toggle('priority', p.id),
    })),
    ...(activeFilters > 0
      ? [
          {
            id: 'clear',
            label: 'Clear filters',
            separatorBefore: true,
            onSelect: () => setFilters({ status: [], priority: [] }),
          },
        ]
      : []),
  ]
  const hiddenCards = CARDS.filter((c) => hidden[c.id])

  return (
    <div className="space-y-6 p-6 font-ui">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-border">
        <span className="flex items-center gap-2 pb-2 text-lg font-bold text-fg">
          <span
            aria-hidden="true"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface shadow-2xs"
          >
            <img src={krifyLogoMark} alt="" className="size-5 object-contain" />
          </span>
          {space.name}
        </span>
        {/* The Home dashboard has the Overview only; List, Board, Calendar,
            Gantt, Team, Docs and + View belong to the project screens. */}
        <span
          aria-current="page"
          className="-mb-px border-b-2 border-brand px-1 pb-2 text-sm font-semibold text-brand"
        >
          Overview
        </span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-fg">
            {greetingFor(now.getHours())}, {user.firstName}!{' '}
            <span aria-hidden="true">👋</span>
          </h1>
          <p className="text-sm text-fg-secondary">
            Here&apos;s what&apos;s happening in {space.name} workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Menu
            label="Filters"
            items={filterItems}
            renderTrigger={(props) => (
              <Button variant="secondary" className="gap-2" {...props}>
                <Filter className="size-4" aria-hidden="true" />
                Filters{activeFilters > 0 ? ` · ${activeFilters}` : ''}
              </Button>
            )}
          />
          <Menu
            label="Add card"
            items={
              hiddenCards.length > 0
                ? hiddenCards.map((c) => ({
                    id: c.id,
                    label: c.label,
                    onSelect: () => setHidden((h) => ({ ...h, [c.id]: false })),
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

      {status === 'loading' && <Skeleton />}
      {status === 'error' && (
        <ErrorState
          title="The dashboard could not be loaded"
          message="Check your connection and try again."
          onRetry={onRetry}
        />
      )}
      {status === 'ready' && isHomeEmpty(data) && (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-fg-muted">
          Nothing to show in {space.name} yet.
        </p>
      )}
      {status === 'ready' && !isHomeEmpty(data) && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {shown('recent') && (
              <RecentCard
                items={data.recent}
                menuItems={cardMenu('recent')}
                onOpen={() => onNotice?.('Opening items needs the task APIs.')}
              />
            )}
            {shown('docs') && (
              <DocsCard
                items={data.docs}
                menuItems={cardMenu('docs')}
                onOpen={() => onNotice?.('Docs are not built yet.')}
              />
            )}
            {shown('bookmarks') && (
              <BookmarksCard
                items={data.bookmarks}
                menuItems={cardMenu('bookmarks')}
                onOpen={() => onNotice?.('Bookmarks need a backend API.')}
              />
            )}
          </div>
          {shown('projects') && (
            <ProjectsCard
              projects={projects}
              actions={projectActions}
              onCreateProject={onCreateProject}
            />
          )}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {shown('resources') && (
              <ResourcesCard
                items={data.resources}
                menuItems={cardMenu('resources')}
                onViewAll={() =>
                  onNotice?.('The Resources view is not built yet.')
                }
              />
            )}
            {shown('health') && <ProjectHealthCard health={data.health} />}
            {shown('workload') && <WorkloadCard items={data.workload} />}
          </div>
        </div>
      )}
    </div>
  )
}

export default WorkspaceHome
