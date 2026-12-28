// FRONTEND-ONLY fake database for workflows. There is no backend yet, so this
// file plays its part: the functions are async and return copies, like an
// HTTP API would, so workflowQueries.js (and every screen) stay the same when
// these bodies are replaced with apiClient calls.
//
// The module ships no data. Under `vite`, the development sample
// (src/dev/workflows) is handed in through setWorkflowSampleData before the
// screens load. Workflows live in localStorage under STORAGE_KEY, so they
// survive a refresh; the first visit (or "Reset sample data") fills it from
// the sample. If storage is blocked or full, the data lives in memory until
// the page reloads. Nothing here runs a workflow.
import { newId } from '@/modules/workflows/model/workflowGraph'

export const STORAGE_KEY = 'krify.workflows.db.v1'

const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 200

let memory = null
let sample = { projects: [], tasks: [], buildWorkflows: () => [] }

/**
 * Hands the store its starting data: the projects Krify nodes can use (with
 * their sections and members), the tasks to choose from, and a function that builds the sample
 * workflows. Called once by development code before the screens load.
 * @param {{ projects: object[], tasks?: object[], buildWorkflows: () => object[] }} data
 */
export function setWorkflowSampleData({ projects, tasks, buildWorkflows }) {
  sample = {
    projects: projects ?? [],
    tasks: tasks ?? [],
    buildWorkflows: buildWorkflows ?? (() => []),
  }
  memory = null
}

/** Whether sample data was provided (development only). */
export const hasWorkflowSampleData = () => sample.projects.length > 0

const clone = (value) => JSON.parse(JSON.stringify(value))
const wait = () =>
  LATENCY_MS
    ? new Promise((resolve) => setTimeout(resolve, LATENCY_MS))
    : Promise.resolve()

export class WorkflowDbError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'WorkflowDbError'
    this.code = code
  }
}

function load() {
  if (memory) return memory
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && Array.isArray(parsed.workflows)) {
      memory = parsed
      return memory
    }
  } catch {
    // unreadable: start from the sample
  }
  memory = { version: 1, workflows: sample.buildWorkflows() }
  if (hasWorkflowSampleData()) save()
  return memory
}

function save() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory))
  } catch {
    // storage blocked or full: keep the in-memory copy
  }
}

function findIndex(id) {
  const index = load().workflows.findIndex((w) => w.id === id)
  if (index === -1) {
    throw new WorkflowDbError(
      'NOT_FOUND',
      'This workflow no longer exists. Refresh the list.',
    )
  }
  return index
}

const pick = ({ name, active, nodes, connections }) =>
  clone({ name, active: Boolean(active), nodes, connections })

/** Projects Krify nodes can work with, with their sections and members. */
export async function listProjects() {
  await wait()
  return clone(sample.projects)
}

/** Tasks whose name or ID contains `search`, for the task picker. */
export async function searchTasks({ search = '', projectId = '' } = {}) {
  await wait()
  const text = search.trim().toLowerCase()
  const tasks = sample.tasks.filter(
    (t) =>
      (!projectId || t.project.id === projectId) &&
      (t.name.toLowerCase().includes(text) ||
        t.id.toLowerCase().includes(text)),
  )
  return { tasks: clone(tasks), hasMore: false }
}

/** One task as the picker shows it, or null when it does not exist. */
export async function findTask(taskId) {
  await wait()
  return clone(sample.tasks.find((t) => t.id === taskId) ?? null)
}

/** Every workflow, most recently changed first. */
export async function listWorkflows() {
  await wait()
  return clone(load().workflows).sort((a, b) =>
    String(b.updatedAt).localeCompare(String(a.updatedAt)),
  )
}

/**
 * @param {{ name: string, active?: boolean, nodes: object[], connections: object[] }} input
 * @param {string} createdBy Display name of the author.
 */
export async function createWorkflow(input, createdBy) {
  await wait()
  const now = new Date().toISOString()
  const workflow = {
    id: newId('wf'),
    ...pick(input),
    createdBy: createdBy || 'You',
    createdAt: now,
    updatedAt: now,
  }
  load().workflows.push(workflow)
  save()
  return clone(workflow)
}

/** Updates a workflow's name, status, nodes and connections. */
export async function updateWorkflow(id, changes) {
  await wait()
  const index = findIndex(id)
  const current = memory.workflows[index]
  const workflow = {
    ...current,
    ...pick({ ...current, ...changes }),
    updatedAt: new Date().toISOString(),
  }
  memory.workflows[index] = workflow
  save()
  return clone(workflow)
}

export async function deleteWorkflow(id) {
  await wait()
  memory.workflows.splice(findIndex(id), 1)
  save()
}

/** Throws away every change and restores the sample workflows. */
export async function resetWorkflows() {
  await wait()
  memory = { version: 1, workflows: sample.buildWorkflows() }
  save()
  return clone(memory.workflows)
}

/** For tests: forget the cached copy so the next call reads storage again. */
export function __resetWorkflowDbCache() {
  memory = null
}
