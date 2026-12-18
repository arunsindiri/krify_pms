import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Pencil } from 'lucide-react'
import {
  useUsersByIds,
  useWorkspace,
} from '@/modules/admin/api/workspaceQueries'
import { useProjects } from '@/modules/admin/api/projectQueries'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import InfoList from '@/modules/admin/components/InfoList'
import ProjectActionDialogs from '@/modules/admin/components/projects/ProjectActionDialogs'
import ProjectsTable from '@/modules/admin/components/projects/ProjectsTable'
import SpaceActionDialogs from '@/modules/admin/components/spaces/SpaceActionDialogs'
import SpaceMembersSection from '@/modules/admin/components/spaces/SpaceMembersSection'
import SpaceStatusBadge from '@/modules/admin/components/spaces/SpaceStatusBadge'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { isAdmin, useCurrentUser } from '@/modules/auth'
import { formatDate } from '@/shared/lib/format/date'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Button from '@/shared/ui/Button'
import ErrorState from '@/shared/ui/ErrorState'
import Pagination from '@/shared/ui/Pagination'
import SectionCard from '@/shared/ui/SectionCard'
import BrandLoader from '@/shared/ui/BrandLoader'

function Frame({ current, children }) {
  return (
    <div className="space-y-4 p-6 font-ui">
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <Link
          to=".."
          relative="path"
          className="hover:text-brand hover:underline"
        >
          Spaces
        </Link>
        <span aria-hidden="true"> › </span>
        <span className="text-fg-secondary" aria-current="page">
          {current}
        </span>
      </nav>
      {children}
    </div>
  )
}

function SpaceProjectsSection({ space, archived, onNotice }) {
  const { me } = useCurrentUser()
  const { can } = useAdminPermissions()
  const pager = useCursorPagination({ resetKey: space.id, initialPageSize: 25 })
  const projectsQuery = useProjects({
    spaceId: space.id,
    cursor: pager.cursor,
    pageSize: pager.pageSize,
  })
  const [projectTarget, setProjectTarget] = useState(null)

  const orgAdmin = isAdmin(me)
  const canCreate =
    !archived && (orgAdmin || can(ADMIN_PERMISSIONS.SPACE_PROJECTS_CREATE))
  const canManage = orgAdmin || can(ADMIN_PERMISSIONS.PROJECT_UPDATE)
  const failure = projectsQuery.isError
    ? describeAdminError(projectsQuery.error)
    : null

  return (
    <SectionCard
      title="Projects"
      action={
        canCreate ? (
          <Button
            size="sm"
            onClick={() =>
              setProjectTarget({ kind: 'create', spaceId: space.id })
            }
          >
            Add project
          </Button>
        ) : null
      }
    >
      <div className="space-y-3">
        <ProjectsTable
          projects={projectsQuery.projects}
          showSpace={false}
          loading={projectsQuery.isPending}
          error={failure?.message}
          onRetry={() => projectsQuery.refetch()}
          onAction={setProjectTarget}
          canManage={canManage}
          emptyTitle="No projects in this space yet"
          emptyDescription="Create a project to start tracking work in this space."
        />
        {projectsQuery.data && (pager.canPrevious || projectsQuery.hasMore) && (
          <Pagination
            {...paginationProps(
              pager,
              projectsQuery.data,
              projectsQuery.isFetching,
            )}
            itemLabel="projects"
          />
        )}
      </div>
      <ProjectActionDialogs
        target={projectTarget}
        onClose={() => setProjectTarget(null)}
        onNotice={onNotice}
        spaces={[space]}
        defaultSpaceId={space.id}
      />
    </SectionCard>
  )
}

/**
 * Admin > Spaces > Space details (route spaces/:spaceId): the space (name,
 * description, owner, counts, status), edit, archive or restore and delete for
 * those who may, its members, and its projects.
 */
function SpaceDetailsPage() {
  const { spaceId } = useParams()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const query = useWorkspace(spaceId)
  const space = query.data
  const owner = useUsersByIds(space ? [space.ownerId] : [], {
    enabled: can(ADMIN_PERMISSIONS.USERS_READ),
  })
  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')

  if (query.isPending) {
    return (
      <div className="flex min-h-48 items-center justify-center p-6">
        <BrandLoader size="md" label="Loading space" />
      </div>
    )
  }
  if (query.isError) {
    const failure = describeAdminError(query.error)
    const notFound = query.error?.response?.status === 404
    return (
      <Frame current="Space details">
        {failure.kind === 'forbidden' ? (
          <ForbiddenPanel what="see this space" />
        ) : (
          <ErrorState
            title={notFound ? 'Space not found' : 'Could not load this space'}
            message={
              notFound
                ? 'This space does not exist or is not visible to you.'
                : failure.message
            }
            onRetry={notFound ? undefined : () => query.refetch()}
            headingLevel={1}
          />
        )}
      </Frame>
    )
  }

  const archived = space.status === 'archived'
  const canUpdate = can(ADMIN_PERMISSIONS.SPACE_UPDATE)
  const canDelete = can(ADMIN_PERMISSIONS.SPACE_DELETE)

  return (
    <Frame current={space.name}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-fg">{space.name}</h1>
          <SpaceStatusBadge status={space.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canUpdate && !archived && (
            <Button
              variant="secondary"
              className="gap-2"
              onClick={() => setTarget({ kind: 'edit', space })}
            >
              <Pencil className="size-4" aria-hidden="true" /> Edit space
            </Button>
          )}
          {canUpdate && (
            <Button
              variant="secondary"
              onClick={() =>
                setTarget({ kind: archived ? 'restore' : 'archive', space })
              }
            >
              {archived ? 'Restore' : 'Archive'}
            </Button>
          )}
          {canDelete && (
            <Button
              variant="danger"
              onClick={() => setTarget({ kind: 'delete', space })}
            >
              Delete
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <p role="status" className="text-sm text-fg-secondary">
          {notice}
        </p>
      )}
      {archived && (
        <p className="rounded-lg border border-warning/25 bg-warning-subtle px-3 py-2 text-sm text-warning">
          This space is archived and read-only. Restore it to make changes.
        </p>
      )}

      <SectionCard title="Details">
        <InfoList
          items={[
            { label: 'Description', value: space.description },
            {
              label: 'Owner',
              value: owner.byId.get(space.ownerId)
                ? displayName(owner.byId.get(space.ownerId))
                : '',
            },
            { label: 'Members', value: String(space.memberCount) },
            { label: 'Projects', value: String(space.projectCount) },
            { label: 'Created', value: formatDate(space.createdAt) },
            { label: 'Last updated', value: formatDate(space.updatedAt) },
          ]}
        />
      </SectionCard>

      <SpaceMembersSection
        spaceId={space.id}
        canManage={can(ADMIN_PERMISSIONS.SPACE_MEMBERS_MANAGE)}
        readOnly={archived}
        canReadUsers={can(ADMIN_PERMISSIONS.USERS_READ)}
      />

      <SpaceProjectsSection
        space={space}
        archived={archived}
        onNotice={setNotice}
      />

      <SpaceActionDialogs
        target={target}
        onClose={() => setTarget(null)}
        onDone={(message, kind) => {
          if (kind === 'delete') navigate('..', { relative: 'path' })
          else setNotice(message)
        }}
      />
    </Frame>
  )
}

export default SpaceDetailsPage
