import { useState } from 'react'
import {
  createField,
  getFieldType,
} from '@/modules/work-items/model/fieldTypes'
import { dependentsOf } from '@/modules/work-items/model/fieldMutations'

/**
 * What is open in the column tools (the Add column menu, the setup dialog, the
 * manage list, a header menu, a delete confirmation) and what each action does
 * to the project's columns. State and logic only; ColumnManagerOverlays draws
 * it. The columns themselves belong to the caller (`onAddField`,
 * `onUpdateField`, `onDeleteField`), so nothing is stored here.
 *
 * @param {object} args
 * @param {object[]} args.fields
 * @param {object} args.view TaskGrid view (sorting, columnState).
 * @param {(next: object) => void} args.onViewChange
 * @param {(field: object) => void} args.onAddField A complete new column (stable id).
 * @param {(fieldId: string, changes: { label?: string, config?: object }) => void} args.onUpdateField
 * @param {(fieldId: string) => void} args.onDeleteField
 * @param {(text: string) => void} args.onNotice
 */
export function useColumnManager({
  fields,
  view,
  onViewChange,
  onAddField,
  onUpdateField,
  onDeleteField,
  onNotice,
}) {
  const [picker, setPicker] = useState(false)
  const [dialog, setDialog] = useState(null) // { typeId, field | null, key }
  const [managing, setManaging] = useState(false)
  const [menu, setMenu] = useState(null) // { position, field }
  const [confirm, setConfirm] = useState(null)

  const setVisible = (field, visible) =>
    onViewChange({
      ...view,
      columnState: {
        ...view.columnState,
        visibility: { ...view.columnState.visibility, [field.id]: visible },
      },
    })

  const askDelete = (field) => {
    const users = dependentsOf(field.id, fields)
    setConfirm({
      title: 'Delete column?',
      description:
        `“${field.label}” and its values on every task and subtask will be deleted.` +
        (users.length
          ? ` These columns use it and will stop working: ${users.map((f) => f.label).join(', ')}.`
          : ''),
      confirmLabel: 'Delete column',
      danger: true,
      onConfirm: () => {
        onDeleteField(field.id)
        onNotice(`Deleted column “${field.label}”.`)
      },
    })
  }

  return {
    picker,
    dialog,
    managing,
    menu,
    confirm,
    closePicker: () => setPicker(false),
    closeDialog: () => setDialog(null),
    closeManage: () => setManaging(false),
    closeMenu: () => setMenu(null),
    closeConfirm: () => setConfirm(null),
    openAddColumn: () => setPicker(true),
    openManage: () => setManaging(true),
    pickType: (typeId) => {
      setPicker(false)
      setDialog({ typeId, field: null, key: `new-${typeId}-${Date.now()}` })
    },
    editColumn: (field) =>
      setDialog({ typeId: field.type, field, key: `edit-${field.id}` }),
    askDelete,
    toggleVisible: (field) =>
      setVisible(field, view.columnState.visibility[field.id] === false),
    hide: (field) => setVisible(field, false),
    sortBy: (field, direction) =>
      onViewChange({ ...view, sorting: { columnId: field.id, direction } }),
    canSort: (field) => {
      const type = getFieldType(field.type)
      return field.sortable !== false && !type.backendRequired
    },
    /** Header context menu: opens the column's menu at the pointer. */
    onColumnContextMenu: (fieldId, event) => {
      const field = fields.find((f) => f.id === fieldId)
      if (!field) return
      event.preventDefault()
      setMenu({ position: { x: event.clientX, y: event.clientY }, field })
    },
    submitDialog: ({ label, config }) => {
      if (dialog.field) {
        onUpdateField(dialog.field.id, { label, config })
        onNotice(`Saved column “${label}”.`)
      } else {
        onAddField(createField({ type: dialog.typeId, label, config }))
        onNotice(`Added column “${label}”.`)
      }
      setDialog(null)
    },
  }
}
