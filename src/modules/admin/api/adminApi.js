import {
  MAX_PAGE_SIZE,
  ifMatch,
  readList,
  readOne,
} from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

// Backend contract (read from the backend's openapi.json, identity and access
// modules). Everything here exists today; nothing is assumed.
// - Lists answer { data: T[], page: { nextCursor, hasMore } } and take `limit`
//   (default 50, max 200), `cursor`, `sort` ("-field" descending) and
//   `filter[field][op]`. GET /users also takes `q` (free-text search).
// - Writes answer { data: T } (POST invitations: 201). PATCH needs the
//   resource version as `If-Match: "<version>"` and answers 409
//   VERSION_CONFLICT when it is stale.
// - Errors: { error: { code, message, requestId, details? } }.
// Workspaces ("spaces") are in workspaceApi.js. Not available (see
// docs/admin-screens.md): list or create projects, an audit-log endpoint.
const ADMIN_PATHS = Object.freeze({
  USERS: '/v1/users',
  INVITATIONS: '/v1/users/invitations',
  ORGANISATION_MEMBERS: '/v1/organisation-members',
  ROLES: '/v1/roles',
  PERMISSIONS: '/v1/permissions',
  TEAMS: '/v1/teams',
})

/** One page of users. `search` maps to `q`; `status` to filter[status][eq]; `ids` to filter[id][in]. */
export async function listUsers(
  { search, status, ids, cursor, limit = 50 } = {},
  signal,
) {
  const params = { limit, sort: 'displayName' }
  if (ids) params['filter[id][in]'] = ids.join(',')
  if (search) params.q = search
  if (status) params['filter[status][eq]'] = status
  if (cursor) params.cursor = cursor
  return readList(await apiClient.get(ADMIN_PATHS.USERS, { params, signal }))
}

/** Organisation memberships (user to role) for the given user ids. */
export async function listOrganisationMembers({ userIds } = {}, signal) {
  const params = { limit: MAX_PAGE_SIZE }
  if (userIds) params['filter[userId][in]'] = userIds.join(',')
  return readList(
    await apiClient.get(ADMIN_PATHS.ORGANISATION_MEMBERS, { params, signal }),
  )
}

/** Roles with their permission codes (all scopes; callers filter by scopeType). */
export async function listRoles(signal) {
  return readList(
    await apiClient.get(ADMIN_PATHS.ROLES, {
      params: { limit: MAX_PAGE_SIZE },
      signal,
    }),
  )
}

export async function listTeams({ limit = MAX_PAGE_SIZE } = {}, signal) {
  return readList(
    await apiClient.get(ADMIN_PATHS.TEAMS, {
      params: { limit, sort: 'name' },
      signal,
    }),
  )
}

/** Invites a user: status "invited", linked on their first Google sign-in. */
export async function inviteUser({ email, displayName, roleId }) {
  const body = { email }
  if (displayName) body.displayName = displayName
  if (roleId) body.roleId = roleId
  return readOne(await apiClient.post(ADMIN_PATHS.INVITATIONS, body))
}

/** Deactivates or reactivates a user (needs org.users.manage). */
export async function setUserStatus({ id, status, version }) {
  return readOne(
    await apiClient.patch(
      `${ADMIN_PATHS.USERS}/${encodeURIComponent(id)}`,
      { status },
      ifMatch(version),
    ),
  )
}

/** Changes a member's organisation role (needs org.members.manage). */
export async function changeOrganisationRole({ memberId, roleId, version }) {
  return readOne(
    await apiClient.patch(
      `${ADMIN_PATHS.ORGANISATION_MEMBERS}/${encodeURIComponent(memberId)}`,
      { roleId },
      ifMatch(version),
    ),
  )
}

/**
 * How many users have a status, from one request for ids only. The backend has
 * no count endpoint, so the count is the page length, and `capped` is true when
 * more than MAX_PAGE_SIZE exist (show "200+").
 */
export async function countUsersByStatus(status, signal) {
  const { items, hasMore } = readList(
    await apiClient.get(ADMIN_PATHS.USERS, {
      params: {
        limit: MAX_PAGE_SIZE,
        fields: 'id',
        'filter[status][eq]': status,
      },
      signal,
    }),
  )
  return { count: items.length, capped: hasMore }
}

/** One user (GET /users/{id}). */
export async function getUser(id, signal) {
  return readOne(
    await apiClient.get(`${ADMIN_PATHS.USERS}/${encodeURIComponent(id)}`, {
      signal,
    }),
  )
}

/** The permission catalogue: { code, description } for every code. */
export async function listPermissions(signal) {
  return readList(
    await apiClient.get(ADMIN_PATHS.PERMISSIONS, {
      params: { limit: MAX_PAGE_SIZE },
      signal,
    }),
  )
}

/**
 * Edits profile fields (displayName, jobTitle, timezone; needs
 * org.users.manage to edit someone else) with the user's version.
 */
export async function updateUser({ id, changes, version }) {
  return readOne(
    await apiClient.patch(
      `${ADMIN_PATHS.USERS}/${encodeURIComponent(id)}`,
      changes,
      ifMatch(version),
    ),
  )
}
