import { ifMatch, readList, readOne } from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

// Backend contract (openapi.json and docs/specifications/workspaces.md of the
// backend). "Workspace" (/workspaces) and "space" (/space-members, spaceId,
// space.* permission codes) are the same thing.
// - GET /workspaces: an Org Admin sees every workspace, others only their own.
//   Archived workspaces are hidden unless `filter[status]` asks for them.
//   Search by name: filter[name][contains]. Default sort: sortOrder, name.
// - Workspace = { id, name, description, status: 'active' | 'archived',
//   archivedAt, ownerId, sortOrder, memberCount, projectCount, version,
//   createdAt, updatedAt }.
// - POST (org.spaces.create) { name, description? }; PATCH (space.update,
//   If-Match) { name?, description?, sortOrder? }; POST /{id}/archive and
//   /restore (space.update, idempotent, no If-Match); DELETE (space.delete,
//   Org Admin only) answers 204, or 409 WORKSPACE_NOT_EMPTY while projects exist.
// - Members: GET /space-members needs filter[spaceId][eq] (it cannot list by
//   user alone); POST { spaceId, userId, roleId }, PATCH { roleId } (If-Match)
//   and DELETE need space.members.manage. An archived workspace is read-only
//   (409 WORKSPACE_ARCHIVED) and the last workspace admin cannot be removed or
//   downgraded (422 LAST_SPACE_ADMIN).
const PATHS = Object.freeze({
  WORKSPACES: '/v1/workspaces',
  SPACE_MEMBERS: '/v1/space-members',
})

const id = (value) => encodeURIComponent(value)

/** Which workspaces to list: active (the default), archived, or both. */
export const WORKSPACE_STATUS = Object.freeze({
  ACTIVE: 'active',
  ARCHIVED: 'archived',
  ALL: 'all',
})

function statusParams(status) {
  if (status === WORKSPACE_STATUS.ARCHIVED) {
    return { 'filter[status][eq]': 'archived' }
  }
  if (status === WORKSPACE_STATUS.ALL) {
    return { 'filter[status][in]': 'active,archived' }
  }
  return {} // the backend default: active only
}

/** One page of workspaces in the backend's order (sortOrder, name). */
export async function listWorkspaces(
  { search, status, cursor, limit = 50 } = {},
  signal,
) {
  const params = { limit, ...statusParams(status) }
  if (search) params['filter[name][contains]'] = search
  if (cursor) params.cursor = cursor
  return readList(await apiClient.get(PATHS.WORKSPACES, { params, signal }))
}

export async function getWorkspace(workspaceId, signal) {
  return readOne(
    await apiClient.get(`${PATHS.WORKSPACES}/${id(workspaceId)}`, { signal }),
  )
}

export async function createWorkspace({ name, description }) {
  const body = { name }
  if (description) body.description = description
  return readOne(await apiClient.post(PATHS.WORKSPACES, body))
}

/** Edits name, description or sort order with the workspace's version. */
export async function updateWorkspace({ id: workspaceId, changes, version }) {
  return readOne(
    await apiClient.patch(
      `${PATHS.WORKSPACES}/${id(workspaceId)}`,
      changes,
      ifMatch(version),
    ),
  )
}

export async function archiveWorkspace({ id: workspaceId }) {
  return readOne(
    await apiClient.post(`${PATHS.WORKSPACES}/${id(workspaceId)}/archive`),
  )
}

export async function restoreWorkspace({ id: workspaceId }) {
  return readOne(
    await apiClient.post(`${PATHS.WORKSPACES}/${id(workspaceId)}/restore`),
  )
}

/** Deletes an empty workspace (204). */
export async function deleteWorkspace({ id: workspaceId }) {
  await apiClient.delete(`${PATHS.WORKSPACES}/${id(workspaceId)}`)
}

/** One page of a workspace's members: { id, spaceId, userId, roleId, version, … }. */
export async function listSpaceMembers(
  spaceId,
  { cursor, limit = 50, userId } = {},
  signal,
) {
  const params = { 'filter[spaceId][eq]': spaceId, limit }
  if (userId) params['filter[userId][eq]'] = userId // one user's membership of this space
  if (cursor) params.cursor = cursor
  return readList(await apiClient.get(PATHS.SPACE_MEMBERS, { params, signal }))
}

export async function addSpaceMember({ spaceId, userId, roleId }) {
  return readOne(
    await apiClient.post(PATHS.SPACE_MEMBERS, { spaceId, userId, roleId }),
  )
}

export async function changeSpaceMemberRole({ memberId, roleId, version }) {
  return readOne(
    await apiClient.patch(
      `${PATHS.SPACE_MEMBERS}/${id(memberId)}`,
      { roleId },
      ifMatch(version),
    ),
  )
}

export async function removeSpaceMember({ memberId }) {
  await apiClient.delete(`${PATHS.SPACE_MEMBERS}/${id(memberId)}`)
}
