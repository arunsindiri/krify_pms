// The Board view (Figma 318:2658): the project's tasks as cards in one column
// per status. Pure. The status column is the project's first Status column;
// a task with no status goes to a "No status" column that exists only while
// something is in it. Only top-level tasks are cards (subtasks live in their
// task's details).
import { compareValues, getSortValue, matchesFilter } from './fields'
import { optionsOf } from './fieldTypes/common'

/** The column the board groups by: the first Status column, or undefined. */
export const boardField = (fields) => fields.find((f) => f.type === 'status')

export const NO_STATUS = '__none__'

/**
 * @param {object} args
 * @param {object[]} args.items
 * @param {object[]} args.fields
 * @param {{ sorting?: object | null, filter?: object }} [args.view]
 * @param {{ fields: object[], people?: object[], links?: object[] }} [args.ctx]
 * @returns {{ field: object, columns: { id: string, label: string, color: string, items: object[] }[] } | null}
 */
export function buildBoard({ items, fields, view = {}, ctx = { fields } }) {
  const field = boardField(fields)
  if (!field) return null
  const { sorting = null, filter = {} } = view
  const sortField = sorting && fields.find((f) => f.id === sorting.columnId)
  const factor = sorting?.direction === 'desc' ? -1 : 1
  let cards = items.filter(
    (item) => !item.parentId && matchesFilter(item, filter, fields, ctx),
  )
  if (sortField) {
    cards = [...cards].sort(
      (a, b) =>
        factor *
        compareValues(
          getSortValue(a, sortField, ctx),
          getSortValue(b, sortField, ctx),
        ),
    )
  }
  const boardOptions = optionsOf(field).filter((o) => o.showOnBoard !== false)
  const known = new Set(boardOptions.map((o) => o.value))
  const columns = boardOptions.map((option) => ({
    id: option.value,
    label: option.label,
    color: option.color ?? 'gray',
    items: cards.filter((card) => card.values[field.id] === option.value),
  }))
  const loose = cards.filter((card) => !known.has(card.values[field.id]))
  if (loose.length > 0) {
    columns.unshift({
      id: NO_STATUS,
      label: 'No status',
      color: 'gray',
      items: loose,
    })
  }
  return { field, columns }
}

/** The status value a card gets when dropped in a column ('' clears it). */
export const columnValue = (columnId) =>
  columnId === NO_STATUS ? '' : columnId
