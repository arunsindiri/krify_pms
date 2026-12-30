// How the date of a "Date & time" step is chosen. What is saved is always
// text: "today", a fixed date ("2027-01-15"), or data of an earlier step.
import { dataToken } from '@/modules/workflows/model/workflowGraph'

export const TODAY = 'today'

// The data that is a date: due dates, a schedule's day, a worked-out date.
function isDateField(node, path) {
  if (node.type === 'data.date') {
    const { operation, format } = node.config ?? {}
    // "Friday" or "15 Jan 2027" are for reading, not to calculate with
    return operation !== 'format' || !format || format === 'YYYY-MM-DD'
  }
  if (node.type === 'trigger.schedule') return path === 'date'
  return /(^|\.)(dueDate|startDate)$/.test(path)
}

/** The dates of earlier steps, closest first: { token, label }. */
export function dateSources(dataGroups) {
  return dataGroups.flatMap(({ node, fields }) =>
    fields
      .filter((f) => isDateField(node, f.path))
      .map((f) => ({
        token: dataToken(node.name, f.path),
        label: `${node.name}: ${f.label}`,
      })),
  )
}

/**
 * Which choice fits a saved value: 'today', 'date', 'step', 'custom'
 * (anything else, from before the choices), or null when it is empty.
 */
export function dateMode(value, sources) {
  const text = String(value ?? '').trim()
  if (!text) return null
  if (text.toLowerCase() === TODAY) return 'today'
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return 'date'
  return sources.some((s) => s.token === text) ? 'step' : 'custom'
}
