import { formulasUsing } from '@/modules/work-items/model/fieldTypes/formula'

// Changes to the list of columns, as pure functions: the screen's owner applies
// them to its state (today local state in the development preview; later API
// calls). The first column is the title and cannot be removed.

/** Appends a column. */
export const addField = (fields, field) => [...fields, field]

/** Renames a column or changes its configuration; the type never changes. */
export const updateField = (fields, fieldId, { label, config }) =>
  fields.map((f) =>
    f.id === fieldId
      ? {
          ...f,
          ...(label !== undefined ? { label: label.trim() } : {}),
          ...(config !== undefined ? { config } : {}),
        }
      : f,
  )

/** Columns that depend on this one: formulas using it and Extract columns reading it. */
export function dependentsOf(fieldId, fields) {
  const extracts = fields.filter(
    (f) => f.type === 'extract' && f.config?.sourceFieldId === fieldId,
  )
  return [...formulasUsing(fieldId, fields), ...extracts]
}

/**
 * Removes a column and its values from every task. Returns the new
 * `{ fields, items }`, or the inputs unchanged for the title column or an
 * unknown id.
 */
export function removeField(fields, items, fieldId) {
  if (fields[0]?.id === fieldId || !fields.some((f) => f.id === fieldId)) {
    return { fields, items }
  }
  return {
    fields: fields.filter((f) => f.id !== fieldId),
    items: items.map((item) => ({
      ...item,
      values: Object.fromEntries(
        Object.entries(item.values).filter(([key]) => key !== fieldId),
      ),
    })),
  }
}
