import { useMemo, useState } from 'react'
import { Calendar, Folder, MoreHorizontal, Plus } from 'lucide-react'
import {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
} from '@/modules/workspace/model/homeData'
import { formatShortDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'
import Badge from '@/shared/ui/Badge'
import ProgressBar from '@/shared/ui/charts/ProgressBar'
import DashboardCard from '@/shared/ui/DashboardCard'
import DataGrid from '@/shared/ui/data-grid/DataGrid'
import Menu from '@/shared/ui/Menu'

const statusOf = (id) => PROJECT_STATUSES.find((s) => s.id === id)
const priorityOf = (id) => PROJECT_PRIORITIES.find((p) => p.id === id)
const DOT = {
  danger: 'bg-danger',
  warning: 'bg-warning',
  success: 'bg-success',
}
const BAR = { success: 'bg-brand', warning: 'bg-brand', danger: 'bg-brand' }

function RowMenu({ project, actions }) {
  return (
    <Menu
      label={`${project.name} actions`}
      items={[
        {
          id: 'open',
          label: 'Open project',
          onSelect: () => actions.onOpen(project),
        },
        {
          id: 'link',
          label: 'Copy link',
          onSelect: () => actions.onCopyLink(project),
        },
      ]}
      renderTrigger={(props) => (
        <button
          type="button"
          tabIndex={-1}
          data-grid-control=""
          aria-label={`${project.name} actions`}
          className="rounded p-1 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
          {...props}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
      )}
    />
  )
}

function columnsFor(actions) {
  return [
    {
      id: 'name',
      header: 'Project Name',
      sortable: true,
      width: 390,
      accessor: (p) => p.name,
      cell: ({ data }) => (
        <span className="flex items-center gap-3">
          <Folder className="size-4 shrink-0 text-brand" aria-hidden="true" />
          <span className="min-w-0">
            <button
              type="button"
              tabIndex={-1}
              data-grid-control=""
              onClick={() => actions.onOpen(data)}
              className="block max-w-full truncate rounded text-left text-sm font-semibold text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus"
            >
              {data.name}
            </button>
            <span className="block truncate text-xs text-fg-muted">
              {data.category} • {data.area}
            </span>
          </span>
        </span>
      ),
    },
    {
      id: 'owner',
      header: 'Owner',
      sortable: true,
      width: 300,
      accessor: (p) => p.owner.name,
      cell: ({ data }) => (
        <span className="flex items-center gap-2">
          <Avatar name={data.owner.name} size="sm" decorative />
          <span className="truncate">{data.owner.name}</span>
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      width: 180,
      accessor: (p) => statusOf(p.status)?.label,
      cell: ({ data }) => {
        const s = statusOf(data.status)
        return <Badge variant={s?.variant}>{s?.label ?? data.status}</Badge>
      },
    },
    {
      id: 'progress',
      header: 'Progress',
      sortable: true,
      width: 240,
      accessor: (p) => p.progress,
      cell: ({ data }) => (
        <span className="flex items-center gap-3">
          <span className="w-10 text-sm font-semibold text-fg">
            {data.progress}%
          </span>
          <ProgressBar
            value={data.progress}
            label={`${data.name} progress`}
            tone={BAR[statusOf(data.status)?.variant] ?? 'bg-brand'}
            className="w-32"
          />
        </span>
      ),
    },
    {
      id: 'dueDate',
      header: 'Due Date',
      sortable: true,
      width: 190,
      accessor: (p) => p.dueDate,
      cell: ({ data }) => (
        <span className="flex items-center gap-2 text-fg-secondary">
          <Calendar className="size-3.5" aria-hidden="true" />
          {formatShortDate(data.dueDate)}
        </span>
      ),
    },
    {
      id: 'priority',
      header: 'Priority',
      sortable: true,
      width: 160,
      accessor: (p) => priorityOf(p.priority)?.label,
      cell: ({ data }) => {
        const p = priorityOf(data.priority)
        return (
          <Badge variant={p?.variant === 'danger' ? 'danger' : p?.variant}>
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${DOT[p?.variant] ?? 'bg-fg-muted'}`}
            />
            {p?.label ?? data.priority}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      header: '',
      width: 50,
      cell: ({ data }) => <RowMenu project={data} actions={actions} />,
    },
  ]
}

/**
 * The Projects table of the Home dashboard (Figma 132:624): the shared DataGrid
 * with the project columns. Sorting is the grid's; `projects` arrive already
 * filtered by the screen.
 *
 * @param {object} props
 * @param {import('@/modules/workspace/model/homeData').HomeProject[]} props.projects
 * @param {{ onOpen: Function, onCopyLink: Function }} props.actions
 * @param {() => void} [props.onCreateProject]
 */
function ProjectsCard({ projects, actions, onCreateProject }) {
  const [sorting, setSorting] = useState(null)
  const columns = useMemo(() => columnsFor(actions), [actions])
  const rows = useMemo(() => {
    const list = [...projects]
    if (sorting) {
      const column = columns.find((c) => c.id === sorting.columnId)
      const factor = sorting.direction === 'desc' ? -1 : 1
      list.sort((a, b) => {
        const x = column.accessor(a)
        const y = column.accessor(b)
        return x === y ? 0 : (x > y ? 1 : -1) * factor
      })
    }
    return list.map((p) => ({
      id: p.id,
      data: p,
    }))
  }, [projects, sorting, columns])

  return (
    <DashboardCard
      title="Projects"
      info="Projects in this space"
      action={
        typeof onCreateProject === 'function' ? (
          <button
            type="button"
            aria-label="Create project"
            title="Create project"
            onClick={onCreateProject}
            className="rounded p-0.5 text-fg-muted hover:bg-page hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        ) : null
      }
    >
      <DataGrid
        label="Projects"
        columns={columns}
        rows={rows}
        sorting={sorting}
        onSortingChange={setSorting}
        getRowLabel={(row) => row.data.name}
        emptyMessage="No projects match the filters."
        virtualization={{ rowHeight: 64, threshold: 1000 }}
        maxHeight="26rem"
      />
    </DashboardCard>
  )
}

export default ProjectsCard
