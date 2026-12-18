import { useState } from 'react'
import {
  editorFor,
  renderCell,
} from '@/modules/work-items/components/cells/cellRegistry'
import { coerceValue, valueOf } from '@/modules/work-items/model/fieldTypes'
import { isBlank } from '@/modules/work-items/model/fieldTypes/common'
import { detailsOf } from '@/modules/work-items/model/taskDetails'

/**
 * One value of the open task, shown and edited with the same display, editor
 * and validation as its grid column (the field-type registry), so the panel
 * and the grid cannot disagree. A field with `store: 'details'` lives in
 * `item.details`, any other in `item.values`. Nothing is kept here but "is the
 * editor open": the new value goes up through `onChange(fieldId, value)`.
 *
 * @param {object} props
 * @param {object} props.field
 * @param {object} props.item
 * @param {object} props.ctx The project's `{ fields, people, links }`.
 * @param {(fieldId: string, value: unknown) => void} props.onChange
 * @param {(error: string) => void} [props.onRejected]
 * @param {boolean} [props.fit] Size to the value instead of filling the row.
 * @param {import('react').ReactNode} [props.empty] Shown while the value is blank (default: "Set <name>").
 */
function FieldValue({
  field,
  item,
  ctx,
  onChange,
  onRejected,
  empty,
  fit = false,
}) {
  const [editing, setEditing] = useState(false)
  const stored =
    field.store === 'details'
      ? detailsOf(item)[field.id]
      : valueOf(item, field, ctx)
  function apply(value) {
    const result = coerceValue(field, value, ctx)
    if (result.error) onRejected?.(result.error)
    // an unchanged value is not a change (no needless update or activity entry)
    else if (JSON.stringify(result.value) !== JSON.stringify(stored)) {
      onChange(field.id, result.value)
    }
  }
  const commit = (next) => {
    setEditing(false)
    apply(next)
  }
  // displays that edit in place (Checkbox) report through the cell environment
  const env = {
    ctx,
    isEditable: () => true,
    onItemChange: ({ value }) => apply(value),
  }
  const editor = editorFor(field, env)
  const display = renderCell(field, { data: item, value: stored }, env)

  if (!editor) return <div className="min-h-8 py-1">{display}</div>
  if (editing) {
    return (
      <div className={fit ? 'min-h-8 w-40' : 'min-h-8'}>
        {editor({
          value: stored,
          data: item,
          label: `${field.label} for ${item.values[ctx.fields[0].id]}`,
          commit,
          cancel: () => setEditing(false),
        })}
      </div>
    )
  }
  return (
    <button
      type="button"
      aria-label={`Edit ${field.label}`}
      onClick={() => setEditing(true)}
      className={`min-h-8 rounded px-1 py-1 text-left hover:bg-page focus-visible:outline-2 focus-visible:outline-focus ${fit ? '' : 'w-full'}`}
    >
      {isBlank(stored) || (Array.isArray(stored) && stored.length === 0)
        ? (empty ?? (
            <span className="text-fg-muted">
              Set {field.label.toLowerCase()}
            </span>
          ))
        : display}
    </button>
  )
}

export default FieldValue
