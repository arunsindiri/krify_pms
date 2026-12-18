import {
  MAX_PAGE_SIZE,
  ifMatch,
  readList,
  readOne,
} from '@/modules/admin/api/http'
import { apiClient } from '@/shared/lib/api/apiClient'

const TEAM_PATHS = Object.freeze({
  TEAMS: '/v1/teams',
})

/**
 * One page of teams (GET /v1/teams). Needs org.teams.read.
 * Supports cursor pagination, name search (`filter[name][contains]`), and leadId filter.
 */
export async function listTeams(
  { search, leadId, cursor, limit = 50, fields } = {},
  signal,
) {
  const params = { limit, sort: 'name' }
  if (search) params['filter[name][contains]'] = search
  if (leadId) params['filter[leadId][eq]'] = leadId
  if (cursor) params.cursor = cursor
  if (fields) params.fields = fields
  return readList(await apiClient.get(TEAM_PATHS.TEAMS, { params, signal }))
}

/** Team summary counts from one lightweight fields=id,leadId request. */
export async function getTeamSummary(signal) {
  const { items, hasMore } = await listTeams(
    { limit: MAX_PAGE_SIZE, fields: 'id,leadId' },
    signal,
  )
  let withLead = 0
  let withoutLead = 0
  for (const team of items) {
    if (team.leadId) withLead += 1
    else withoutLead += 1
  }
  return {
    total: items.length,
    withLead,
    withoutLead,
    capped: hasMore,
  }
}

/** One team (GET /v1/teams/{id}). Needs org.teams.read. */
export async function getTeam(id, signal) {
  return readOne(
    await apiClient.get(`${TEAM_PATHS.TEAMS}/${encodeURIComponent(id)}`, {
      signal,
    }),
  )
}

/** Creates a team (POST /v1/teams). Needs org.teams.manage. */
export async function createTeam({ name, leadId }) {
  const body = { name }
  if (leadId !== undefined) body.leadId = leadId
  return readOne(await apiClient.post(TEAM_PATHS.TEAMS, body))
}

/** Updates a team (PATCH /v1/teams/{id}). Needs org.teams.manage and If-Match. */
export async function updateTeam({ id, name, leadId, version }) {
  const body = {}
  if (name !== undefined) body.name = name
  if (leadId !== undefined) body.leadId = leadId
  return readOne(
    await apiClient.patch(
      `${TEAM_PATHS.TEAMS}/${encodeURIComponent(id)}`,
      body,
      ifMatch(version),
    ),
  )
}

/** Deletes a team and its memberships (DELETE /v1/teams/{id}). Needs org.teams.manage. */
export async function deleteTeam({ id }) {
  await apiClient.delete(`${TEAM_PATHS.TEAMS}/${encodeURIComponent(id)}`)
}

/** One page of team members (GET /v1/teams/{teamId}/members). Needs org.teams.read. */
export async function listTeamMembers(
  teamId,
  { cursor, limit = 50, userIds } = {},
  signal,
) {
  const params = { limit }
  if (cursor) params.cursor = cursor
  if (userIds?.length) params['filter[userId][in]'] = userIds.join(',')
  return readList(
    await apiClient.get(
      `${TEAM_PATHS.TEAMS}/${encodeURIComponent(teamId)}/members`,
      { params, signal },
    ),
  )
}

/** Adds a member to a team (POST /v1/teams/{teamId}/members). Needs org.teams.manage or team lead. */
export async function addTeamMember({ teamId, userId }) {
  return readOne(
    await apiClient.post(
      `${TEAM_PATHS.TEAMS}/${encodeURIComponent(teamId)}/members`,
      { userId },
    ),
  )
}

/** Removes a member from a team (DELETE /v1/teams/{teamId}/members/{userId}). Needs org.teams.manage or team lead. */
export async function removeTeamMember({ teamId, userId }) {
  await apiClient.delete(
    `${TEAM_PATHS.TEAMS}/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`,
  )
}
