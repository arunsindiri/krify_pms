// The data the Home dashboard (a space's Overview, Figma node 132:624) shows,
// and the small pure rules around it. This shape is the contract between the
// screen and whatever supplies it: a development fixture today, API hooks when
// the backend has dashboard endpoints (it has none yet). A provisional UI
// shape, NOT a backend contract.
//
// @typedef {object} HomeData
// @property {{ id: string, title: string, kind: 'done'|'task'|'review'|'meeting', completed?: boolean, when: string }[]} recent
// @property {{ id: string, title: string, date: string }[]} docs
// @property {{ id: string, title: string, icon: 'design'|'tracker'|'drive'|'notes' }[]} bookmarks
// @property {HomeProject[]} projects
// @property {{ id: string, label: string, icon: string, used: number, total: number }[]} resources
// @property {{ total: number, onTime: number, atRisk: number, delayed: number }} health
// @property {{ label: string, value: number }[]} workload
//
// @typedef {object} HomeProject
// @property {string} id
// @property {string} name
// @property {string} category   e.g. "Product"
// @property {string} area        e.g. "Fleet Management"
// @property {{ name: string }} owner
// @property {'on-time'|'at-risk'|'delayed'} status
// @property {number} progress    0 to 100
// @property {string} dueDate     YYYY-MM-DD
// @property {'low'|'medium'|'high'|'urgent'} priority

export const PROJECT_STATUSES = Object.freeze([
  { id: 'on-time', label: 'On Time', variant: 'success' },
  { id: 'at-risk', label: 'At Risk', variant: 'warning' },
  { id: 'delayed', label: 'Delayed', variant: 'danger' },
])

export const PROJECT_PRIORITIES = Object.freeze([
  { id: 'urgent', label: 'Urgent', variant: 'danger' },
  { id: 'high', label: 'High', variant: 'danger' },
  { id: 'medium', label: 'Medium', variant: 'warning' },
  { id: 'low', label: 'Low', variant: 'success' },
])

/** "Good morning", "Good afternoon" or "Good evening" for an hour (0-23). */
export function greetingFor(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/**
 * The projects that pass the filters: `status` and `priority` are lists of ids
 * (empty or missing = no restriction on that field).
 * @param {HomeProject[]} projects
 * @param {{ status?: string[], priority?: string[] }} [filters]
 */
export function filterProjects(projects, { status = [], priority = [] } = {}) {
  return projects.filter(
    (p) =>
      (status.length === 0 || status.includes(p.status)) &&
      (priority.length === 0 || priority.includes(p.priority)),
  )
}

/** A whole-number percentage of `part` in `total` (0 when there is no total). */
export const percentOf = (part, total) =>
  total > 0 ? Math.round((part / total) * 100) : 0

/** Whether the dashboard has nothing to show at all. */
export const isHomeEmpty = (data) =>
  !data ||
  (data.recent.length === 0 &&
    data.docs.length === 0 &&
    data.bookmarks.length === 0 &&
    data.projects.length === 0 &&
    data.resources.length === 0 &&
    data.health.total === 0 &&
    data.workload.length === 0)

/** What the dashboard shows until the backend has dashboard endpoints: nothing, never invented data. */
export const NO_HOME_DATA = Object.freeze({
  recent: [],
  docs: [],
  bookmarks: [],
  projects: [],
  resources: [],
  health: { total: 0, onTime: 0, atRisk: 0, delayed: 0 },
  workload: [],
})
