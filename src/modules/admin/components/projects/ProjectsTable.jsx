import { useMemo } from 'react'
import { Link } from 'react-router'
import {
  ProjectHealthBadge,
  ProjectStatusBadge,
} from '@/modules/admin/components/projects/ProjectStatusBadge'
import { formatDate } from '@/shared/lib/format/date'
import Button from '@/shared/ui/Button'
import ProgressBar from '@/shared/ui/charts/ProgressBar'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

/**
 * Reusable DataGrid of projects for Admin > Projects and Space details.
 */
function ProjectsTable({
  projects,
  spacesById,
  loading,
  error,
  onRetry,
  onAction,
  canManage,
  showSpace = true,
  projectLinkBase = '/admin/projects',
  emptyTitle = 'No projects yet',
  emptyDescription = 'Create a project to start tracking work.',
}) {
  const columns = useMemo(() => {
    const cols = [
      {
        id: 'name',
        header: 'Project',
        width: 280,
        accessor: (row) => (row ? `${row.name} ${row.code}` : ''),
        cell: ({ data }) =>
          data ? (
            <Link
              to={`${projectLinkBase}/${data.id}`}
              className="flex min-w-0 items-center gap-2 font-medium text-fg hover:text-brand hover:underline"
            >
              <span className="shrink-0 rounded bg-page px-1.5 py-0.5 text-xs font-semibold text-fg-secondary">
                {data.code}
              </span>
              <span className="truncate">{data.name}</span>
            </Link>
          ) : null,
      },
    ]

    if (showSpace) {
      cols.push({
        id: 'space',
        header: 'Space',
        width: 180,
        accessor: (row) =>
          row ? (spacesById?.get(row.spaceId)?.name ?? row.spaceId) : '',
        cell: ({ data }) => {
          if (!data) return null
          const space = spacesById?.get(data.spaceId)
          return space ? (
            <Link
              to={`/admin/spaces/${space.id}`}
              className="truncate text-fg-secondary hover:text-brand hover:underline"
            >
              {space.name}
            </Link>
          ) : (
            <span className="truncate text-fg-muted">—</span>
          )
        },
      })
    }

    cols.push(
      {
        id: 'status',
        header: 'Status',
        width: 130,
        accessor: (row) => row?.status ?? '',
        cell: ({ data }) =>
          data ? <ProjectStatusBadge status={data.status} /> : null,
      },
      {
        id: 'health',
        header: 'Health',
        width: 130,
        accessor: (row) => row?.health ?? '',
        cell: ({ data }) =>
          data ? <ProjectHealthBadge health={data.health} /> : null,
      },
      {
        id: 'progress',
        header: 'Progress',
        width: 150,
        accessor: (row) => row?.progress ?? 0,
        cell: ({ data }) =>
          data ? (
            <div className="flex w-full items-center gap-2">
              <div className="min-w-0 flex-1">
                <ProgressBar value={data.progress ?? 0} />
              </div>
              <span className="w-9 text-right text-xs text-fg-secondary">
                {data.progress ?? 0}%
              </span>
            </div>
          ) : null,
      },
      {
        id: 'members',
        header: 'Members',
        width: 100,
        accessor: (row) => row?.memberCount ?? 0,
      },
      {
        id: 'dueDate',
        header: 'Due date',
        width: 130,
        accessor: (row) => row?.dueDate ?? '',
        cell: ({ data }) =>
          data ? (
            <span className="text-fg-secondary">
              {data.dueDate ? formatDate(data.dueDate) : '—'}
            </span>
          ) : null,
      },
    )

    if (onAction) {
      cols.push({
        id: 'actions',
        header: 'Actions',
        width: 250,
        cell: ({ data }) => {
          if (!data) return null
          const archived = data.status === 'archived'
          const allowManage =
            typeof canManage === 'function'
              ? canManage(data)
              : Boolean(canManage)
          return (
            <span className="flex items-center gap-2">
              <Link
                to={`/projects/${data.id}`}
                className="text-xs font-medium text-brand hover:underline"
              >
                Open
              </Link>
              {allowManage && !archived && (
                <Button
                  size="sm"
                  variant="secondary"
                  tabIndex={-1}
                  onClick={() => onAction({ kind: 'edit', project: data })}
                >
                  Edit
                </Button>
              )}
              {allowManage && (
                <Button
                  size="sm"
                  variant="secondary"
                  tabIndex={-1}
                  onClick={() =>
                    onAction({
                      kind: archived ? 'restore' : 'archive',
                      project: data,
                    })
                  }
                >
                  {archived ? 'Restore' : 'Archive'}
                </Button>
              )}
            </span>
          )
        },
      })
    }

    return cols
  }, [spacesById, showSpace, projectLinkBase, onAction, canManage])

  const rows = useMemo(
    () => (projects ?? []).map((data) => ({ id: data.id, data })),
    [projects],
  )
  const gridStatus = error ? 'error' : loading ? 'loading' : 'ready'

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <DataGrid
        label="Projects"
        rows={rows}
        columns={columns}
        status={gridStatus}
        onRetry={onRetry}
        errorMessage={error}
        emptyMessage={emptyTitle || emptyDescription}
        getRowLabel={(row) => row.data.name}
      />
    </div>
  )
}

export default ProjectsTable
