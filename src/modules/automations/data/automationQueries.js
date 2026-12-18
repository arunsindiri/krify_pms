// React Query hooks for automations. The screens use only these; the data
// comes from the frontend fake database today (automationDb.js) and will come
// from the backend once it exists, without changes here.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as db from '@/modules/automations/data/automationDb'

export const AUTOMATION_KEYS = {
  all: ['automations'],
  rules: () => ['automations', 'rules'],
  projects: () => ['automations', 'projects'],
}

export function useAutomationProjects() {
  return useQuery({
    queryKey: AUTOMATION_KEYS.projects(),
    queryFn: db.listProjects,
    staleTime: Infinity,
  })
}

export function useAutomations() {
  return useQuery({
    queryKey: AUTOMATION_KEYS.rules(),
    queryFn: db.listAutomations,
  })
}

function useRulesMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: AUTOMATION_KEYS.rules() }),
  })
}

/** Creates a rule (no `id`) or updates one (`id` given). */
export function useSaveAutomation(createdBy) {
  return useRulesMutation(({ id, ...input }) =>
    id ? db.updateAutomation(id, input) : db.createAutomation(input, createdBy),
  )
}

/** Turns a rule on or off, showing the change before the save completes. */
export function useToggleAutomation() {
  const queryClient = useQueryClient()
  const key = AUTOMATION_KEYS.rules()
  return useMutation({
    mutationFn: ({ id, enabled }) => db.updateAutomation(id, { enabled }),
    onMutate: async ({ id, enabled }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData(key)
      queryClient.setQueryData(key, (rules) =>
        rules?.map((r) => (r.id === id ? { ...r, enabled } : r)),
      )
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

export function useDeleteAutomation() {
  return useRulesMutation((id) => db.deleteAutomation(id))
}

export function useResetAutomations() {
  return useRulesMutation(() => db.resetAutomations())
}

/** A user-safe message for a failed automation request. */
export function describeAutomationError(error) {
  return error instanceof db.AutomationDbError
    ? error.message
    : 'Something went wrong. Please try again.'
}
