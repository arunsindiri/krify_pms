import {
  useOrganisationMemberships,
  useOrganisationRoles,
  useUser,
} from '@/modules/admin/api/adminQueries'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useCurrentUser } from '@/modules/auth'

/**
 * Everything the member details screen reads: the user, their manager, their
 * organisation role, and what the signed-in user may do to them. Queries are
 * enabled only when the signed-in user may read the directory.
 */
export function useMemberDetails(userId) {
  const { can } = useAdminPermissions()
  const { me } = useCurrentUser()
  const canRead = can(ADMIN_PERMISSIONS.USERS_READ)

  const userQuery = useUser(userId, { enabled: canRead })
  const user = userQuery.data
  const manager = useUser(user?.managerId, { enabled: canRead })
  const memberships = useOrganisationMemberships(user ? [user.id] : [], {
    enabled: canRead,
  })
  const { roles } = useOrganisationRoles({ enabled: canRead })

  const membership = user ? (memberships.byUserId.get(user.id) ?? null) : null
  const role = roles.find((r) => r.id === membership?.roleId)
  const canEdit = can(ADMIN_PERMISSIONS.USERS_MANAGE)
  const isSelf = Boolean(user) && me?.user?.id === user.id
  return {
    canRead,
    userQuery,
    user,
    manager: manager.data,
    membership,
    role,
    roles,
    can: {
      edit: canEdit,
      changeRole: can(ADMIN_PERMISSIONS.MEMBERS_MANAGE) && Boolean(membership),
      manageSpaces: can(ADMIN_PERMISSIONS.SPACE_MEMBERS_MANAGE),
      toggleStatus:
        canEdit &&
        !isSelf &&
        (user?.status === 'active' || user?.status === 'deactivated'),
    },
  }
}
