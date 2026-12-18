import { useMemo } from 'react'
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query'
import { listRoles, listUsers } from '@/modules/admin/api/adminApi'
import { mapLimit } from '@/shared/lib/async/mapLimit'
import { ADMIN_KEYS, useAdminMutation } from '@/modules/admin/api/queryHelpers'
import {
  WORKSPACE_STATUS,
  addSpaceMember,
  archiveWorkspace,
  changeSpaceMemberRole,
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  listSpaceMembers,
  listWorkspaces,
  removeSpaceMember,
  restoreWorkspace,
  updateWorkspace,
} from '@/modules/admin/api/workspaceApi'

// One page of workspaces from the server (cursor and page size in the key; see
// useUsers). Changing the filters is a new list.
export function useWorkspaces(
  { search = '', status = WORKSPACE_STATUS.ACTIVE, cursor, pageSize = 50 } = {},
  { enabled = true } = {},
) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.workspaces({ search, status, cursor, pageSize }),
    queryFn: ({ signal }) =>
      listWorkspaces({ search, status, cursor, limit: pageSize }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
  const workspaces = useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, workspaces, nextCursor: query.data?.nextCursor ?? null }
}

const SIDEBAR_PAGE_SIZE = 30

/**
 * The spaces for the navigation sidebar: active spaces in the backend's order,
 * one page at a time (the next page loads on request, never all at once). The
 * list is under the workspaces root key, so every space write refreshes it.
 * The backend returns an Org Admin every space and anyone else only theirs.
 */
export function useSidebarSpaces({ enabled = true } = {}) {
  const query = useInfiniteQuery({
    queryKey: ADMIN_KEYS.workspaces({ sidebar: true }),
    queryFn: ({ pageParam, signal }) =>
      listWorkspaces({ cursor: pageParam, limit: SIDEBAR_PAGE_SIZE }, signal),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  })
  const spaces = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  )
  return { ...query, spaces }
}

/**
 * Every workspace (up to one page of 200, archived included) for the totals and
 * the Dashboard overview. The backend has no count endpoint, so totals come
 * from this page; `capped` is true when more exist.
 */
export function useWorkspaceSummary({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.workspaces({ summary: true }),
    queryFn: ({ signal }) =>
      listWorkspaces({ status: WORKSPACE_STATUS.ALL, limit: 200 }, signal),
    enabled,
  })
  const summary = useMemo(() => {
    if (!query.data) return undefined
    const items = query.data.items
    const sum = (key) => items.reduce((n, w) => n + (w[key] ?? 0), 0)
    return {
      workspaces: items,
      active: items.filter((w) => w.status === 'active').length,
      archived: items.filter((w) => w.status === 'archived').length,
      members: sum('memberCount'),
      projects: sum('projectCount'),
      capped: query.data.hasMore,
    }
  }, [query.data])
  return { ...query, summary }
}

export function useWorkspace(workspaceId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ADMIN_KEYS.workspace(workspaceId),
    queryFn: ({ signal }) => getWorkspace(workspaceId, signal),
    enabled: enabled && Boolean(workspaceId),
  })
}

/** One page of a space's members (cursor and page size in the key). */
export function useSpaceMembers(
  spaceId,
  { cursor, pageSize = 50, enabled = true } = {},
) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.spaceMembers(spaceId, { cursor, pageSize }),
    queryFn: ({ signal }) =>
      listSpaceMembers(spaceId, { cursor, limit: pageSize }, signal),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(spaceId),
  })
  const members = useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, members, nextCursor: query.data?.nextCursor ?? null }
}

// How the user's spaces are found (see useUserSpaces): at most this many
// workspaces are checked, this many requests at a time.
const USER_SPACES_MAX = 400
const USER_SPACES_CONCURRENCY = 5

