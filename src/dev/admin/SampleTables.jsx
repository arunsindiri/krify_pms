import { useMemo } from 'react'
import Avatar from '@/shared/ui/Avatar'
import Badge from '@/shared/ui/Badge'
import DataGrid from '@/shared/ui/data-grid/DataGrid'
import ProgressCell from '@/dev/admin/ProgressCell'
import { HEALTH_VARIANTS } from '@/dev/admin/health'

// Tables for sample data (development preview only; production has no data
// for them). They are plain DataGrid configurations: no new grid component.
const NO_VIRTUALIZATION = false
const person = (name) => (
  <span className="flex items-center gap-2">
    <Avatar name={name} size="sm" decorative />
    <span className="truncate">{name}</span>
  </span>
)
const health = (value) => (
  <Badge variant={HEALTH_VARIANTS[value]}>{value}</Badge>
)

function useRows(items) {
  return useMemo(() => items.map((data) => ({ id: data.id, data })), [items])
}

export function ProjectsSampleTable({ projects, label = 'Projects overview' }) {
  const rows = useRows(projects)
  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Project name',
        width: 220,
        accessor: (r) => r.name,
        cell: ({ data }) => <span className="font-medium">{data.name}</span>,
      },
      { id: 'space', header: 'Space', width: 220, accessor: (r) => r.space },
      {
        id: 'owner',
        header: 'Owner',
        width: 160,
        accessor: (r) => r.owner,
        cell: ({ data }) => person(data.owner),
      },
      {
        id: 'progress',
        header: 'Progress',
        width: 200,
        accessor: (r) => r.progress,
        cell: ({ data }) => <ProgressCell value={data.progress} />,
      },
      {
        id: 'health',
        header: 'Health',
        width: 140,
        accessor: (r) => r.health,
        cell: ({ data }) => health(data.health),
      },
      {
        id: 'status',
        header: 'Status',
        width: 140,
        accessor: (r) => r.status,
        cell: ({ data }) => <Badge variant="brand">{data.status}</Badge>,
      },
    ],
    [],
  )
  return (
    <DataGrid
      label={label}
      columns={columns}
      rows={rows}
      virtualization={NO_VIRTUALIZATION}
      maxHeight="none"
    />
  )
}

export function MemberSpacesSampleTable({ items }) {
  const rows = useRows(items)
  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Space name',
        width: 380,
        accessor: (r) => r.name,
        cell: ({ data }) => (
          <span>
            <span className="block font-medium">{data.name}</span>
            <span className="block text-xs text-fg-muted">
              {data.description}
            </span>
          </span>
        ),
      },
      { id: 'code', header: 'Space code', width: 140, accessor: (r) => r.code },
      {
        id: 'access',
        header: 'Access level',
        width: 190,
        accessor: (r) => r.access,
        cell: ({ data }) => <Badge variant="brand">{data.access}</Badge>,
      },
      {
        id: 'role',
        header: 'Space role',
        width: 190,
        accessor: (r) => r.role,
        cell: ({ data }) => <Badge>{data.role}</Badge>,
      },
      {
        id: 'assigned',
        header: 'Assigned on',
        width: 200,
        accessor: (r) => r.assigned,
      },
    ],
    [],
  )
  return (
    <DataGrid
      label="Assigned spaces"
      columns={columns}
      rows={rows}
      virtualization={{ rowHeight: 56 }}
      maxHeight="none"
    />
  )
}

export function MemberProjectsSampleTable({ items }) {
  const rows = useRows(items)
  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Project name',
        width: 300,
        accessor: (r) => r.name,
        cell: ({ data }) => (
          <span>
            <span className="block font-medium">{data.name}</span>
            <span className="block text-xs text-fg-muted">
              {data.description}
            </span>
          </span>
        ),
      },
      { id: 'space', header: 'Space', width: 200, accessor: (r) => r.space },
      {
        id: 'role',
        header: 'Role',
        width: 170,
        accessor: (r) => r.role,
        cell: ({ data }) => <Badge>{data.role}</Badge>,
      },
      {
        id: 'status',
        header: 'Status',
        width: 140,
        accessor: (r) => r.status,
        cell: ({ data }) => (
          <Badge variant={HEALTH_VARIANTS[data.status] ?? 'success'}>
            {data.status}
          </Badge>
        ),
      },
      {
        id: 'start',
        header: 'Start date',
        width: 150,
        accessor: (r) => r.start,
      },
      { id: 'end', header: 'End date', width: 140, accessor: (r) => r.end },
    ],
    [],
  )
  return (
    <DataGrid
      label="Assigned projects"
      columns={columns}
      rows={rows}
      virtualization={{ rowHeight: 56 }}
      maxHeight="none"
    />
  )
}
