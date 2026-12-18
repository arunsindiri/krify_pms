import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createProjectGroup,
  deleteProjectGroup,
  listProjectGroups,
  moveProjectGroup,
  updateProjectGroup,
} from '@/modules/admin/api/projectGroupApi'
import {
  createStatusDefinition,
  deleteStatusDefinition,
  listStatusDefinitions,
  moveStatusDefinition,
  updateStatusDefinition,
} from '@/modules/admin/api/statusDefinitionApi'
import { ADMIN_KEYS } from '@/modules/admin/api/queryHelpers'

function useProjectConfigMutation(mutationFn, keysFor) {
  const queryClient = useQueryClient()
  const invalidate = (variables) =>
    Promise.all(
      keysFor(variables).map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  return useMutation({
    mutationFn,
    onSuccess: (_data, variables) => invalidate(variables),
    onError: (_err, variables) => invalidate(variables),
  })
}

/** Project groups (sections), sorted by sortOrder. */
export function useProjectGroups(projectId, { enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.projectGroups(projectId),
    queryFn: ({ signal }) => listProjectGroups(projectId, signal),
    enabled: enabled && Boolean(projectId),
  })
  const groups = useMemo(() => {
    const items = query.data?.items ?? []
    return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [query.data])
  return { ...query, groups }
}

export const useCreateProjectGroup = () =>
  useProjectConfigMutation(createProjectGroup, ({ projectId }) => [
    ADMIN_KEYS.projectGroups(projectId),
    ADMIN_KEYS.project(projectId),
  ])

export const useUpdateProjectGroup = () =>
  useProjectConfigMutation(updateProjectGroup, ({ projectId }) => [
    ADMIN_KEYS.projectGroups(projectId),
    ADMIN_KEYS.project(projectId),
  ])

export const useDeleteProjectGroup = () =>
  useProjectConfigMutation(deleteProjectGroup, ({ projectId }) => [
    ADMIN_KEYS.projectGroups(projectId),
    ADMIN_KEYS.project(projectId),
  ])

export const useMoveProjectGroup = () =>
  useProjectConfigMutation(moveProjectGroup, ({ projectId }) => [
    ADMIN_KEYS.projectGroups(projectId),
    ADMIN_KEYS.project(projectId),
  ])

/** Project status definitions, sorted by sortOrder. */
export function useStatusDefinitions(projectId, { enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.projectStatuses(projectId),
    queryFn: ({ signal }) => listStatusDefinitions(projectId, signal),
    enabled: enabled && Boolean(projectId),
  })
  const statuses = useMemo(() => {
    const items = query.data?.items ?? []
    return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [query.data])
  return { ...query, statuses }
}

export const useCreateStatusDefinition = () =>
  useProjectConfigMutation(createStatusDefinition, ({ projectId }) => [
    ADMIN_KEYS.projectStatuses(projectId),
    ADMIN_KEYS.project(projectId),
  ])

export const useUpdateStatusDefinition = () =>
  useProjectConfigMutation(updateStatusDefinition, ({ projectId }) => [
    ...(projectId
      ? [ADMIN_KEYS.projectStatuses(projectId), ADMIN_KEYS.project(projectId)]
      : [ADMIN_KEYS.projectsRoot]),
  ])

export const useDeleteStatusDefinition = () =>
  useProjectConfigMutation(deleteStatusDefinition, ({ projectId }) => [
    ...(projectId
      ? [ADMIN_KEYS.projectStatuses(projectId), ADMIN_KEYS.project(projectId)]
      : [ADMIN_KEYS.projectsRoot]),
  ])

export const useMoveStatusDefinition = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: moveStatusDefinition,
    onMutate: async ({ id, projectId, afterId }) => {
      if (!projectId) return {}
      const key = ADMIN_KEYS.projectStatuses(projectId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData(key)
      if (previous?.items) {
        const sorted = [...previous.items].sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
        )
        const moving = sorted.find((s) => s.id === id)
        if (moving) {
          const rest = sorted.filter((s) => s.id !== id)
          const insertAt =
            afterId == null
              ? 0
              : Math.max(0, rest.findIndex((s) => s.id === afterId) + 1)
          const reordered = [
            ...rest.slice(0, insertAt),
            moving,
            ...rest.slice(insertAt),
          ].map((s, idx) => ({ ...s, sortOrder: (idx + 1) * 1024 }))
          queryClient.setQueryData(key, { ...previous, items: reordered })
        }
      }
      return { previous, key }
    },
    onError: (_err, variables, context) => {
      if (context?.previous && context?.key) {
        queryClient.setQueryData(context.key, context.previous)
      }
      if (variables?.projectId) {
        queryClient.invalidateQueries({
          queryKey: ADMIN_KEYS.projectStatuses(variables.projectId),
        })
        queryClient.invalidateQueries({
          queryKey: ADMIN_KEYS.project(variables.projectId),
        })
      }
    },
    onSuccess: (_data, variables) => {
      if (variables?.projectId) {
        queryClient.invalidateQueries({
          queryKey: ADMIN_KEYS.projectStatuses(variables.projectId),
        })
        queryClient.invalidateQueries({
          queryKey: ADMIN_KEYS.project(variables.projectId),
        })
      }
    },
  })
}
