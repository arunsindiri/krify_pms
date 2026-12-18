// Sorting and filtering across field types. Pure. What each type means lives in
// the registry (fieldTypes/index.js); this file only applies it.
import { getFieldType, valueOf } from '@/modules/work-items/model/fieldTypes'

export function getFieldValue(item, field) {
  return item.values[field.id]
}

/**
 * A comparable value for sorting an item by a field. The field type decides
 * (see fieldTypes/index.js); `ctx` is `{ fields, people, links }`, which
 * computed and people columns need.
 */
export function getSortValue(item, field, ctx = {}) {
  const type = getFieldType(field.type)
  return type.sortKey(valueOf(item, field, ctx), field, ctx)
}

export function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b))
}

/**
 * @param {object} filter { text?: string, equals?: Record<string, unknown> }
 *   `text` matches the first field (the title) case-insensitively; `equals`
 *   requires a field to equal a value (a tags field must contain it).
 */
export function isFilterActive(filter) {
  return Boolean(filter?.text) || Object.keys(filter?.equals ?? {}).length > 0
}

export function matchesFilter(item, filter, fields, ctx = { fields }) {
  if (filter.text) {
    const title = String(getFieldValue(item, fields[0]) ?? '').toLowerCase()
    if (!title.includes(filter.text.toLowerCase())) return false
  }
  for (const [fieldId, expected] of Object.entries(filter.equals ?? {})) {
    const field = fields.find((f) => f.id === fieldId)
    const value = field ? valueOf(item, field, ctx) : item.values[fieldId]
    const matches = field && getFieldType(field.type).matches
    const hit = matches
      ? matches(value, expected, field)
      : Array.isArray(value)
        ? value.includes(expected)
        : value === expected
    if (!hit) return false
  }
  return true
}
