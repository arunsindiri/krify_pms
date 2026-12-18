import {
  editorFor,
  renderCell,
} from '@/modules/work-items/components/cells/cellRegistry'
import TaskTitleCell from '@/modules/work-items/components/TaskTitleCell'
import { getFieldType } from '@/modules/work-items/model/fieldTypes'

/**
 * DataGrid column definitions for a list of fields. A column is editable when
 * its field is (default) and the caller supplies `onItemChange`. What each type
 * shows and how it is edited is in cells/cellRegistry.jsx; what it means is in
 * model/fieldTypes.
 *
 * @param {object[]} fields
 * @param {object} options
 * @param {(change: object) => void} [options.onItemChange]
 * @param {(item: object, field: object) => boolean} [options.isItemEditable]
 * @param {{ fields: object[], people?: object[], links?: object[] }} options.ctx
 *   The project's columns, members and linkable records.
 * @param {object} [options.titleActions] Open, complete and add-subtask actions
 *   of the name column (see TaskTitleCell); without them it is a plain cell.
 */
export function buildTaskColumns(
  fields,
  { onItemChange, isItemEditable, ctx, titleActions },
) {
  const env = {
    onItemChange,
    isEditable: isItemEditable ?? (() => true),
    ctx,
  }
  return fields.map((field, index) => {
    const type = getFieldType(field.type)
    return {
      id: field.id,
      header: field.label,
      width: field.width ?? (index === 0 ? 320 : 150),
      sortable: field.sortable !== false && !type.backendRequired,
      pinned: index === 0,
      accessor: (item) => item.values[field.id],
      cell: (context) =>
        index === 0 && titleActions ? (
          <TaskTitleCell
            item={context.data}
            title={String(context.value ?? '')}
            actions={titleActions}
          >
            {renderCell(field, context, env)}
          </TaskTitleCell>
        ) : (
          renderCell(field, context, env)
        ),
      editor: editorFor(field, env),
    }
  })
}
