import { useMemo } from 'react'
import { Link } from 'react-router'
import RoleBadge from '@/modules/admin/components/RoleBadge'
import StatusBadge from '@/modules/admin/components/StatusBadge'
import { formatDate } from '@/shared/lib/format/date'
import { displayName } from '@/modules/admin/lib/format'
import Avatar from '@/shared/ui/Avatar'
import Button from '@/shared/ui/Button'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

const ROW_HEIGHT = 52

/**
 * Members grid (users with their organisation role). Presentation only: the
 * parent owns data, permissions and what the actions do. The name links to the
 * member's details (relative to the Members route); row actions render only
 * when their callback is given.
 */
function MembersTable({
  rows,
  status,
  onRetry,
  onChangeRole,
  onSetStatus,
  currentUserId,
}) {
  const columns = useMemo(() => {
    const base = [
      {
        id: 'name',
        header: 'Member',
        width: 210,
        accessor: (row) => displayName(row.user),
        cell: ({ data }) => (
          <span className="flex min-w-0 items-center gap-3">
            <Avatar name={displayName(data.user)} size="md" decorative />
            <Link
              to={encodeURIComponent(data.user.id)}
              tabIndex={-1}
              className="truncate font-medium text-fg hover:text-brand hover:underline"
            >
              {displayName(data.user)}
            </Link>
          </span>
        ),
      },
      {
        id: 'email',
        header: 'Email',
        width: 220,
        accessor: (row) => row.user.email,
      },
      {
        id: 'jobTitle',
        header: 'Job title',
        width: 150,
        accessor: (row) => row.user.jobTitle || '—',
      },
      {
        id: 'role',
        header: 'Role',
        width: 100,
        accessor: (row) => row.roleName || '—',
        cell: ({ data }) => <RoleBadge name={data.roleName} />,
      },
      {
        id: 'status',
        header: 'Status',
        width: 105,
        accessor: (row) => row.user.status,
        cell: ({ data }) => <StatusBadge status={data.user.status} />,
      },
      {
        id: 'added',
        header: 'Added on',
        width: 105,
        accessor: (row) => formatDate(row.user.createdAt),
      },
    ]
    if (!onChangeRole && !onSetStatus) return base
    return [
      ...base,
      {
        id: 'actions',
        header: 'Actions',
        width: 240,
        cell: ({ data }) => {
          const name = displayName(data.user)
          const isSelf = data.user.id === currentUserId
          const deactivated = data.user.status === 'deactivated'
          const canToggle = data.user.status === 'active' || deactivated
          return (
            <span className="flex items-center gap-2">
              {onChangeRole && data.membership && (
                <Button
                  size="sm"
                  variant="secondary"
                  tabIndex={-1}
                  aria-label={`Change role of ${name}`}
                  onClick={() => onChangeRole(data)}
                >
                  Change role
                </Button>
              )}
              {onSetStatus && !isSelf && canToggle && (
                <Button
                  size="sm"
                  variant="secondary"
                  tabIndex={-1}
                  aria-label={`${deactivated ? 'Reactivate' : 'Deactivate'} ${name}`}
                  onClick={() =>
                    onSetStatus({
                      member: data,
                      status: deactivated ? 'active' : 'deactivated',
                    })
                  }
                >
                  {deactivated ? 'Reactivate' : 'Deactivate'}
                </Button>
              )}
            </span>
          )
        },
      },
    ]
  }, [onChangeRole, onSetStatus, currentUserId])

  const gridRows = useMemo(
    () => rows.map((data) => ({ id: data.id, data })),
    [rows],
  )

  return (
    <DataGrid
      label="Members"
      columns={columns}
      rows={gridRows}
      status={status}
      onRetry={onRetry}
      errorMessage="The members could not be loaded."
      emptyMessage="No members match these filters."
      getRowLabel={(row) => displayName(row.data.user)}
      virtualization={{ rowHeight: ROW_HEIGHT }}
      maxHeight="60vh"
    />
  )
}

export default MembersTable
