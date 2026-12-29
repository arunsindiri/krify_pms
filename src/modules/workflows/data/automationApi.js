// The automation backend's API (krify-automation): workflows, their runs and
// the projects Krify nodes can use. Used instead of the browser's sample
// store (workflowDb.js) when VITE_AUTOMATION_API_URL is set; the functions
// answer in the same shapes, so the screens work with either.
//
// The automation backend is its own service, apart from the main Krify API,
// so it has its own Axios instance. Sign-in is not connected yet: the
// backend runs with its development user.
import axios from 'axios'
import { env } from '@/shared/config/env'

const PAGE_SIZE = 200

const http = axios.create({
  baseURL: env.automationApiUrl || undefined,
  timeout: 15000,
})

/** An error from the automation API, with a message people can read. */
export class AutomationApiError extends Error {
  constructor(code, message, { status, details } = {}) {
    super(message)
    this.name = 'AutomationApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

// Messages for the errors a person can act on; the backend's own message
// for the rest (it is written for people too).
const MESSAGES = {
  VERSION_CONFLICT:
    'Someone else changed this workflow. Close it and open it again to see their changes.',
  WORKFLOW_NOT_FOUND: 'This workflow no longer exists. Refresh the list.',
  RUN_NOT_FOUND: 'This run no longer exists.',
}

function toError(err) {
  const body = err?.response?.data?.error
  if (body?.code) {
    return new AutomationApiError(
      body.code,
      MESSAGES[body.code] ?? body.message,
      { status: err.response.status, details: body.details },
    )
  }
  if (err?.response?.status >= 500 || !err?.response) {
    return new AutomationApiError(
      'UNAVAILABLE',
      'The automation service is not reachable. Check that it is running, then try again.',
    )
  }
  return new AutomationApiError(
    'REQUEST_FAILED',
    'Something went wrong. Please try again.',
  )
}

async function call(config) {
  try {
    const res = await http.request(config)
    return res.data
  } catch (err) {
    throw toError(err)
  }
}

const versionHeader = (version) =>
  version === undefined ? {} : { 'If-Match': `"${version}"` }

// What the API sends but the screens do not keep in a workflow.
function toWorkflow(fromApi) {
  const workflow = { ...fromApi }
  delete workflow.issues
  return workflow
}

/** Projects Krify nodes can work with, with their sections and members. */
export async function listProjects() {
  return (await call({ url: '/projects' })).data
}

/**
 * Tasks whose name or ID contains `search`, for the task picker.
 * @returns {Promise<{ tasks: object[], hasMore: boolean }>}
 */
export async function searchTasks({ search = '', projectId = '' } = {}) {
  const body = await call({
    url: '/tasks',
    params: {
      ...(search ? { search } : {}),
      ...(projectId ? { projectId } : {}),
    },
  })
  return { tasks: body.data, hasMore: body.page.hasMore }
}

/** One task as the picker shows it, or null when it does not exist. */
export async function findTask(taskId) {
  try {
    return (await call({ url: `/tasks/${encodeURIComponent(taskId)}` })).data
  } catch (err) {
    if (err.code === 'TASK_NOT_FOUND') return null
    throw err
  }
}

/** Every workflow, most recently changed first (all pages). */
export async function listWorkflows() {
  const all = []
  let cursor
  do {
    const body = await call({
      url: '/workflows',
      params: { limit: PAGE_SIZE, ...(cursor ? { cursor } : {}) },
    })
    all.push(...body.data.map(toWorkflow))
    cursor = body.page.hasMore ? body.page.nextCursor : null
  } while (cursor)
  return all
}

/** @param {{ name: string, active?: boolean, nodes: object[], connections: object[] }} input */
export async function createWorkflow({ name, active, nodes, connections }) {
  const body = await call({
    method: 'POST',
    url: '/workflows',
    data: { name, active: Boolean(active), nodes, connections },
  })
  return toWorkflow(body.data)
}

/**
 * Changes a workflow. `version` is the one it was read at: the backend
 * refuses the change if someone saved in between.
 */
export async function updateWorkflow(id, changes, version) {
  const data = {}
  for (const key of ['name', 'active', 'nodes', 'connections']) {
    if (changes[key] !== undefined) data[key] = changes[key]
  }
  const body = await call({
    method: 'PATCH',
    url: `/workflows/${encodeURIComponent(id)}`,
    data,
    headers: versionHeader(version),
  })
  return toWorkflow(body.data)
}

export async function deleteWorkflow(id) {
  await call({ method: 'DELETE', url: `/workflows/${encodeURIComponent(id)}` })
}

// ── Runs ────────────────────────────────────────────────────────────────

const runsUrl = (workflowId) =>
  `/workflows/${encodeURIComponent(workflowId)}/runs`

/** Queues a run with sample trigger data (or `data`); answers the run. */
export async function startRun(workflowId, data) {
  const body = await call({
    method: 'POST',
    url: runsUrl(workflowId),
    data: data ? { data } : {},
  })
  return body.data
}

/** One run with every step. */
export async function getRun(workflowId, runId) {
  return (
    await call({
      url: `${runsUrl(workflowId)}/${encodeURIComponent(runId)}`,
    })
  ).data
}

/** The latest runs of a workflow, newest first, without their steps. */
export async function listRuns(workflowId, { limit = 30 } = {}) {
  return (await call({ url: runsUrl(workflowId), params: { limit } })).data
}

export async function cancelRun(workflowId, runId) {
  return (
    await call({
      method: 'POST',
      url: `${runsUrl(workflowId)}/${encodeURIComponent(runId)}/cancel`,
    })
  ).data
}

/** Answers an "Ask for approval" step (`sequence`) of a paused run. */
export async function decideStep(workflowId, runId, sequence, approved) {
  return (
    await call({
      method: 'POST',
      url: `${runsUrl(workflowId)}/${encodeURIComponent(runId)}/steps/${sequence}/decision`,
      data: { approved },
    })
  ).data
}

export async function retryRun(workflowId, runId) {
  return (
    await call({
      method: 'POST',
      url: `${runsUrl(workflowId)}/${encodeURIComponent(runId)}/retry`,
    })
  ).data
}
