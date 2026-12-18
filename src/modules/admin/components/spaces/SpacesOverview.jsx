import { useMemo } from 'react'
import { Link } from 'react-router'
import SpaceStatusBadge from '@/modules/admin/components/spaces/SpaceStatusBadge'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

const SHOWN = 5

/** The first few spaces (name, members, projects, status), for the Dashboard. */
function SpacesOverview({ workspaces }) {
  const rows = useMemo(
    () =>
      workspaces
        .filter((w) => w.status === 'active')
        .slice(0, SHOWN)
        .map((data) => ({ id: data.id, data })),
    [workspaces],
  )
  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Space',
        width: 260,
        accessor: (s) => s.name,
        cell: ({ data }) => (
          <Link
            to={`spaces/${encodeURIComponent(data.id)}`}
            tabIndex={-1}
            className="truncate font-medium text-fg hover:text-brand hover:underline"
          >
            {data.name}
          </Link>
        ),
      },
      {
        id: 'members',
        header: 'Members',
        width: 110,
        accessor: (s) => s.memberCount,
      },
      {
        id: 'projects',
        header: 'Projects',
        width: 110,
        accessor: (s) => s.projectCount,
      },
      {
        id: 'status',
        header: 'Status',
        width: 120,
        accessor: (s) => s.status,
        cell: ({ data }) => <SpaceStatusBadge status={data.status} />,
      },
    ],
    [],
  )
  return (
    <DataGrid
      label="Spaces overview"
      columns={columns}
      rows={rows}
      emptyMessage="No active spaces yet."
      getRowLabel={(row) => row.data.name}
      virtualization={false}
      maxHeight="none"
    />
  )
}

export default SpacesOverview
