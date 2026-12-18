import { useMemo, useState } from 'react'
import { Briefcase, Plus } from 'lucide-react'
import { PROJECT_LIST_STATUS } from '@/modules/admin/api/projectApi'
import {
  useProjects,
  useProjectSummary,
} from '@/modules/admin/api/projectQueries'
import { useWorkspaces } from '@/modules/admin/api/workspaceQueries'
import PageHeader from '@/modules/admin/components/PageHeader'
import ProjectActionDialogs from '@/modules/admin/components/projects/ProjectActionDialogs'
import ProjectsTable from '@/modules/admin/components/projects/ProjectsTable'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useDebouncedValue } from '@/modules/admin/lib/useDebouncedValue'
import { isAdmin, useCurrentUser } from '@/modules/auth'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Pagination from '@/shared/ui/Pagination'
import Select from '@/shared/ui/Select'
import StatCard from '@/shared/ui/StatCard'

const STATUS_OPTIONS = [
  { value: PROJECT_LIST_STATUS.ACTIVE_DEFAULT, label: 'All non-archived' },
  { value: PROJECT_LIST_STATUS.ACTIVE, label: 'Active' },
  { value: PROJECT_LIST_STATUS.DRAFT, label: 'Draft' },
  { value: PROJECT_LIST_STATUS.ON_HOLD, label: 'On hold' },
  { value: PROJECT_LIST_STATUS.COMPLETED, label: 'Completed' },
  { value: PROJECT_LIST_STATUS.ARCHIVED, label: 'Archived' },
  { value: PROJECT_LIST_STATUS.ALL, label: 'All statuses' },
]

/**
 * Admin > Projects: cursor-paged project list backed by GET /v1/projects,
 * with search, space and status filters, and create/edit/archive/restore actions.
 */
function ProjectsPage({ samples }) {
  const { me } = useCurrentUser()
  const { can } = useAdminPermissions()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(PROJECT_LIST_STATUS.ACTIVE_DEFAULT)
  const [spaceId, setSpaceId] = useState('')
  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const debouncedSearch = useDebouncedValue(search.trim())
  const pager = useCursorPagination({
    resetKey: `${debouncedSearch}|${status}|${spaceId}`,
    initialPageSize: 25,
  })

  const projectsQuery = useProjects({
    spaceId: spaceId || undefined,
    search: debouncedSearch || undefined,
    status: status || undefined,
    cursor: pager.cursor,
    pageSize: pager.pageSize,
    enabled: !samples,
  })
  const spacesQuery = useWorkspaces({ pageSize: 200, enabled: !samples })
  const summaryQuery = useProjectSummary({ enabled: !samples })

  const activeSpaces = useMemo(
    () =>
      (spacesQuery.spaces ?? []).filter((space) => space.status !== 'archived'),
    [spacesQuery.spaces],
  )
  const spacesById = useMemo(
    () => new Map((spacesQuery.spaces ?? []).map((s) => [s.id, s])),
    [spacesQuery.spaces],
  )

  if (samples) {
    return (
      <div className="space-y-4 p-6 font-ui">
        <PageHeader
          title="Projects"
          description="See every project and who is working on it."
        />
        {samples}
      </div>
    )
  }

  const orgAdmin = isAdmin(me)
  const canCreate =
    (orgAdmin || can(ADMIN_PERMISSIONS.SPACE_PROJECTS_CREATE)) &&
    activeSpaces.length > 0
  const canManageAny = orgAdmin || can(ADMIN_PERMISSIONS.PROJECT_UPDATE)
  const failure = projectsQuery.isError
    ? describeAdminError(projectsQuery.error)
    : null
  const { summary } = summaryQuery

  return (
    <div className="space-y-4 p-6 font-ui">
      <PageHeader
        title="Projects"
        description="See every project, its health, progress, and team."
        actions={
          canCreate ? (
            <Button
              className="gap-2"
              onClick={() => setTarget({ kind: 'create' })}
            >
              <Plus className="size-4" aria-hidden="true" /> Add project
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total projects"
          value={
            summaryQuery.isPending
              ? '—'
              : `${summary.total}${summary.hasMore ? '+' : ''}`
          }
          icon={Briefcase}
          tone="brand"
        />
        <StatCard
          label="Active"
          value={summaryQuery.isPending ? '—' : summary.active}
          tone="success"
        />
        <StatCard
          label="At risk / Off track"
          value={
            summaryQuery.isPending ? '—' : summary.atRisk + summary.offTrack
          }
          tone="warning"
        />
        <StatCard
          label="Archived"
          value={summaryQuery.isPending ? '—' : summary.archived}
          tone="neutral"
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1">
          <Input
            label="Search projects"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or code"
          />
        </div>
        <div className="w-48">
          <Select
            label="Space"
            value={spaceId}
            onChange={(e) => setSpaceId(e.target.value)}
          >
            <option value="">All spaces</option>
            {(spacesQuery.spaces ?? []).map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-48">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {notice && (
        <p role="status" className="text-sm text-fg-secondary">
          {notice}
        </p>
      )}

      <ProjectsTable
        projects={projectsQuery.projects}
        spacesById={spacesById}
        loading={projectsQuery.isPending}
        error={failure?.message}
        onRetry={() => projectsQuery.refetch()}
        onAction={setTarget}
        canManage={canManageAny}
        emptyTitle="No matching projects"
        emptyDescription={
          debouncedSearch || status || spaceId
            ? 'Try clearing or changing your search and filters.'
            : 'Create a project to get started.'
        }
      />

      {projectsQuery.data && (
        <Pagination
          {...paginationProps(
            pager,
            projectsQuery.data,
            projectsQuery.isFetching,
          )}
          itemLabel="projects"
        />
      )}

      <ProjectActionDialogs
        target={target}
        onClose={() => setTarget(null)}
        onNotice={setNotice}
        spaces={activeSpaces}
        defaultSpaceId={spaceId || undefined}
      />
    </div>
  )
}

export default ProjectsPage
