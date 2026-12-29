// React Query hooks for workflows. The screens use only these. The data comes
// from the automation backend when VITE_AUTOMATION_API_URL is set
// (automationApi.js), otherwise from the browser's sample store
// (workflowDb.js: the GitHub Pages demo, where nothing runs).
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import * as api from '@/modules/workflows/data/automationApi'
import * as db from '@/modules/workflows/data/workflowDb'
import { env } from '@/shared/config/env'

/** Whether workflows are saved in, and run by, the automation backend. */
export const usesAutomationBackend = Boolean(env.automationApiUrl)
const source = usesAutomationBackend ? api : db

export const WORKFLOW_KEYS = {
  all: ['workflows'],
  list: () => ['workflows', 'list'],
  projects: () => ['workflows', 'projects'],
  tasks: (query) => ['workflows', 'tasks', query],
  task: (taskId) => ['workflows', 'task', taskId],
  runs: (workflowId) => ['workflows', 'runs', workflowId],
  run: (workflowId, runId) => ['workflows', 'runs', workflowId, runId],
}

export function useWorkflowProjects() {
  return useQuery({
    queryKey: WORKFLOW_KEYS.projects(),
    queryFn: source.listProjects,
    staleTime: Infinity,
  })
}

/** Tasks to choose from; the last list stays while the next one loads. */
export function useTaskSearch({ search, projectId }) {
  return useQuery({
    queryKey: WORKFLOW_KEYS.tasks({ search, projectId }),
    queryFn: () => source.searchTasks({ search, projectId }),
    placeholderData: keepPreviousData,
  })
}

/** The task with this ID: null when there is none. */
export function useTask(taskId) {
  return useQuery({
    queryKey: WORKFLOW_KEYS.task(taskId),
    queryFn: () => source.findTask(taskId),
    enabled: Boolean(taskId),
  })
}

export function useWorkflows() {
  return useQuery({
    queryKey: WORKFLOW_KEYS.list(),
    queryFn: source.listWorkflows,
  })
}

function useListMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: WORKFLOW_KEYS.list() }),
  })
}

/**
 * Creates a workflow (no `id`) or updates one (`id` given, with the
 * `version` it was read at, so a change by someone else is not overwritten).
 */
export function useSaveWorkflow(createdBy) {
  return useListMutation(({ id, version, ...input }) =>
    id
      ? source.updateWorkflow(id, input, version)
      : source.createWorkflow(input, createdBy),
  )
}

/** Activates or deactivates a workflow, showing the change at once. */
export function useToggleWorkflow() {
  const queryClient = useQueryClient()
  const key = WORKFLOW_KEYS.list()
  return useMutation({
    mutationFn: ({ id, active, version }) =>
      source.updateWorkflow(id, { active }, version),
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
  return useListMutation((id) => source.deleteWorkflow(id))
}

/** Sample store only: throws every change away. */
export function useResetWorkflows() {
  return useListMutation(() => db.resetWorkflows())
}

// ── Runs (automation backend only) ──────────────────────────────────────

const UNFINISHED = new Set(['queued', 'running', 'waiting'])
/** Whether a run can still change (the worker has not finished it). */
export const isRunOpen = (run) => UNFINISHED.has(run?.status)

// Queued, running, or paused with its wait over (it goes on any moment).
const isMoving = (run) =>
  run?.status === 'queued' ||
  run?.status === 'running' ||
  (run?.status === 'waiting' &&
    Boolean(run.resumeAt) &&
    new Date(run.resumeAt) <= new Date())

/** The latest runs of a workflow; refreshes while one is unfinished. */
export function useWorkflowRuns(workflowId) {
  return useQuery({
    queryKey: WORKFLOW_KEYS.runs(workflowId),
    queryFn: () => api.listRuns(workflowId),
    enabled: usesAutomationBackend && Boolean(workflowId),
    refetchInterval: (query) =>
      query.state.data?.some(isMoving) ? 1000 : false,
  })
}

/** One run with its steps; refreshes until the worker has finished it. */
export function useWorkflowRun(workflowId, runId) {
  return useQuery({
    queryKey: WORKFLOW_KEYS.run(workflowId, runId),
    queryFn: () => api.getRun(workflowId, runId),
    enabled: usesAutomationBackend && Boolean(workflowId && runId),
    refetchInterval: (query) => {
      const run = query.state.data
      if (isMoving(run)) return 1000
      // a paused run: look again now and then for when it goes on
      return run?.status === 'waiting' ? 15000 : false
    },
  })
}

function useRunMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (run) => {
      queryClient.setQueryData(WORKFLOW_KEYS.run(run.workflowId, run.id), run)
      queryClient.invalidateQueries({
        queryKey: WORKFLOW_KEYS.runs(run.workflowId),
      })
      // "Last run" of the workflow list
      queryClient.invalidateQueries({ queryKey: WORKFLOW_KEYS.list() })
    },
  })
}

/** Runs a saved workflow now, with sample trigger data. */
export function useStartRun() {
  return useRunMutation(({ workflowId, data }) =>
    api.startRun(workflowId, data),
  )
}

export function useCancelRun() {
  return useRunMutation(({ workflowId, runId }) =>
    api.cancelRun(workflowId, runId),
  )
}

/** Approves or rejects an "Ask for approval" step. */
export function useDecideStep() {
  return useRunMutation(({ workflowId, runId, sequence, approved }) =>
    api.decideStep(workflowId, runId, sequence, approved),
  )
}

export function useRetryRun() {
  return useRunMutation(({ workflowId, runId }) =>
    api.retryRun(workflowId, runId),
  )
}

/** A user-safe message for a failed workflow request. */
export function describeWorkflowError(error) {
  return error instanceof db.WorkflowDbError ||
    error instanceof api.AutomationApiError
    ? error.message
    : 'Something went wrong. Please try again.'
}
