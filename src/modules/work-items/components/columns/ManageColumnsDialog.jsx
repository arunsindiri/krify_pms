import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import { TypeIcon } from '@/modules/work-items/components/columns/columnTypeIcons'
import { getFieldType } from '@/modules/work-items/model/fieldTypes'
import Button from '@/shared/ui/Button'
import Dialog from '@/shared/ui/Dialog'

/**
 * Every column with its type, and the actions that do not need the grid header:
 * edit, hide or show, and delete (not for the first, title column). A keyboard
 * and screen-reader path to what the header menu also offers.
 *
 * @param {object} props
 * @param {object[]} props.fields
 * @param {Record<string, boolean>} props.visibility Column id to visible (missing means visible).
 * @param {() => void} props.onClose
 * @param {(field: object) => void} props.onEdit
 * @param {(field: object) => void} props.onToggleVisible
 * @param {(field: object) => void} props.onDelete
 */
function ManageColumnsDialog({
  fields,
  visibility,
  onClose,
  onEdit,
  onToggleVisible,
  onDelete,
  onManageStatuses,
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      title="Manage columns"
      description="Rename, configure, hide or delete columns. Drag headers to reorder and their edges to resize."
    >
      <ul className="max-h-96 space-y-1 overflow-auto">
        {fields.map((field, index) => {
          const visible = visibility[field.id] !== false
          return (
            <li
              key={field.id}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2"
            >
              <TypeIcon
                typeId={field.type}
                className="size-4 shrink-0 text-brand"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-fg">
                  {field.label}
                </span>
                <span className="block text-xs text-fg-muted">
                  {getFieldType(field.type).label}
                </span>
              </span>
              {index > 0 && (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`Edit ${field.label}`}
                    onClick={() =>
                      field.type === 'status' && onManageStatuses
                        ? onManageStatuses()
                        : onEdit(field)
                    }
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`${visible ? 'Hide' : 'Show'} ${field.label}`}
                    aria-pressed={!visible}
                    onClick={() => onToggleVisible(field)}
                  >
                    {visible ? (
                      <Eye className="size-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`Delete ${field.label}`}
                    onClick={() => onDelete(field)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-2">
        {onManageStatuses ? (
          <Button variant="secondary" onClick={onManageStatuses}>
            Manage statuses
          </Button>
        ) : (
          <span />
        )}
        <Button onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  )
}

export default ManageColumnsDialog
