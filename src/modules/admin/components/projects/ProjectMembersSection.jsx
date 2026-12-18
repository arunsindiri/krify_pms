import { useMemo, useState } from 'react'
import {
  useAddProjectMember,
  useChangeProjectMemberRole,
  useProjectMembers,
  useProjectRoles,
  useRemoveProjectMember,
} from '@/modules/admin/api/projectMemberQueries'
import { useUsersByIds } from '@/modules/admin/api/workspaceQueries'
import ChangeRoleDialog from '@/modules/admin/components/ChangeRoleDialog'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import RoleBadge from '@/modules/admin/components/RoleBadge'
import AddSpaceMemberDialog from '@/modules/admin/components/spaces/AddSpaceMemberDialog'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Avatar from '@/shared/ui/Avatar'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import Pagination from '@/shared/ui/Pagination'
import SectionCard from '@/shared/ui/SectionCard'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

/**
 * The members of one project with their project-scoped roles; add, change role
 * and remove when the user has `project.members.manage` and the project is not archived.
 */
function ProjectMembersSection({
  projectId,
  canManage,
  readOnly,
  canReadUsers,
}) {
  const pager = useCursorPagination({
    resetKey: projectId,
    initialPageSize: 25,
  })
  const membersQuery = useProjectMembers(projectId, {
    cursor: pager.cursor,
    pageSize: pager.pageSize,
  })
  const { roles } = useProjectRoles()
  const userIds = useMemo(
    () => membersQuery.members.map((m) => m.userId),
    [membersQuery.members],
  )
  const users = useUsersByIds(userIds, { enabled: canReadUsers })
  const add = useAddProjectMember()
  const change = useChangeProjectMemberRole()
  const remove = useRemoveProjectMember()
  const [adding, setAdding] = useState(false)
  const [roleTarget, setRoleTarget] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const rolesById = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles])
  const editable = canManage && !readOnly
  const rows = useMemo(
    () =>
      membersQuery.members.map((membership) => ({
        id: membership.id,
        data: {
          membership,
          user: users.byId.get(membership.userId) ?? {
            id: membership.userId,
            email: membership.userId,
          },
          roleName: rolesById.get(membership.roleId)?.name ?? '',
        },
      })),
    [membersQuery.members, users.byId, rolesById],
  )

  const columns = useMemo(() => {
    const base = [
      {
        id: 'name',
        header: 'Member',
        width: 300,
        accessor: (row) => displayName(row.user),
        cell: ({ data }) => (
          <span className="flex min-w-0 items-center gap-3">
            <Avatar name={displayName(data.user)} size="md" decorative />
            <span className="truncate font-medium text-fg">
              {displayName(data.user)}
            </span>
          </span>
        ),
      },
      {
        id: 'email',
        header: 'Email',
        width: 320,
        accessor: (row) => row.user.email,
      },
      {
        id: 'role',
        header: 'Project role',
        width: 200,
        accessor: (row) => row.roleName || '—',
        cell: ({ data }) => <RoleBadge name={data.roleName} />,
      },
    ]
    if (!editable) return base
    return [
      ...base,
      {
        id: 'actions',
        header: 'Actions',
        width: 280,
        cell: ({ data }) => {
          const name = displayName(data.user)
          return (
            <span className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                tabIndex={-1}
                aria-label={`Change project role of ${name}`}
                onClick={() => setRoleTarget(data)}
              >
                Change role
              </Button>
              <Button
                size="sm"
                variant="danger"
                tabIndex={-1}
                aria-label={`Remove ${name} from project`}
                onClick={() => setRemoveTarget(data)}
              >
                Remove
              </Button>
            </span>
          )
        },
      },
    ]
  }, [editable])

  const memberIds = useMemo(
    () => new Set(membersQuery.members.map((m) => m.userId)),
    [membersQuery.members],
  )
  const failure = membersQuery.isError
    ? describeAdminError(membersQuery.error)
    : null

  return (
    <SectionCard
      title="Members"
      action={
        editable && canReadUsers ? (
          <Button size="sm" onClick={() => setAdding(true)}>
            Add member
          </Button>
        ) : null
      }
    >
      {readOnly && canManage && (
        <p className="mb-3 text-xs text-fg-muted">
          Archived projects are read-only; restore the project to change
          members.
        </p>
      )}
      {notice && (
        <p role="status" className="mb-3 text-sm text-fg-secondary">
          {notice}
        </p>
      )}
      {failure?.kind === 'forbidden' ? (
        <ForbiddenPanel what="see this project's members" />
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <DataGrid
              label="Project members"
              rows={rows}
              columns={columns}
              status={
                failure ? 'error' : membersQuery.isPending ? 'loading' : 'ready'
              }
              onRetry={() => membersQuery.refetch()}
              errorMessage={failure?.message}
              emptyMessage="No project members yet. Add people to give them a project role."
              getRowLabel={(row) => displayName(row.data.user)}
            />
          </div>
          {membersQuery.data && (
            <Pagination
              {...paginationProps(
                pager,
                membersQuery.data,
                membersQuery.isFetching,
              )}
              itemLabel="members"
            />
          )}
        </div>
      )}

      <AddSpaceMemberDialog
        open={adding}
        onClose={() => setAdding(false)}
        roles={roles}
        memberIds={memberIds}
        description="Give an active user access to this project."
        roleLabel="Project role"
        onAdd={async ({ userId, roleId }) => {
          await add.mutateAsync({ projectId, userId, roleId })
          setNotice('Member added to project.')
        }}
      />

      <ChangeRoleDialog
        member={roleTarget}
        roles={roles}
        scopeLabel="Project"
        isSaving={change.isPending}
        onClose={() => setRoleTarget(null)}
        onSubmit={async ({ memberId, roleId, version }) => {
          await change.mutateAsync({ memberId, roleId, version })
          setNotice(`Updated project role for ${displayName(roleTarget.user)}.`)
        }}
      />

      <ConfirmDialog
        confirm={
          removeTarget
            ? {
                title: 'Remove project member?',
                description: `${displayName(removeTarget.user)} will lose their direct project membership.`,
                confirmLabel: 'Remove',
                danger: true,
                onConfirm: async () => {
                  const target = removeTarget
                  await remove.mutateAsync({ memberId: target.membership.id })
                  setNotice(`Removed ${displayName(target.user)} from project.`)
                },
              }
            : null
        }
        onClose={() => setRemoveTarget(null)}
        describeError={(err) => describeAdminError(err).message}
      />
    </SectionCard>
  )
}

export default ProjectMembersSection
