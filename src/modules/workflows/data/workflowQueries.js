// React Query hooks for workflows. The screens use only these; the data comes
// from the frontend fake database today (workflowDb.js) and will come from
// the backend once it exists, without changes here.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as db from '@/modules/workflows/data/workflowDb'

export const WORKFLOW_KEYS = {
  all: ['workflows'],
  list: () => ['workflows', 'list'],
  projects: () => ['workflows', 'projects'],
}

export function useWorkflowProjects() {
  return useQuery({
    queryKey: WORKFLOW_KEYS.projects(),
    queryFn: db.listProjects,
    staleTime: Infinity,
  })
}

export function useWorkflows() {
  return useQuery({ queryKey: WORKFLOW_KEYS.list(), queryFn: db.listWorkflows })
}

function useListMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: WORKFLOW_KEYS.list() }),
  })
}

/** Creates a workflow (no `id`) or updates one (`id` given). */
export function useSaveWorkflow(createdBy) {
  return useListMutation(({ id, ...input }) =>
    id ? db.updateWorkflow(id, input) : db.createWorkflow(input, createdBy),
  )
}

/** Activates or deactivates a workflow, showing the change at once. */
export function useToggleWorkflow() {
  const queryClient = useQueryClient()
  const key = WORKFLOW_KEYS.list()
  return useMutation({
    mutationFn: ({ id, active }) => db.updateWorkflow(id, { active }),
    onMutate: async ({ id, active }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData(key)
      queryClient.setQueryData(key, (list) =>
        list?.map((w) => (w.id === id ? { ...w, active } : w)),
      )
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

export function useDeleteWorkflow() {
  return useListMutation((id) => db.deleteWorkflow(id))
}

export function useResetWorkflows() {
  return useListMutation(() => db.resetWorkflows())
}

/** A user-safe message for a failed workflow request. */
export function describeWorkflowError(error) {
  return error instanceof db.WorkflowDbError
    ? error.message
    : 'Something went wrong. Please try again.'
}
