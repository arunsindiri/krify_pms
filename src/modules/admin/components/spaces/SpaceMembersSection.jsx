import { useMemo, useState } from 'react'
import {
  useAddSpaceMember,
  useChangeSpaceMemberRole,
  useRemoveSpaceMember,
  useSpaceMembers,
  useSpaceRoles,
  useUsersByIds,
} from '@/modules/admin/api/workspaceQueries'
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
 * The members of one space with their space roles; add, change role and remove
 * for a user who may manage members, on a space that is not archived (an
 * archived space is read-only for the backend too).
 *
 * @param {object} props
 * @param {string} props.spaceId
 * @param {boolean} props.canManage space.members.manage
 * @param {boolean} props.readOnly The space is archived.
 * @param {boolean} props.canReadUsers org.users.read: names need the directory.
 */
function SpaceMembersSection({ spaceId, canManage, readOnly, canReadUsers }) {
  const pager = useCursorPagination({ resetKey: spaceId, initialPageSize: 25 })
  const membersQuery = useSpaceMembers(spaceId, {
    cursor: pager.cursor,
    pageSize: pager.pageSize,
  })
  const { roles } = useSpaceRoles()
  const userIds = useMemo(
    () => membersQuery.members.map((m) => m.userId),
    [membersQuery.members],
  )
  const users = useUsersByIds(userIds, { enabled: canReadUsers })
  const add = useAddSpaceMember()
  const change = useChangeSpaceMemberRole()
  const remove = useRemoveSpaceMember()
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
        membership,
        user: users.byId.get(membership.userId) ?? {
          id: membership.userId,
          email: membership.userId,
        },
        roleName: rolesById.get(membership.roleId)?.name ?? '',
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
        header: 'Space role',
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
                aria-label={`Change space role of ${name}`}
                onClick={() => setRoleTarget(data)}
              >
                Change role
              </Button>
              <Button
                size="sm"
                variant="secondary"
                tabIndex={-1}
                aria-label={`Remove ${name}`}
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

  const gridRows = useMemo(
    () => rows.map((data) => ({ id: data.id, data })),
    [rows],
  )
  const failure = membersQuery.isError
    ? describeAdminError(membersQuery.error)
    : null

  return (
    <SectionCard
      title="Members"
      description={
        readOnly
          ? 'This space is archived, so its members cannot be changed.'
          : 'People with access to this space and their roles.'
      }
      action={
        editable && (
          <Button size="sm" onClick={() => setAdding(true)}>
            Add member
          </Button>
        )
      }
    >
      {notice && (
        <p role="status" className="mb-3 text-sm text-fg-secondary">
          {notice}
        </p>
      )}
      {failure?.kind === 'forbidden' ? (
        <ForbiddenPanel what="see this space's members" />
      ) : (
        <DataGrid
          label="Space members"
          columns={columns}
          rows={gridRows}
          status={
            membersQuery.isError
              ? 'error'
              : membersQuery.isPending
                ? 'loading'
                : 'ready'
          }
          onRetry={() => membersQuery.refetch()}
          errorMessage="The members could not be loaded."
          emptyMessage="This space has no members."
          getRowLabel={(row) => displayName(row.data.user)}
          virtualization={{ rowHeight: 52 }}
          maxHeight="50vh"
        />
      )}
      {!membersQuery.isError && !membersQuery.isPending && (
        <div className="mt-3">
          <Pagination
            pageSizeOptions={[10, 25, 50, 100]}
            {...paginationProps(pager, {
              count: membersQuery.members.length,
              nextCursor: membersQuery.nextCursor,
              isLoading: membersQuery.isPlaceholderData,
              itemLabel: 'members',
            })}
          />
        </div>
      )}

      <AddSpaceMemberDialog
        open={adding}
        onClose={() => setAdding(false)}
        roles={roles}
        memberIds={new Set(userIds)}
        onAdd={async ({ userId, roleId }) => {
          await add.mutateAsync({ spaceId, userId, roleId })
          setNotice('Member added.')
        }}
      />
      <ChangeRoleDialog
        key={`role-${roleTarget?.id ?? 'closed'}`}
        scopeLabel="Space"
        member={roleTarget}
        roles={roles}
        isSaving={change.isPending}
        onClose={() => setRoleTarget(null)}
        onSubmit={async (values) => {
          await change.mutateAsync(values)
          setNotice('Role updated.')
        }}
      />
      <ConfirmDialog
        confirm={
          removeTarget && {
            title: 'Remove member?',
            description: `${displayName(removeTarget.user)} will lose access to this space.`,
            confirmLabel: 'Remove',
            danger: true,
            onConfirm: async () => {
              await remove.mutateAsync({ memberId: removeTarget.id })
              setNotice('Member removed.')
            },
          }
        }
        onClose={() => setRemoveTarget(null)}
        describeError={(error) => describeAdminError(error).message}
      />
    </SectionCard>
  )
}

export default SpaceMembersSection
