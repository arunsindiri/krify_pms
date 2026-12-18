import { ifMatch, readList, readOne } from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

// Backend contract (OpenAPI: Projects module):
// - GET /v1/projects: cursor-paged, default hides archived.
//   Search by name or code: filter[search][contains].
//   Filter by space: filter[spaceId][eq] or filter[spaceId][in].
//   Filter by status: filter[status][eq] or filter[status][in].
// - GET /v1/projects/{id}: accepts UUID or project code (case-insensitive).
//   Returns project + defaults, statuses, priorities, itemTypes, groups, permissions.
// - POST /v1/projects: { spaceId, name, description? } (needs space.projects.create).
// - PATCH /v1/projects/{id}: If-Match "<version>" (needs project.update).
// - POST /v1/projects/{id}/archive and /restore (needs project.update).
// - DELETE /v1/projects/{id}: 204, or 409 PROJECT_NOT_EMPTY (needs project.delete).
const PATH = '/v1/projects'
const id = (value) => encodeURIComponent(value)

export const PROJECT_LIST_STATUS = Object.freeze({
  ACTIVE_DEFAULT: '',
  DRAFT: 'draft',
  ACTIVE: 'active',
  ON_HOLD: 'on_hold',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
  ALL: 'all',
})

function statusParams(status) {
  if (!status) return {}
  if (status === PROJECT_LIST_STATUS.ALL) {
    return { 'filter[status][in]': 'draft,active,on_hold,completed,archived' }
  }
  return { 'filter[status][eq]': status }
}

/** One page of projects visible to the signed-in user. */
export async function listProjects(
  { spaceId, spaceIds, search, status, cursor, limit = 50, sort } = {},
  signal,
) {
  const params = { limit, ...statusParams(status) }
  if (spaceId) params['filter[spaceId][eq]'] = spaceId
  if (spaceIds?.length) params['filter[spaceId][in]'] = spaceIds.join(',')
  if (search) params['filter[search][contains]'] = search
  if (sort) params.sort = sort
  if (cursor) params.cursor = cursor
  return readList(await apiClient.get(PATH, { params, signal }))
}

/** Fetches a single project by UUID or code, including its statuses, priorities, itemTypes and permissions. */
export async function getProject(projectId, signal) {
  return readOne(await apiClient.get(`${PATH}/${id(projectId)}`, { signal }))
}

/** Creates a project inside a workspace. Only supported fields are sent. */
export async function createProject({ spaceId, name, description }) {
  const body = { spaceId, name }
  if (description) body.description = description
  return readOne(await apiClient.post(PATH, body))
}

/** Updates a project with optimistic concurrency via If-Match. */
export async function updateProject({ id: projectId, changes, version }) {
  return readOne(
    await apiClient.patch(
      `${PATH}/${id(projectId)}`,
      changes,
      ifMatch(version),
    ),
  )
}

export async function archiveProject({ id: projectId }) {
  return readOne(await apiClient.post(`${PATH}/${id(projectId)}/archive`))
}

export async function restoreProject({ id: projectId }) {
  return readOne(await apiClient.post(`${PATH}/${id(projectId)}/restore`))
}

export async function deleteProject({ id: projectId }) {
  await apiClient.delete(`${PATH}/${id(projectId)}`)
}
