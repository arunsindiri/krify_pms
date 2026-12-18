import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  changeOrganisationRole,
  countUsersByStatus,
  getUser,
  listPermissions,
  updateUser,
  inviteUser,
  listOrganisationMembers,
  listRoles,
  listUsers,
  setUserStatus,
} from '@/modules/admin/api/adminApi'
export { useTeams } from '@/modules/admin/api/teamQueries'
import { ADMIN_KEYS, useAdminMutation } from '@/modules/admin/api/queryHelpers'

// One page of users, fetched from the server with the backend's cursor and page
// size. The filters, cursor and page size are the query key, so every visited
// page stays cached (going back is instant) and a changed filter is a new list.
// While the next page loads the previous rows stay on screen (`isPlaceholderData`).
export function useUsers(
  { search = '', status = '', cursor, pageSize = 50 } = {},
  { enabled = true } = {},
) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.users({ search, status, cursor, pageSize }),
    queryFn: ({ signal }) =>
      listUsers({ search, status, cursor, limit: pageSize }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
  // Memoized on the query data, so consumers can use `users` as a dependency.
  const users = useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, users, nextCursor: query.data?.nextCursor ?? null }
}

/** Role assignments for the listed users (user id to membership). */
export function useOrganisationMemberships(userIds, { enabled = true } = {}) {
  const key = [...userIds].sort()
  const query = useQuery({
    queryKey: ADMIN_KEYS.memberships(key),
    queryFn: ({ signal }) => listOrganisationMembers({ userIds: key }, signal),
    enabled: enabled && key.length > 0,
    placeholderData: keepPreviousData,
  })
  const byUserId = useMemo(
    () => new Map((query.data?.items ?? []).map((m) => [m.userId, m])),
    [query.data],
  )
  return { ...query, byUserId }
}

/** Organisation-scope roles, which are the ones a user can be invited with. */
export function useOrganisationRoles({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.roles,
    queryFn: ({ signal }) => listRoles(signal),
    staleTime: 10 * 60 * 1000,
    enabled,
  })
  const roles = useMemo(
    () =>
      (query.data?.items ?? []).filter(
        (role) => role.scopeType === 'organisation',
      ),
    [query.data],
  )
  return { ...query, roles }
}

/** Member counts per status for the Dashboard (see countUsersByStatus). */
function useUserCount(status, { enabled = true } = {}) {
  return useQuery({
    queryKey: ADMIN_KEYS.userCount(status),
    queryFn: ({ signal }) => countUsersByStatus(status, signal),
    enabled,
  })
}

export const useInviteUser = () =>
  useAdminMutation(inviteUser, [
    ADMIN_KEYS.usersRoot,
    ADMIN_KEYS.membershipsRoot,
  ])
export const useSetUserStatus = () =>
  useAdminMutation(setUserStatus, [ADMIN_KEYS.usersRoot, ['admin', 'user']])
export const useChangeOrganisationRole = () =>
  useAdminMutation(changeOrganisationRole, [ADMIN_KEYS.membershipsRoot])

/** Counts for the summary cards; `total` is the three statuses added up. */
export function useMemberCounts({ enabled = true } = {}) {
  const active = useUserCount('active', { enabled })
  const invited = useUserCount('invited', { enabled })
  const deactivated = useUserCount('deactivated', { enabled })
  const all = [active, invited, deactivated]
  const total = {
    isPending: all.some((q) => q.isPending),
    isError: all.some((q) => q.isError),
    refetch: () => all.forEach((q) => q.isError && q.refetch()),
    data: all.every((q) => q.data)
      ? {
          count: all.reduce((sum, q) => sum + q.data.count, 0),
          capped: all.some((q) => q.data.capped),
        }
      : undefined,
  }
  return { total, active, invited, deactivated }
}

export function useUser(id, { enabled = true } = {}) {
  return useQuery({
    queryKey: ADMIN_KEYS.user(id),
    queryFn: ({ signal }) => getUser(id, signal),
    enabled: enabled && Boolean(id),
  })
}

export function usePermissionCatalogue({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.permissions,
    queryFn: ({ signal }) => listPermissions(signal),
    staleTime: 10 * 60 * 1000,
    enabled,
  })
  const descriptions = useMemo(
    () =>
      new Map((query.data?.items ?? []).map((p) => [p.code, p.description])),
    [query.data],
  )
  return { ...query, descriptions }
}

export const useUpdateUser = () =>
  useAdminMutation(updateUser, [ADMIN_KEYS.usersRoot, ['admin', 'user']])
