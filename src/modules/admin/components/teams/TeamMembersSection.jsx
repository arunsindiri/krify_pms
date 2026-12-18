import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  useAddTeamMember,
  useRemoveTeamMember,
  useTeamMembers,
} from '@/modules/admin/api/teamQueries'
import { useUsersByIds } from '@/modules/admin/api/workspaceQueries'
import AddTeamMemberDialog from '@/modules/admin/components/teams/AddTeamMemberDialog'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import { isAdmin, useCurrentUser } from '@/modules/auth'
import { formatDate } from '@/shared/lib/format/date'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Avatar from '@/shared/ui/Avatar'
import Badge from '@/shared/ui/Badge'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import Pagination from '@/shared/ui/Pagination'
import SectionCard from '@/shared/ui/SectionCard'
import DataGrid from '@/shared/ui/data-grid/DataGrid'

/**
 * Members of one team (GET /teams/{teamId}/members).
 * Adding and removing members is permitted for org.teams.manage or the team lead.
 */
function TeamMembersSection({
  team,
  canManageMembers,
  canReadUsers,
  onNotice,
}) {
  const { me } = useCurrentUser()
  const orgAdmin = isAdmin(me)
  const pager = useCursorPagination({ resetKey: team.id, initialPageSize: 25 })
  const membersQuery = useTeamMembers(team.id, {
    cursor: pager.cursor,
    pageSize: pager.pageSize,
  })
  // Fetch up to 200 member IDs so duplicate checks work across pages.
  const allMemberIdsQuery = useTeamMembers(
    team.id,
    { pageSize: 200 },
    { enabled: canManageMembers },
  )
  const userIds = useMemo(
    () => membersQuery.members.map((m) => m.userId),
    [membersQuery.members],
  )
  const users = useUsersByIds(userIds, { enabled: canReadUsers })
  const addMember = useAddTeamMember()
  const removeMember = useRemoveTeamMember()

  const [adding, setAdding] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)

  const existingMemberIds = useMemo(() => {
    const source = allMemberIdsQuery.data
      ? allMemberIdsQuery.members
      : membersQuery.members
    return new Set(source.map((m) => m.userId))
  }, [allMemberIdsQuery.data, allMemberIdsQuery.members, membersQuery.members])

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
        },
      })),
    [membersQuery.members, users.byId],
  )

  const columns = useMemo(() => {
    const base = [
      {
        id: 'name',
        header: 'Member',
        width: 280,
        accessor: (row) => displayName(row.user),
        cell: ({ data }) => {
          const name = displayName(data.user)
          const content = (
            <span className="flex min-w-0 items-center gap-3">
              <Avatar name={name} size="md" decorative />
              <span className="truncate font-medium text-fg">{name}</span>
            </span>
          )
          return orgAdmin ? (
            <Link
              to={`/admin/members/${encodeURIComponent(data.user.id)}`}
              tabIndex={-1}
              className="hover:underline"
            >
              {content}
            </Link>
          ) : (
            content
          )
        },
      },
      {
        id: 'email',
        header: 'Email',
        width: 260,
        accessor: (row) => row.user.email ?? '',
        cell: ({ data }) => (
          <span className="truncate text-fg-secondary">
            {data.user.email || '—'}
          </span>
        ),
      },
      {
        id: 'role',
        header: 'Team role',
        width: 140,
        accessor: (row) => (row.user.id === team.leadId ? 'Lead' : 'Member'),
        cell: ({ data }) =>
          data.membership.userId === team.leadId ? (
            <Badge variant="brand">Team lead</Badge>
          ) : (
            <span className="text-fg-secondary">Member</span>
          ),
      },
      {
        id: 'addedAt',
        header: 'Added',
        width: 150,
        accessor: (row) => row.membership.createdAt ?? '',
        cell: ({ data }) => (
          <span className="text-fg-secondary">
            {formatDate(data.membership.createdAt) || '—'}
          </span>
        ),
      },
    ]

    if (canManageMembers) {
      base.push({
        id: 'actions',
        header: 'Actions',
        width: 120,
        cell: ({ data }) => (
          <Button
            variant="ghost"
            size="sm"
            tabIndex={-1}
            className="text-danger hover:bg-danger/10 hover:text-danger"
            onClick={() => setRemoveTarget(data)}
          >
            Remove
          </Button>
        ),
      })
    }

    return base
  }, [canManageMembers, orgAdmin, team.leadId])

  const failure = membersQuery.isError
    ? describeAdminError(membersQuery.error)
    : null
  const gridStatus =
    membersQuery.isError && !membersQuery.data
      ? 'error'
      : membersQuery.isPending
        ? 'loading'
        : 'ready'

  return (
    <SectionCard
      title="Team members"
      action={
        canManageMembers ? (
          <Button size="sm" onClick={() => setAdding(true)}>
            Add member
          </Button>
        ) : null
      }
    >
      <div className="space-y-3">
        <DataGrid
          label="Team members"
          columns={columns}
          rows={rows}
          status={gridStatus}
          onRetry={() => membersQuery.refetch()}
          getRowLabel={(row) => displayName(row.data.user)}
          emptyMessage={
            failure ? failure.message : 'No members in this team yet.'
          }
          virtualization={{ rowHeight: 52, threshold: 200 }}
        />
        {membersQuery.data && (pager.canPrevious || membersQuery.hasMore) && (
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

      <AddTeamMemberDialog
        open={adding}
        onClose={() => setAdding(false)}
        memberIds={existingMemberIds}
        onAdd={async ({ userId }) => {
          await addMember.mutateAsync({ teamId: team.id, userId })
          onNotice?.('Member added to the team.')
        }}
      />

      <ConfirmDialog
        confirm={
          removeTarget
            ? {
                title: 'Remove team member?',
                description: `Remove ${displayName(removeTarget.user)} from “${team.name}”? This does not remove their organisation, space, or project access.`,
                confirmLabel: 'Remove',
                danger: true,
                onConfirm: async () => {
                  await removeMember.mutateAsync({
                    teamId: team.id,
                    userId: removeTarget.membership.userId,
                  })
                  onNotice?.(
                    `Removed ${displayName(removeTarget.user)} from “${team.name}”.`,
                  )
                },
              }
            : null
        }
        onClose={() => setRemoveTarget(null)}
        describeError={(error) => describeAdminError(error).message}
      />
    </SectionCard>
  )
}

export default TeamMembersSection
