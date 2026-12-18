import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ExternalLink, Pencil } from 'lucide-react'
import { useProjectMembers } from '@/modules/admin/api/projectMemberQueries'
import { useProject } from '@/modules/admin/api/projectQueries'
import {
  useUsersByIds,
  useWorkspace,
} from '@/modules/admin/api/workspaceQueries'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import InfoList from '@/modules/admin/components/InfoList'
import ProjectActionDialogs from '@/modules/admin/components/projects/ProjectActionDialogs'
import ProjectMembersSection from '@/modules/admin/components/projects/ProjectMembersSection'
import {
  ProjectHealthBadge,
  ProjectStatusBadge,
} from '@/modules/admin/components/projects/ProjectStatusBadge'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { formatDate } from '@/shared/lib/format/date'
import Badge from '@/shared/ui/Badge'
import Button from '@/shared/ui/Button'
import ErrorState from '@/shared/ui/ErrorState'
import SectionCard from '@/shared/ui/SectionCard'
import BrandLoader from '@/shared/ui/BrandLoader'

function Frame({ current, space, children }) {
  return (
    <div className="space-y-4 p-6 font-ui">
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <Link
          to=".."
          relative="path"
          className="hover:text-brand hover:underline"
        >
          Projects
        </Link>
        {space && (
          <>
            <span aria-hidden="true"> › </span>
            <Link
              to={`../../spaces/${space.id}`}
              relative="path"
              className="hover:text-brand hover:underline"
            >
              {space.name}
            </Link>
          </>
        )}
        <span aria-hidden="true"> › </span>
        <span className="text-fg-secondary" aria-current="page">
          {current}
        </span>
      </nav>
      {children}
    </div>
  )
}

/**
 * Admin > Projects > Project details (route /admin/projects/:projectId).
 * Shows project metadata, backend-provided statuses/priorities/item types,
 * edit/archive/restore/delete actions, and project members.
 */
function ProjectDetailsPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const query = useProject(projectId)
  const project = query.data
  const spaceQuery = useWorkspace(project?.spaceId, {
    enabled: Boolean(project?.spaceId),
  })
  const membersQuery = useProjectMembers(project?.id, {
    pageSize: 200,
    enabled: Boolean(project?.id),
  })
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)
  const memberUserIds = useMemo(() => {
    const ids = new Set()
    if (project?.ownerId) ids.add(project.ownerId)
    for (const m of membersQuery.members) ids.add(m.userId)
    return Array.from(ids)
  }, [project, membersQuery.members])
  const users = useUsersByIds(memberUserIds, { enabled: canReadUsers })

  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const ownerOptions = useMemo(
    () =>
      memberUserIds.map((uid) => {
        const u = users.byId.get(uid)
        return {
          id: uid,
          label: u ? `${displayName(u)} (${u.email})` : uid,
        }
      }),
    [memberUserIds, users.byId],
  )

  if (query.isPending) {
    return (
      <div className="flex min-h-48 items-center justify-center p-6">
        <BrandLoader size="md" label="Loading project" />
      </div>
    )
  }

  if (query.isError) {
    const failure = describeAdminError(query.error)
    const notFound = query.error?.response?.status === 404
    return (
      <Frame current="Project details">
        {failure.kind === 'forbidden' ? (
          <ForbiddenPanel what="see this project" />
        ) : (
          <ErrorState
            title={
              notFound ? 'Project not found' : 'Could not load this project'
            }
            message={
              notFound
                ? 'This project does not exist or is not visible to you.'
                : failure.message
            }
            onRetry={notFound ? undefined : () => query.refetch()}
            headingLevel={1}
          />
        )}
      </Frame>
    )
  }

  const archived = project.status === 'archived'
  const perms = new Set(project.permissions ?? [])
  const canUpdate =
    perms.has(ADMIN_PERMISSIONS.PROJECT_UPDATE) ||
    can(ADMIN_PERMISSIONS.PROJECT_UPDATE)
  const canDelete =
    perms.has(ADMIN_PERMISSIONS.PROJECT_DELETE) ||
    can(ADMIN_PERMISSIONS.PROJECT_DELETE)
  const canManageMembers =
    perms.has(ADMIN_PERMISSIONS.PROJECT_MEMBERS_MANAGE) ||
    can(ADMIN_PERMISSIONS.PROJECT_MEMBERS_MANAGE)

  const owner = users.byId.get(project.ownerId)

  return (
    <Frame current={project.name} space={spaceQuery.data}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="neutral">{project.code}</Badge>
          <h1 className="text-2xl font-bold text-fg">{project.name}</h1>
          <ProjectStatusBadge status={project.status} />
          <ProjectHealthBadge health={project.health} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-control bg-surface px-3 text-sm font-medium text-fg hover:bg-page"
          >
            <ExternalLink className="size-4" aria-hidden="true" /> Open
            workspace
          </Link>
          {canUpdate && !archived && (
            <Button
              variant="secondary"
              className="gap-2"
              onClick={() => setTarget({ kind: 'edit', project })}
            >
              <Pencil className="size-4" aria-hidden="true" /> Edit project
            </Button>
          )}
          {canUpdate && (
            <Button
              variant="secondary"
              onClick={() =>
                setTarget({ kind: archived ? 'restore' : 'archive', project })
              }
            >
              {archived ? 'Restore project' : 'Archive project'}
            </Button>
          )}
          {canDelete && (
            <Button
              variant="danger"
              onClick={() => setTarget({ kind: 'delete', project })}
            >
              Delete
            </Button>
          )}
        </div>
      </div>

      {archived && (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-fg-secondary"
        >
          This project is archived and read-only. Restore it to make changes or
          manage members.
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-fg-secondary">
          {notice}
        </p>
      )}

      <SectionCard title="Details">
        <InfoList
          items={[
            { label: 'Code', value: project.code },
            {
              label: 'Space',
              value: spaceQuery.data ? (
                <Link
                  to={`/admin/spaces/${spaceQuery.data.id}`}
                  className="text-brand hover:underline"
                >
                  {spaceQuery.data.name}
                </Link>
              ) : (
                project.spaceId
              ),
            },
            { label: 'Description', value: project.description || '—' },
            {
              label: 'Owner',
              value: owner
                ? `${displayName(owner)} (${owner.email})`
                : project.ownerId,
            },
            {
              label: 'Category',
              value: project.category
                ? project.category.replace(/_/g, ' ')
                : '—',
            },
            { label: 'Priority', value: project.priority || '—' },
            {
              label: 'Schedule',
              value:
                project.startDate || project.dueDate
                  ? `${project.startDate ? formatDate(project.startDate) : '—'} → ${project.dueDate ? formatDate(project.dueDate) : '—'}`
                  : '—',
            },
            {
              label: 'Progress',
              value: `${project.progress ?? 0}% (${project.completedItemCount ?? 0} / ${project.itemCount ?? 0} items)`,
            },
            { label: 'Members', value: String(project.memberCount ?? 0) },
            { label: 'Created', value: formatDate(project.createdAt) },
          ]}
        />
      </SectionCard>

      <SectionCard title="Workflow configuration">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Statuses
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(project.statuses ?? []).map((s) => (
                <Badge key={s.id} variant="neutral">
                  {s.name}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Priorities
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(project.priorities ?? []).map((p) => (
                <Badge key={p.id} variant="neutral">
                  {p.name}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Item types
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(project.itemTypes ?? []).map((t) => (
                <Badge key={t.id} variant="neutral">
                  {t.name}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>

      <ProjectMembersSection
        projectId={project.id}
        canManage={canManageMembers}
        readOnly={archived}
        canReadUsers={canReadUsers}
      />

      <ProjectActionDialogs
        target={target}
        onClose={() => setTarget(null)}
        onNotice={setNotice}
        onDeleted={() => navigate('..', { relative: 'path' })}
        ownerOptions={ownerOptions}
      />
    </Frame>
  )
}

export default ProjectDetailsPage
