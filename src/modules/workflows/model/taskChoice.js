// How a step's Task setting is chosen. What is saved is always text: a task
// ID ("TSK-1005"), or data of an earlier step that is a task ID.
import { dataToken } from '@/modules/workflows/model/workflowGraph'

// The data that is a task ID, and how the choice reads after the step's name.
const TASK_ID_PATHS = {
  'task.id': '',
  'subtask.id': 'the new subtask',
  'tasks[0].id': 'the first task found',
}

export const usesData = (value) => /\{\{.*\}\}/.test(String(value ?? ''))

/** The tasks of earlier steps, closest first: { token, label }. */
export function taskSources(dataGroups) {
  return dataGroups.flatMap(({ node, fields }) =>
    fields
      .filter((f) => Object.hasOwn(TASK_ID_PATHS, f.path))
      .map((f) => ({
        token: dataToken(node.name, f.path),
        label: [node.name, TASK_ID_PATHS[f.path]].filter(Boolean).join(': '),
      })),
  )
}

/**
 * Which way of choosing fits a saved value: 'step' (the task of an earlier
 * step), 'task' (one task) or 'custom' (anything else).
 */
export function taskMode(value, sources) {
  const text = String(value ?? '').trim()
  if (!text) return sources.length ? 'step' : 'task'
  if (sources.some((s) => s.token === text)) return 'step'
  return usesData(text) ? 'custom' : 'task'
}

// Steps whose data can be anything, so it may well hold a task ID.
const OPEN_DATA = new Set([
  'trigger.webhook',
  'data.http',
  'data.set',
  'data.date',
  'data.code',
])

/**
 * The data a value uses when it is known not to be a task ID, such as who
 * started the workflow: { node, label }. Null when it is one, or may be.
 */
export function notATask(value, dataGroups) {
  const text = String(value ?? '').trim()
  for (const { node, fields } of dataGroups) {
    if (OPEN_DATA.has(node.type)) continue
    const field = fields.find((f) => dataToken(node.name, f.path) === text)
    if (field && !Object.hasOwn(TASK_ID_PATHS, field.path))
      return { node: node.name, label: field.label }
  }
  return null
}
