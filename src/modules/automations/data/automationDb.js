// FRONTEND-ONLY fake database for automations. There is no backend yet, so
// this file plays its part: the functions are async and return copies, like
// an HTTP API would, so automationQueries.js (and every screen) stay the same
// when these bodies are replaced with apiClient calls.
//
// The module ships no data. Under `vite`, the development sample
// (src/dev/automations) is handed in through setAutomationSampleData before
// the screens load; a production build has no projects and no rules until the
// backend exists. Rules live in localStorage under STORAGE_KEY, so they
// survive a refresh. The first visit (or "Reset sample data") fills it from
// the sample. If storage is blocked or full, the data lives in memory until
// the page reloads. Nothing here runs a rule: triggers and actions are only
// stored.
import { newId } from '@/modules/automations/model/automationCatalog'

export const STORAGE_KEY = 'krify.automations.db.v1'

// A short delay makes loading and saving states visible while testing the UI;
// unit tests run without it.
const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 200

let memory = null
let sample = { projects: [], buildRules: () => [] }

/**
 * Hands the store its starting data: the projects rules can target (with
 * their sections and members) and a function that builds the starting rules.
 * Called once by development code before the screens load.
 * @param {{ projects: object[], buildRules: () => object[] }} data
 */
export function setAutomationSampleData({ projects, buildRules }) {
  sample = { projects: projects ?? [], buildRules: buildRules ?? (() => []) }
  memory = null
}

/** Whether sample data was provided (development only). */
export const hasAutomationSampleData = () => sample.projects.length > 0

const clone = (value) => JSON.parse(JSON.stringify(value))
const wait = () =>
  LATENCY_MS
    ? new Promise((resolve) => setTimeout(resolve, LATENCY_MS))
    : Promise.resolve()

export class AutomationDbError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'AutomationDbError'
    this.code = code
  }
}

function load() {
  if (memory) return memory
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && Array.isArray(parsed.rules)) {
      memory = parsed
      return memory
    }
  } catch {
    // unreadable: start from the sample
  }
  memory = { version: 1, rules: sample.buildRules() }
  // without sample data nothing is stored until the first change
  if (hasAutomationSampleData()) save()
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
  const index = load().rules.findIndex((r) => r.id === id)
  if (index === -1) {
    throw new AutomationDbError(
      'NOT_FOUND',
      'This automation no longer exists. Refresh the list.',
    )
  }
  return index
}

function assertProject(projectId) {
  if (!sample.projects.some((p) => p.id === projectId)) {
    throw new AutomationDbError(
      'INVALID_PROJECT',
      'Choose a project for this automation.',
    )
  }
}

/** Projects that can hold automations, with their sections and members. */
export async function listProjects() {
  await wait()
  return clone(sample.projects)
}

/** Every rule, newest first. */
export async function listAutomations() {
  await wait()
  return clone(load().rules).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
}

/**
 * @param {{ name: string, projectId: string, enabled?: boolean, trigger: object, actions: object[] }} input
 * @param {string} createdBy Display name of the author.
 */
export async function createAutomation(input, createdBy) {
  await wait()
  assertProject(input.projectId)
  const now = new Date().toISOString()
  const rule = {
    id: newId('rule'),
    projectId: input.projectId,
    name: input.name,
    enabled: input.enabled ?? true,
    trigger: clone(input.trigger),
    actions: clone(input.actions),
    createdBy: createdBy || 'You',
    createdAt: now,
    updatedAt: now,
    runCount: 0,
    lastRunAt: null,
  }
  load().rules.push(rule)
  save()
  return clone(rule)
}

/** Updates the given fields of a rule (id, author and statistics are kept). */
export async function updateAutomation(id, changes) {
  await wait()
  const index = findIndex(id)
  if ('projectId' in changes) assertProject(changes.projectId)
  const {
    id: _id,
    createdBy: _by,
    createdAt: _at,
    runCount: _rc,
    lastRunAt: _lr,
    ...rest
  } = changes
  const rule = {
    ...memory.rules[index],
    ...clone(rest),
    updatedAt: new Date().toISOString(),
  }
  memory.rules[index] = rule
  save()
  return clone(rule)
}

export async function deleteAutomation(id) {
  await wait()
  memory.rules.splice(findIndex(id), 1)
  save()
}

/** Throws away every change and restores the sample rules. */
export async function resetAutomations() {
  await wait()
  memory = { version: 1, rules: sample.buildRules() }
  save()
  return clone(memory.rules)
}

/** For tests: forget the cached copy so the next call reads storage again. */
export function __resetAutomationDbCache() {
  memory = null
}
