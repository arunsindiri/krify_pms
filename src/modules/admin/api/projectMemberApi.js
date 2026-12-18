import { ifMatch, readList, readOne } from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

// Backend contract (openapi.json of the backend): project memberships.
// - GET /project-members needs project.read on the project and
//   filter[projectId][eq]; it cannot list by user alone.
// - POST { projectId, userId, roleId }, PATCH { roleId } (If-Match: version) and
//   DELETE need project.members.manage. The role must be a project-scope role
//   (422 ROLE_SCOPE_MISMATCH otherwise).
// The backend has no project resource yet (no GET /projects), so no screen can
// choose a project to manage; these calls are ready for the project screens.
const PATH = '/v1/project-members'
const id = (value) => encodeURIComponent(value)

/** One page of a project's members: { id, projectId, userId, roleId, version, … }. */
export async function listProjectMembers(
  projectId,
  { cursor, limit = 50 } = {},
  signal,
) {
  const params = { 'filter[projectId][eq]': projectId, limit }
  if (cursor) params.cursor = cursor
  return readList(await apiClient.get(PATH, { params, signal }))
}

export async function addProjectMember({ projectId, userId, roleId }) {
  return readOne(await apiClient.post(PATH, { projectId, userId, roleId }))
}

export async function changeProjectMemberRole({ memberId, roleId, version }) {
  return readOne(
    await apiClient.patch(
      `${PATH}/${id(memberId)}`,
      { roleId },
      ifMatch(version),
    ),
  )
}

export async function removeProjectMember({ memberId }) {
  await apiClient.delete(`${PATH}/${id(memberId)}`)
}
