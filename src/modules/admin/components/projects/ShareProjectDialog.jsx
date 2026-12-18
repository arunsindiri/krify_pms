import { useMemo, useState } from 'react'
import { Trash2, UserPlus } from 'lucide-react'
import { useUsers } from '@/modules/admin/api/adminQueries'
import {
  useAddProjectMember,
  useChangeProjectMemberRole,
  useProjectMembers,
  useProjectRoles,
  useRemoveProjectMember,
} from '@/modules/admin/api/projectMemberQueries'
import { useUsersByIds } from '@/modules/admin/api/workspaceQueries'
import RoleBadge from '@/modules/admin/components/RoleBadge'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useDebouncedValue } from '@/modules/admin/lib/useDebouncedValue'
import Avatar from '@/shared/ui/Avatar'
import BrandLoader from '@/shared/ui/BrandLoader'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import Dialog from '@/shared/ui/Dialog'
import ErrorState from '@/shared/ui/ErrorState'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

/**
 * Share Project dialog opened from the Project Details header Share button.
 * Reuses project-members queries/mutations and project-scoped roles only.
 */
function ShareProjectDialog({
  open,
  onClose,
  project,
  canManage = false,
  readOnly = false,
}) {
  const { can } = useAdminPermissions()
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)
  const editable = canManage && !readOnly

  const [search, setSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [notice, setNotice] = useState('')
  const [formError, setFormError] = useState('')
  const [rowError, setRowError] = useState('')
  const [busyMemberId, setBusyMemberId] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)

  const debouncedSearch = useDebouncedValue(search.trim())

  const membersQuery = useProjectMembers(project?.id, {
    pageSize: 200,
    enabled: open && Boolean(project?.id),
  })
  const rolesQuery = useProjectRoles({ enabled: open })
  const projectRoles = rolesQuery.roles

  const userIds = useMemo(
    () => membersQuery.members.map((m) => m.userId),
    [membersQuery.members],
  )
  const usersByIdQuery = useUsersByIds(userIds, {
    enabled: open && canReadUsers && userIds.length > 0,
  })
  const candidatesQuery = useUsers(
    { search: debouncedSearch, status: 'active', pageSize: 100 },
    { enabled: open && editable && canReadUsers },
  )

  const addMember = useAddProjectMember()
  const changeRole = useChangeProjectMemberRole()
  const removeMember = useRemoveProjectMember()

  const existingMemberUserIds = useMemo(
    () => new Set(membersQuery.members.map((m) => m.userId)),
    [membersQuery.members],
  )
  const candidates = useMemo(
    () => candidatesQuery.users.filter((u) => !existingMemberUserIds.has(u.id)),
    [candidatesQuery.users, existingMemberUserIds],
  )
  const rolesById = useMemo(
    () => new Map(projectRoles.map((r) => [r.id, r])),
    [projectRoles],
  )

  const defaultRole =
    projectRoles.find((r) => r.name === 'Member') ?? projectRoles[0]
  const chosenRoleId = selectedRoleId || defaultRole?.id || ''

  const handleClose = () => {
    setSearch('')
    setSelectedUserId('')
    setSelectedRoleId('')
    setNotice('')
    setFormError('')
    setRowError('')
    setRemoveTarget(null)
    onClose()
  }

  async function handleAdd(event) {
    event.preventDefault()
    if (!selectedUserId || !chosenRoleId || !project?.id) return
    setFormError('')
    setNotice('')
    try {
      await addMember.mutateAsync({
        projectId: project.id,
        userId: selectedUserId,
        roleId: chosenRoleId,
      })
      const addedUser = candidates.find((u) => u.id === selectedUserId)
      setSelectedUserId('')
      setNotice(
        addedUser
          ? `Added ${displayName(addedUser)} to ${project.name}.`
          : `Added member to ${project.name}.`,
      )
    } catch (err) {
      setFormError(describeAdminError(err).message)
    }
  }

  async function handleRoleChange(membership, nextRoleId) {
    if (!nextRoleId || nextRoleId === membership.roleId) return
    setRowError('')
    setNotice('')
    setBusyMemberId(membership.id)
    try {
      await changeRole.mutateAsync({
        memberId: membership.id,
        roleId: nextRoleId,
        version: membership.version,
      })
      const roleName = rolesById.get(nextRoleId)?.name ?? 'role'
      setNotice(`Updated project role to ${roleName}.`)
    } catch (err) {
      setRowError(describeAdminError(err).message)
    } finally {
      setBusyMemberId(null)
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={handleClose}
        title="Share project"
        description={project?.name}
      >
        <div className="space-y-4">
          {readOnly ? (
            <p className="rounded-lg border border-border bg-page px-3 py-2 text-xs text-fg-secondary">
              This project is archived and read-only.
            </p>
          ) : !canManage ? (
            <p className="rounded-lg border border-border bg-page px-3 py-2 text-xs text-fg-secondary">
              You have view-only access to project members. Managing access
              requires project member management permission.
            </p>
          ) : (
            <form
              onSubmit={handleAdd}
              className="space-y-3 rounded-xl border border-border bg-page p-3"
              noValidate
            >
              <Input
                label="Find organisation member"
                type="search"
                placeholder="Search by name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                <Select
                  label="Member"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={
                    candidatesQuery.isPending || candidates.length === 0
                  }
                >
                  <option value="">
                    {candidatesQuery.isPending
                      ? 'Loading members…'
                      : candidates.length === 0
                        ? 'No available members'
                        : 'Select a member'}
                  </option>
                  {candidates.map((user) => (
                    <option key={user.id} value={user.id}>
                      {displayName(user)} ({user.email})
                    </option>
                  ))}
                </Select>
                <Select
                  label="Project role"
                  value={chosenRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  disabled={rolesQuery.isPending || projectRoles.length === 0}
                >
                  {projectRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </Select>
              </div>
              {formError && (
                <p role="alert" className="text-xs text-danger">
                  {formError}
                </p>
              )}
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  className="gap-1.5"
                  isLoading={addMember.isPending}
                  disabled={!selectedUserId || !chosenRoleId}
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                  Add member
                </Button>
              </div>
            </form>
          )}

          {notice && (
            <p role="status" className="text-xs font-medium text-success">
              {notice}
            </p>
          )}
          {rowError && (
            <p role="alert" className="text-xs text-danger">
              {rowError}
            </p>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
              Project members ({membersQuery.members.length})
            </h3>
            {membersQuery.isPending ? (
              <div className="py-6">
                <BrandLoader size="sm" label="Loading project members" />
              </div>
            ) : membersQuery.isError ? (
              <ErrorState
                title="Could not load project members"
                message={describeAdminError(membersQuery.error).message}
                onRetry={() => membersQuery.refetch()}
              />
            ) : membersQuery.members.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-fg-muted">
                No members assigned to this project yet.
              </p>
            ) : (
              <ul className="max-h-72 divide-y divide-border overflow-auto rounded-xl border border-border bg-surface">
                {membersQuery.members.map((membership) => {
                  const user = usersByIdQuery.byId.get(membership.userId) ?? {
                    id: membership.userId,
                    email: membership.userId,
                  }
                  const name = displayName(user)
                  const roleName = rolesById.get(membership.roleId)?.name ?? ''
                  return (
                    <li
                      key={membership.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={name} size="sm" decorative />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-fg">
                            {name}
                          </span>
                          {user.email && user.email !== name && (
                            <span className="block truncate text-xs text-fg-muted">
                              {user.email}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {editable && projectRoles.length > 0 ? (
                          <Select
                            aria-label={`Project role for ${name}`}
                            value={membership.roleId}
                            disabled={busyMemberId === membership.id}
                            onChange={(e) =>
                              handleRoleChange(membership, e.target.value)
                            }
                            className="w-40"
                          >
                            {projectRoles.map((role) => (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <RoleBadge name={roleName} />
                        )}
                        {editable && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove ${name}`}
                            title={`Remove ${name}`}
                            className="text-danger hover:bg-danger/10 hover:text-danger"
                            onClick={() =>
                              setRemoveTarget({ membership, name })
                            }
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        )}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="flex justify-end pt-1">
            <Button variant="secondary" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        confirm={
          removeTarget
            ? {
                title: 'Remove member?',
                description: `Remove ${removeTarget.name} from ${project?.name}?`,
                confirmLabel: 'Remove',
                danger: true,
                onConfirm: async () => {
                  await removeMember.mutateAsync({
                    memberId: removeTarget.membership.id,
                  })
                  setNotice(
                    `Removed ${removeTarget.name} from ${project?.name}.`,
                  )
                },
              }
            : null
        }
        onClose={() => setRemoveTarget(null)}
        describeError={(error) => describeAdminError(error).message}
      />
    </>
  )
}

export default ShareProjectDialog