/**
 * The spaces a user belongs to, with their membership (and so role id). The
 * backend cannot list memberships by user (filter[spaceId] is required), so this
 * pages through the workspaces (archived included) and asks each for this
 * user's membership: one request per space, which is a stop-gap until the
 * backend has GET /users/{id}/spaces (docs/admin-screens.md).
 *
 * - Lazy: nothing runs until a screen asks (the Spaces tab), and only for the
 *   enabled user.
 * - Cached for a minute per user; a space-membership write refetches it.
 * - Cancellable: leaving the tab aborts the in-flight requests and starts no
 *   further ones (the signal reaches every request).
 * - Concurrency-limited: USER_SPACES_CONCURRENCY requests at a time.
 * - Never silently incomplete: `complete` is false when a space could not be
 *   checked (listed in `failed`) or the workspaces exceed USER_SPACES_MAX
 *   (`truncated`); screens must say so.
 */
export function useUserSpaces(userId, { enabled = true } = {}) {
  return useQuery({
    queryKey: [...ADMIN_KEYS.spaceMembersRoot, 'user', userId],
    staleTime: 60 * 1000,
    enabled: enabled && Boolean(userId),
    queryFn: async ({ signal }) => {
      const spaces = []
      let cursor
      do {
        const page = await listWorkspaces(
          { status: WORKSPACE_STATUS.ALL, limit: 200, cursor },
          signal,
        )
        spaces.push(...page.items)
        cursor = page.nextCursor
      } while (cursor && spaces.length < USER_SPACES_MAX)
      const truncated = Boolean(cursor)
      const results = await mapLimit(
        spaces,
        USER_SPACES_CONCURRENCY,
        async (space) => {
          const found = await listSpaceMembers(
            space.id,
            { userId, limit: 1 },
            signal,
          )
          return found.items[0] ? { space, membership: found.items[0] } : null
        },
        signal,
      )
      signal.throwIfAborted()
      const failed = spaces.filter((_, i) => results[i].status === 'rejected')
      return {
        memberships: results
          .filter((r) => r.status === 'fulfilled' && r.value)
          .map((r) => r.value),
        failed,
        truncated,
        checked: spaces.length,
        complete: failed.length === 0 && !truncated,
      }
    },
  })
}

/** Space-scope roles (Project Manager, Member, Viewer, Guest), with permissions. */
export function useSpaceRoles({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.roles,
    queryFn: ({ signal }) => listRoles(signal),
    staleTime: 10 * 60 * 1000,
    enabled,
  })
  const roles = useMemo(
    () => (query.data?.items ?? []).filter((r) => r.scopeType === 'space'),
    [query.data],
  )
  return { ...query, roles }
}

/** The users with the given ids (owners, members), in one request. */
export function useUsersByIds(ids, { enabled = true } = {}) {
  const key = useMemo(() => [...new Set(ids)].sort(), [ids])
  const query = useQuery({
    queryKey: ['admin', 'users', 'by-ids', key],
    queryFn: ({ signal }) => listUsers({ ids: key, limit: 200 }, signal),
    enabled: enabled && key.length > 0,
    placeholderData: keepPreviousData,
  })
  const byId = useMemo(
    () => new Map((query.data?.items ?? []).map((u) => [u.id, u])),
    [query.data],
  )
  return { ...query, byId }
}

// Writes: after any workspace or membership change both families are
// refetched (counts and members change together).
const WORKSPACE_ROOTS = [ADMIN_KEYS.workspacesRoot, ADMIN_KEYS.spaceMembersRoot]
export const useCreateWorkspace = () =>
  useAdminMutation(createWorkspace, WORKSPACE_ROOTS)
export const useUpdateWorkspace = () =>
  useAdminMutation(updateWorkspace, WORKSPACE_ROOTS)
export const useArchiveWorkspace = () =>
  useAdminMutation(archiveWorkspace, WORKSPACE_ROOTS)
export const useRestoreWorkspace = () =>
  useAdminMutation(restoreWorkspace, WORKSPACE_ROOTS)
export const useDeleteWorkspace = () =>
  useAdminMutation(deleteWorkspace, WORKSPACE_ROOTS)
export const useAddSpaceMember = () =>
  useAdminMutation(addSpaceMember, WORKSPACE_ROOTS)
export const useChangeSpaceMemberRole = () =>
  useAdminMutation(changeSpaceMemberRole, WORKSPACE_ROOTS)
export const useRemoveSpaceMember = () =>
  useAdminMutation(removeSpaceMember, WORKSPACE_ROOTS)
