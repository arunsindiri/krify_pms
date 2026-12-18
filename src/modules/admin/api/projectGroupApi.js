import { ifMatch, readList, readOne } from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

const id = (value) => encodeURIComponent(value)
const groupsPath = (projectId) => `/v1/projects/${id(projectId)}/groups`

/** Lists groups (sections) of a project ordered by sortOrder. Needs project.read. */
export async function listProjectGroups(projectId, signal) {
  return readList(await apiClient.get(groupsPath(projectId), { signal }))
}

/** Creates a group in a project. Needs project.update. */
export async function createProjectGroup({
  projectId,
  name,
  description,
  color,
  startDate,
  endDate,
  position,
}) {
  const body = { name }
  if (description !== undefined) body.description = description
  if (color !== undefined) body.color = color
  if (startDate !== undefined) body.startDate = startDate
  if (endDate !== undefined) body.endDate = endDate
  if (position !== undefined) body.position = position
  return readOne(await apiClient.post(groupsPath(projectId), body))
}

/** Updates a group (name, description, color, dates). Needs project.update and If-Match. */
export async function updateProjectGroup({
  projectId,
  groupId,
  changes,
  version,
}) {
  return readOne(
    await apiClient.patch(
      `${groupsPath(projectId)}/${id(groupId)}`,
      changes,
      ifMatch(version),
    ),
  )
}

/** Deletes a group, optionally moving its items to another group. Needs project.update. */
export async function deleteProjectGroup({ projectId, groupId, moveItemsTo }) {
  const params = moveItemsTo ? { moveItemsTo } : undefined
  await apiClient.delete(`${groupsPath(projectId)}/${id(groupId)}`, { params })
}

/** Reorders a group via drag-and-drop. Needs project.update and version. */
export async function moveProjectGroup({
  projectId,
  groupId,
  afterId,
  version,
}) {
  return readOne(
    await apiClient.post(`${groupsPath(projectId)}/${id(groupId)}/move`, {
      afterId,
      version,
    }),
  )
}
