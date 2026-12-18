import { useState } from 'react'
import { ColumnConfigEditor } from '@/modules/work-items/components/columns/columnConfigEditors'
import { TypeIcon } from '@/modules/work-items/components/columns/columnTypeIcons'
import {
  createField,
  getFieldType,
  validateFieldDefinition,
} from '@/modules/work-items/model/fieldTypes'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'

/**
 * Creates a column of a chosen type (`field` is null) or edits one (rename and
 * configuration; the type never changes). Validation is the model's
 * (`validateFieldDefinition`): the name must be unique and the configuration
 * valid for the type. `onSubmit({ label, config })` reports the result.
 *
 * Mount it with a key per opening so its form starts fresh.
 *
 * @param {object} props
 * @param {string} props.typeId
 * @param {object | null} props.field The column being edited.
 * @param {object[]} props.fields All columns of the project.
 * @param {object[]} [props.links] Connectable projects (development fixtures).
 * @param {() => void} props.onClose
 * @param {(result: { label: string, config: object }) => void} props.onSubmit
 */
function ColumnDialog({
  typeId,
  field,
  fields,
  links = [],
  onClose,
  onSubmit,
}) {
  const type = getFieldType(typeId)
  const [label, setLabel] = useState(field?.label ?? '')
  const [config, setConfig] = useState(
    () => field?.config ?? type.defaultConfig(),
  )
  const [errors, setErrors] = useState({})

  function submit(event) {
    event.preventDefault()
    const draft = field
      ? { ...field, label, config }
      : { ...createField({ type: typeId, label: label || ' ', config }), label }
    const found = validateFieldDefinition(draft, fields)
    setErrors(found)
    if (Object.keys(found).length === 0)
      onSubmit({ label: label.trim(), config })
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={field ? `Edit ${type.label} column` : `Add ${type.label} column`}
      description={type.description}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="flex items-center gap-2 text-sm text-fg-secondary">
          <TypeIcon typeId={typeId} className="size-4 text-brand" />{' '}
          {type.label}
        </div>
        <Input
          label="Column name"
          autoFocus
          value={label}
          maxLength={60}
          error={errors.label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <ColumnConfigEditor
          typeId={typeId}
          config={config}
          onChange={setConfig}
          fields={fields}
          links={links}
          field={field}
        />
        {errors.config && (
          <ul
            role="alert"
            className="list-disc space-y-0.5 pl-5 text-sm text-danger"
          >
            {errors.config.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
        <DialogActions
          onCancel={onClose}
          submitLabel={field ? 'Save column' : 'Add column'}
        />
      </form>
    </Dialog>
  )
}

export default ColumnDialog
