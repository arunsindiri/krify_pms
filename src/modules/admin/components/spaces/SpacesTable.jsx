import { useMemo } from 'react'
import { Link } from 'react-router'
import SpaceStatusBadge from '@/modules/admin/components/spaces/SpaceStatusBadge'
import { displayName } from '@/modules/admin/lib/format'
import { formatDate } from '@/shared/lib/format/date'
import Button from '@/shared/ui/Button'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

const ROW_HEIGHT = 52

/**
 * The spaces grid. Presentation only: the parent owns data and permissions. The
 * name links to the space's details (relative to the Spaces route); each row
 * action renders only when its callback is given, and an archived space offers
 * Restore instead of Edit and Archive (it is read-only).
 *
 * @param {object} props
 * @param {object[]} props.spaces
 * @param {Map<string, object>} [props.owners] Users by id, for the Owner column.
 * @param {'ready'|'loading'|'error'} props.status
 * @param {() => void} [props.onRetry]
 * @param {(space: object) => void} [props.onEdit]
 * @param {(space: object) => void} [props.onArchive]
 * @param {(space: object) => void} [props.onRestore]
 * @param {(space: object) => void} [props.onDelete]
 */
function SpacesTable({
  spaces,
  owners,
  status,
  onRetry,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}) {
  const columns = useMemo(() => {
    const base = [
      {
        id: 'name',
        header: 'Space',
        width: 260,
        accessor: (space) => space.name,
        cell: ({ data: space }) => (
          <span className="block min-w-0">
            <Link
              to={encodeURIComponent(space.id)}
              tabIndex={-1}
              className="block truncate font-medium text-fg hover:text-brand hover:underline"
            >
              {space.name}
            </Link>
            {space.description && (
              <span className="block truncate text-xs text-fg-muted">
                {space.description}
              </span>
            )}
          </span>
        ),
      },
      {
        id: 'owner',
        header: 'Owner',
        width: 170,
        accessor: (space) =>
          owners?.get(space.ownerId)
            ? displayName(owners.get(space.ownerId))
            : '—',
      },
      {
        id: 'members',
        header: 'Members',
        width: 100,
        accessor: (s) => s.memberCount,
      },
      {
        id: 'projects',
        header: 'Projects',
        width: 100,
        accessor: (s) => s.projectCount,
      },
      {
        id: 'status',
        header: 'Status',
        width: 120,
        accessor: (space) => space.status,
        cell: ({ data: space }) => <SpaceStatusBadge status={space.status} />,
      },
      {
        id: 'updated',
        header: 'Updated',
        width: 120,
        accessor: (space) => formatDate(space.updatedAt),
      },
    ]
    if (!onEdit && !onArchive && !onRestore && !onDelete) return base
    return [
      ...base,
      {
        id: 'actions',
        header: 'Actions',
        width: 300,
        cell: ({ data: space }) => {
          const archived = space.status === 'archived'
          const button = (label, callback, variant = 'secondary') => (
            <Button
              key={label}
              size="sm"
              variant={variant}
              tabIndex={-1}
              aria-label={`${label} ${space.name}`}
              onClick={() => callback(space)}
            >
              {label}
            </Button>
          )
          return (
            <span className="flex items-center gap-2">
              {!archived && onEdit && button('Edit', onEdit)}
              {!archived && onArchive && button('Archive', onArchive)}
              {archived && onRestore && button('Restore', onRestore)}
              {onDelete && button('Delete', onDelete)}
            </span>
          )
        },
      },
    ]
  }, [owners, onEdit, onArchive, onRestore, onDelete])

  const rows = useMemo(
    () => spaces.map((data) => ({ id: data.id, data })),
    [spaces],
  )
  return (
    <DataGrid
      label="Spaces"
      columns={columns}
      rows={rows}
      status={status}
      onRetry={onRetry}
      errorMessage="The spaces could not be loaded."
      emptyMessage="No spaces match these filters."
      getRowLabel={(row) => row.data.name}
      virtualization={{ rowHeight: ROW_HEIGHT }}
      maxHeight="60vh"
    />
  )
}

export default SpacesTable
