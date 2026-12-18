import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { UserCheck, UserPlus, UserX, Users } from 'lucide-react'
import {
  useChangeOrganisationRole,
  useInviteUser,
  useMemberCounts,
  useOrganisationMemberships,
  useOrganisationRoles,
  useSetUserStatus,
  useUsers,
} from '@/modules/admin/api/adminQueries'
import ChangeRoleDialog from '@/modules/admin/components/ChangeRoleDialog'
import ConfirmStatusDialog from '@/modules/admin/components/ConfirmStatusDialog'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import InviteMemberDialog from '@/modules/admin/components/InviteMemberDialog'
import MembersTable from '@/modules/admin/components/MembersTable'
import PageHeader from '@/modules/admin/components/PageHeader'
import StatCard from '@/shared/ui/StatCard'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { toMemberRow, STATUS_LABELS } from '@/modules/admin/lib/members'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useDebouncedValue } from '@/modules/admin/lib/useDebouncedValue'
import { useCurrentUser } from '@/modules/auth'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Pagination from '@/shared/ui/Pagination'
import Select from '@/shared/ui/Select'

/**
 * Admin > Members: the organisation's users with their organisation role.
 * Backed by GET /users (search `q`, status filter, cursor pages),
 * GET /organisation-members, GET /roles, POST /users/invitations,
 * PATCH /organisation-members/{id} and PATCH /users/{id}.
 */
function MembersPage() {
  const { can } = useAdminPermissions()
  const { me } = useCurrentUser()
  const canRead = can(ADMIN_PERMISSIONS.USERS_READ)
  const canInvite = can(ADMIN_PERMISSIONS.USERS_INVITE)
  const canManageStatus = can(ADMIN_PERMISSIONS.USERS_MANAGE)
  const canChangeRole = can(ADMIN_PERMISSIONS.MEMBERS_MANAGE)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim())
  const [searchParams, setSearchParams] = useSearchParams()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [roleTarget, setRoleTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const wantsInvite = canInvite && searchParams.get('invite') === '1'
  const isInviteOpen = inviteOpen || wantsInvite
  const closeInvite = () => {
    setInviteOpen(false)
    if (searchParams.has('invite')) {
      const next = new URLSearchParams(searchParams)
      next.delete('invite')
      setSearchParams(next, { replace: true })
    }
  }

  const pager = useCursorPagination({
    resetKey: `${debouncedSearch}|${status}`,
  })
  const users = useUsers(
    {
      search: debouncedSearch,
      status,
      cursor: pager.cursor,
      pageSize: pager.pageSize,
    },
    { enabled: canRead },
  )
  const memberships = useOrganisationMemberships(
    users.users.map((user) => user.id),
    { enabled: canRead },
  )
  const { roles } = useOrganisationRoles({ enabled: canRead })
  const counts = useMemberCounts({ enabled: canRead })
  const invite = useInviteUser()
  const changeRole = useChangeOrganisationRole()
  const setUserStatus = useSetUserStatus()

  const rows = useMemo(() => {
    const rolesById = new Map(roles.map((role) => [role.id, role]))
    return users.users.map((user) =>
      toMemberRow(user, memberships.byUserId.get(user.id), rolesById),
    )
  }, [users.users, memberships.byUserId, roles])

  if (!canRead) {
    return (
      <div className="space-y-6 p-6 font-ui">
        <PageHeader
          title="Members"
          description="Manage the people in your organization."
        />
        <ForbiddenPanel what="see the member directory" />
      </div>
    )
  }

  const gridStatus =
    users.isError && !users.data
      ? 'error'
      : users.isPending
        ? 'loading'
        : 'ready'
  const forbidden =
    users.isError && describeAdminError(users.error).kind === 'forbidden'
  const filtered = Boolean(debouncedSearch || status)

  return (
    <div className="space-y-4 p-6 font-ui">
      <PageHeader
        title="Members"
        description="Manage your organization members, roles and access."
        actions={
          canInvite && (
            <Button onClick={() => setInviteOpen(true)}>Invite member</Button>
          )
        }
      />

      {!forbidden && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total members"
            icon={Users}
            tone="brand"
            query={counts.total}
          />
          <StatCard
            label="Active members"
            icon={UserCheck}
            tone="success"
            query={counts.active}
          />
          <StatCard
            label="Invited members"
            icon={UserPlus}
            tone="warning"
            query={counts.invited}
          />
          <StatCard
            label="Inactive members"
            icon={UserX}
            tone="danger"
            query={counts.deactivated}
          />
        </div>
      )}

      {forbidden ? (
        <ForbiddenPanel what="see the member directory" />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm">
            <div className="w-full max-w-xs">
              <Input
                label="Search members"
                type="search"
                placeholder="Name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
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
          {memberships.isError && (
            <p role="status" className="text-sm text-fg-muted">
              Roles could not be loaded, so the Role column may be blank.
            </p>
          )}

          <MembersTable
            rows={rows}
            status={gridStatus}
            onRetry={() => users.refetch()}
            currentUserId={me?.user?.id}
            onChangeRole={canChangeRole ? setRoleTarget : undefined}
            onSetStatus={canManageStatus ? setStatusTarget : undefined}
          />
          {gridStatus === 'ready' && rows.length === 0 && !filtered && (
            <p className="text-sm text-fg-muted">
              There are no members yet. Invite someone to get started.
            </p>
          )}
          {gridStatus === 'ready' && (
            <Pagination
              {...paginationProps(pager, {
                count: users.users.length,
                nextCursor: users.nextCursor,
                isLoading: users.isPlaceholderData,
                itemLabel: 'members',
              })}
            />
          )}
        </>
      )}

      <InviteMemberDialog
        open={isInviteOpen}
        onClose={closeInvite}
        roles={roles}
        isInviting={invite.isPending}
        onInvite={async (values) => {
          await invite.mutateAsync(values)
          setNotice(`Invitation sent to ${values.email}.`)
        }}
      />
      <ChangeRoleDialog
        key={`role-${roleTarget?.id ?? 'closed'}`}
        member={roleTarget}
        roles={roles}
        isSaving={changeRole.isPending}
        onClose={() => setRoleTarget(null)}
        onSubmit={async (values) => {
          await changeRole.mutateAsync(values)
          setNotice('Role updated.')
        }}
      />
      <ConfirmStatusDialog
        key={`status-${statusTarget?.member.id ?? 'closed'}`}
        target={statusTarget}
        isSaving={setUserStatus.isPending}
        onClose={() => setStatusTarget(null)}
        onConfirm={async (values) => {
          await setUserStatus.mutateAsync(values)
          setNotice(
            values.status === 'active'
              ? 'Member reactivated.'
              : 'Member deactivated.',
          )
        }}
      />
    </div>
  )
}

export default MembersPage
