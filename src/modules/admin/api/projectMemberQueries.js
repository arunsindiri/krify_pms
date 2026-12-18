import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listRoles } from '@/modules/admin/api/adminApi'
import {
  addProjectMember,
  changeProjectMemberRole,
  listProjectMembers,
  removeProjectMember,
} from '@/modules/admin/api/projectMemberApi'
import { ADMIN_KEYS, useAdminMutation } from '@/modules/admin/api/queryHelpers'

/** One page of a project's members (cursor and page size in the key). */
export function useProjectMembers(
  projectId,
  { cursor, pageSize = 50, enabled = true } = {},
) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.projectMembers(projectId, { cursor, pageSize }),
    queryFn: ({ signal }) =>
      listProjectMembers(projectId, { cursor, limit: pageSize }, signal),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(projectId),
  })
  const members = useMemo(() => query.data?.items ?? [], [query.data])
  return { ...query, members, nextCursor: query.data?.nextCursor ?? null }
}

/** Project-scope roles from the Roles API, with their permissions: the only roles a project member may get. */
export function useProjectRoles({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.roles,
    queryFn: ({ signal }) => listRoles(signal),
    staleTime: 10 * 60 * 1000,
    enabled,
  })
  const roles = useMemo(
    () => (query.data?.items ?? []).filter((r) => r.scopeType === 'project'),
    [query.data],
  )
  return { ...query, roles }
}

const ROOTS = [ADMIN_KEYS.projectMembersRoot]
export const useAddProjectMember = () =>
  useAdminMutation(addProjectMember, ROOTS)
export const useChangeProjectMemberRole = () =>
  useAdminMutation(changeProjectMemberRole, ROOTS)
export const useRemoveProjectMember = () =>
  useAdminMutation(removeProjectMember, ROOTS)
