import { useState } from 'react'
import { CornerDownRight, Plus } from 'lucide-react'

/**
 * Inline task/subtask creation row. Enter adds it and keeps the row open for
 * the next one; Escape or leaving the box empty closes it.
 */
function SubtaskCreateRow({ parentTitle, groupName, onCreate, onCancel }) {
  const [title, setTitle] = useState('')
  const isGroupTask = Boolean(groupName)
  const submit = () => {
    const name = title.trim()
    if (!name) return false
    onCreate(name)
    setTitle('')
    return true
  }
  return (
    <span className="flex items-center gap-2 py-1">
      {isGroupTask ? (
        <Plus className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
      ) : (
        <CornerDownRight
          className="size-4 shrink-0 text-fg-muted"
          aria-hidden="true"
        />
      )}
      <input
        autoFocus
        value={title}
        placeholder={
          isGroupTask ? 'Task name, then Enter' : 'Subtask name, then Enter'
        }
        aria-label={
          isGroupTask
            ? `New task in ${groupName}`
            : `New subtask of ${parentTitle}`
        }
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            submit()
          } else if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onCancel()
          }
        }}
        onBlur={() => {
          // leaving with text adds it; either way the row closes
          submit()
          onCancel()
        }}
        className="w-72 rounded-md border border-border-control bg-surface px-2 py-1 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-focus"
      />
    </span>
  )
}

export default SubtaskCreateRow
