import { useState } from 'react'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

// The Project List's small dialogs. Each reports its result through a callback
// and closes itself; none holds data beyond its own form fields.

const FIELD_TYPES = [
  ['text', 'Text'],
  ['number', 'Number'],
  ['date', 'Date'],
  ['checkbox', 'Checkbox'],
  ['tags', 'Tags'],
]

/** A one-field dialog (rename, add section). The caller remounts it per prompt. */
export function PromptDialog({ prompt, onClose }) {
  const [value, setValue] = useState(prompt?.initial ?? '')
  const submit = (event) => {
    event.preventDefault()
    const text = value.trim()
    if (!text) return
    prompt.onSubmit(text)
    onClose()
  }
  return (
    <Dialog
      open={Boolean(prompt)}
      onClose={onClose}
      title={prompt?.title ?? ''}
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label={prompt?.label ?? 'Name'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={120}
        />
        <DialogActions
          onCancel={onClose}
          submitLabel={prompt?.submitLabel ?? 'Save'}
          disabled={!value.trim()}
        />
      </form>
    </Dialog>
  )
}

export function AddTaskDialog({
  open,
  groups,
  defaultGroupId,
  onClose,
  onAdd,
}) {
  const [title, setTitle] = useState('')
  const [groupId, setGroupId] = useState(null)
  const chosen = groupId ?? defaultGroupId ?? groups[0]?.id ?? ''
  const close = () => {
    setTitle('')
    setGroupId(null)
    onClose()
  }
  return (
    <Dialog open={open} onClose={close} title="Add task">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!title.trim() || !chosen) return
          onAdd({ title: title.trim(), groupId: chosen })
          close()
        }}
      >
        <Input
          label="Task name"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={255}
        />
        <Select
          label="Section"
          value={chosen}
          onChange={(e) => setGroupId(e.target.value)}
        >
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </Select>
        <DialogActions
          onCancel={close}
          submitLabel="Add task"
          disabled={!title.trim() || !chosen}
        />
      </form>
    </Dialog>
  )
}

export function AddFieldDialog({ open, onClose, onAdd }) {
  const [label, setLabel] = useState('')
  const [type, setType] = useState('text')
  const close = () => {
    setLabel('')
    setType('text')
    onClose()
  }
  return (
    <Dialog
      open={open}
      onClose={close}
      title="Add custom field"
      description="The field becomes a column and is available on every task."
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!label.trim()) return
          onAdd({ label: label.trim(), type })
          close()
        }}
      >
        <Input
          label="Field name"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={60}
        />
        <Select
          label="Type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {FIELD_TYPES.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Select>
        <DialogActions
          onCancel={close}
          submitLabel="Add field"
          disabled={!label.trim()}
        />
      </form>
    </Dialog>
  )
}
