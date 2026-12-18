import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  addTeamMember,
  createTeam,
  deleteTeam,
  getTeam,
  getTeamSummary,
  listTeamMembers,
  listTeams,
  removeTeamMember,
  updateTeam,
} from '@/modules/admin/api/teamApi'
import { ADMIN_KEYS, useAdminMutation } from '@/modules/admin/api/queryHelpers'

/** Paginated, searchable list of teams (GET /v1/teams). */
export function useTeams(
  { search = '', leadId = '', cursor, pageSize = 50 } = {},
  { enabled = true } = {},
) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.teams({ search, leadId, cursor, pageSize }),
    queryFn: ({ signal }) =>
      listTeams({ search, leadId, cursor, limit: pageSize }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
  const teams = useMemo(() => query.data?.items ?? [], [query.data])
  return {
    ...query,
    teams,
    nextCursor: query.data?.nextCursor ?? null,
    hasMore: Boolean(query.data?.hasMore),
  }
}

/** Summary counts for the Teams page StatCards. */
export function useTeamSummary({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: [...ADMIN_KEYS.teamsRoot, 'summary'],
    queryFn: ({ signal }) => getTeamSummary(signal),
    enabled,
  })
  return { ...query, summary: query.data }
}

/** Single team details (GET /v1/teams/{id}). */
export function useTeam(teamId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ADMIN_KEYS.team(teamId),
    queryFn: ({ signal }) => getTeam(teamId, signal),
    enabled: enabled && Boolean(teamId),
  })
}

/** Paginated members of a team (GET /v1/teams/{teamId}/members). */
export function useTeamMembers(
  teamId,
  { cursor, pageSize = 25 } = {},
  { enabled = true } = {},
) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.teamMembers(teamId, { cursor, pageSize }),
    queryFn: ({ signal }) =>
      listTeamMembers(teamId, { cursor, limit: pageSize }, signal),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(teamId),
  })
  const members = useMemo(() => query.data?.items ?? [], [query.data])
  return {
    ...query,
    members,
    nextCursor: query.data?.nextCursor ?? null,
    hasMore: Boolean(query.data?.hasMore),
  }
}

export const useCreateTeam = () =>
  useAdminMutation(createTeam, [ADMIN_KEYS.teamsRoot])

export const useUpdateTeam = () =>
  useAdminMutation(updateTeam, [ADMIN_KEYS.teamsRoot])

export const useDeleteTeam = () =>
  useAdminMutation(deleteTeam, [
    ADMIN_KEYS.teamsRoot,
    ADMIN_KEYS.teamMembersRoot,
  ])

export const useAddTeamMember = () =>
  useAdminMutation(addTeamMember, [
    ADMIN_KEYS.teamMembersRoot,
    ADMIN_KEYS.teamsRoot,
  ])

export const useRemoveTeamMember = () =>
  useAdminMutation(removeTeamMember, [
    ADMIN_KEYS.teamMembersRoot,
    ADMIN_KEYS.teamsRoot,
  ])
