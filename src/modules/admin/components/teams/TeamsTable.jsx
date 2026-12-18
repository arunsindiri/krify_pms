import { useMemo } from 'react'
import { Link } from 'react-router'
import { UsersRound } from 'lucide-react'
import { displayName } from '@/modules/admin/lib/format'
import { formatDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'
import Button from '@/shared/ui/Button'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

const ROW_HEIGHT = 52

/**
 * Teams DataGrid. Presentation only: parent owns data and permissions.
 */
function TeamsTable({
  teams,
  leads,
  status,
  onRetry,
  onEdit,
  onDelete,
  emptyMessage = 'No teams match your search.',
}) {
  const columns = useMemo(() => {
    const base = [
      {
        id: 'name',
        header: 'Team',
        width: 280,
        accessor: (team) => team.name,
        cell: ({ data: team }) => (
          <Link
            to={encodeURIComponent(team.id)}
            tabIndex={-1}
            className="flex min-w-0 items-center gap-2.5 font-medium text-fg hover:text-brand hover:underline"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-brand"
            >
              <UsersRound className="size-4" />
            </span>
            <span className="truncate">{team.name}</span>
          </Link>
        ),
      },
      {
        id: 'lead',
        header: 'Team lead',
        width: 220,
        accessor: (team) => {
          if (!team.leadId) return 'Unassigned'
          const lead = leads?.get(team.leadId)
          return lead ? displayName(lead) : team.leadId
        },
        cell: ({ data: team }) => {
          if (!team.leadId) {
            return <span className="text-fg-muted">Unassigned</span>
          }
          const lead = leads?.get(team.leadId)
          const label = lead ? displayName(lead) : 'Loading…'
          return (
            <span className="flex min-w-0 items-center gap-2">
              {lead && <Avatar name={label} size="sm" decorative />}
              <span className="truncate text-fg-secondary">{label}</span>
            </span>
          )
        },
      },
      {
        id: 'createdAt',
        header: 'Created',
        width: 150,
        accessor: (team) => team.createdAt ?? '',
        cell: ({ data: team }) => (
          <span className="text-fg-secondary">
            {formatDate(team.createdAt) || '—'}
          </span>
        ),
      },
      {
        id: 'updatedAt',
        header: 'Updated',
        width: 150,
        accessor: (team) => team.updatedAt ?? '',
        cell: ({ data: team }) => (
          <span className="text-fg-secondary">
            {formatDate(team.updatedAt) || '—'}
          </span>
        ),
      },
    ]

    if (onEdit || onDelete) {
      base.push({
        id: 'actions',
        header: 'Actions',
        width: 170,
        cell: ({ data: team }) => (
          <div className="flex items-center gap-1.5">
            {onEdit && (
              <Button
                variant="secondary"
                size="sm"
                tabIndex={-1}
                onClick={() => onEdit(team)}
              >
                Edit
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="sm"
                tabIndex={-1}
                className="text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => onDelete(team)}
              >
                Delete
              </Button>
            )}
          </div>
        ),
      })
    }

    return base
  }, [leads, onEdit, onDelete])

  const rows = useMemo(
    () => teams.map((team) => ({ id: team.id, data: team })),
    [teams],
  )

  return (
    <DataGrid
      label="Teams"
      columns={columns}
      rows={rows}
      status={status}
      onRetry={onRetry}
      getRowLabel={(row) => row.data.name}
      emptyMessage={emptyMessage}
      virtualization={{ rowHeight: ROW_HEIGHT, threshold: 200 }}
    />
  )
}

export default TeamsTable
