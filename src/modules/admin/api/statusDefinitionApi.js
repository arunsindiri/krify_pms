import { ifMatch, readList, readOne } from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

const PATH = '/v1/status-definitions'
const id = (value) => encodeURIComponent(value)

/** Lists status definitions of a project ordered by sortOrder. Needs project.read. */
export async function listStatusDefinitions(projectId, signal) {
  return readList(
    await apiClient.get(PATH, {
      params: {
        'filter[projectId][eq]': projectId,
      },
      signal,
    }),
  )
}

/** Fetches a single status definition by id. Needs project.read. */
export async function getStatusDefinition(statusId, signal) {
  return readOne(await apiClient.get(`${PATH}/${id(statusId)}`, { signal }))
}

/** Creates a status definition in a project. Needs project.update. */
export async function createStatusDefinition({
  projectId,
  name,
  category,
  color,
  showOnBoard = true,
  position,
}) {
  const body = { projectId, name, category, color, showOnBoard }
  if (position !== undefined) body.position = position
  return readOne(await apiClient.post(PATH, body))
}

/** Updates a status definition. Needs project.update and If-Match. */
export async function updateStatusDefinition({
  id: statusId,
  changes,
  version,
}) {
  return readOne(
    await apiClient.patch(`${PATH}/${id(statusId)}`, changes, ifMatch(version)),
  )
}

/** Deletes (archives) a status definition, optionally migrating items via moveItemsTo. */
export async function deleteStatusDefinition({ id: statusId, moveItemsTo }) {
  const params = moveItemsTo ? { moveItemsTo } : undefined
  await apiClient.delete(`${PATH}/${id(statusId)}`, { params })
}

/** Reorders a status definition (board column order). Needs project.update and version. */
export async function moveStatusDefinition({ id: statusId, afterId, version }) {
  return readOne(
    await apiClient.post(`${PATH}/${id(statusId)}/move`, {
      afterId,
      version,
    }),
  )
}
