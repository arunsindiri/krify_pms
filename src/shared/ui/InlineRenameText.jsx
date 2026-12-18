import { useRef, useState } from 'react'
import { Pencil } from 'lucide-react'

/**
 * Reusable inline-editable text control:
 * - Click to edit with auto-focus and text selection
 * - Enter or blur saves when changed; Escape cancels and restores original value
 * - Supports async `onSave` with saving state and inline validation/API error feedback
 */
function InlineRenameText({
  value,
  canEdit = true,
  onSave,
  label,
  title = 'Click to rename',
  maxLength = 255,
  showHoverIcon = false,
  displayClassName = '',
  inputClassName = '',
  emptyError = 'Name cannot be empty.',
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const cancelledRef = useRef(false)
  const committingRef = useRef(false)

  const startEdit = (event) => {
    event.stopPropagation()
    if (!canEdit || saving) return
    cancelledRef.current = false
    setError('')
    setDraft(value)
    setEditing(true)
  }

  const cancel = () => {
    cancelledRef.current = true
    setError('')
    setDraft(value)
    setEditing(false)
  }

  const commit = async (fromBlur = false) => {
    if (committingRef.current) return
    if (cancelledRef.current) {
      cancelledRef.current = false
      setEditing(false)
      return
    }
    const trimmed = draft.trim()
    if (!trimmed) {
      if (fromBlur) {
        cancel()
      } else {
        setError(emptyError)
      }
      return
    }
    if (trimmed === value) {
      setError('')
      setEditing(false)
      return
    }
    setError('')
    committingRef.current = true
    setSaving(true)
    try {
      await onSave?.(trimmed)
      setEditing(false)
    } catch (err) {
      setError(err?.message || 'Could not save name. Please try again.')
    } finally {
      committingRef.current = false
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <span className="inline-flex flex-col gap-1">
        <span className="inline-flex items-center gap-1.5">
          <input
            autoFocus
            data-grid-control=""
            disabled={saving}
            value={draft}
            maxLength={maxLength}
            aria-label={label}
            aria-busy={saving || undefined}
            aria-invalid={error ? 'true' : undefined}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              setDraft(event.target.value)
              if (error) setError('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.stopPropagation()
                commit(false)
              } else if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                cancel()
              }
            }}
            onBlur={() => commit(true)}
            onClick={(event) => event.stopPropagation()}
            className={
              inputClassName ||
              'rounded-md border border-brand bg-surface px-2 py-0.5 text-sm font-semibold text-fg focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60'
            }
          />
          {saving && (
            <span className="text-xs font-normal text-fg-muted">Saving…</span>
          )}
        </span>
        {error && (
          <span role="alert" className="text-xs font-normal text-danger">
            {error}
          </span>
        )}
      </span>
    )
  }

  if (!canEdit) {
    return <span className={displayClassName}>{value}</span>
  }

  return (
    <button
      type="button"
      data-grid-control=""
      title={title}
      onClick={startEdit}
      className={`group/rename inline-flex cursor-pointer items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-focus ${displayClassName}`}
    >
      <span>{value}</span>
      {showHoverIcon && (
        <Pencil
          className="size-3.5 shrink-0 text-fg-muted opacity-0 transition-opacity group-hover/rename:opacity-100 group-focus-visible/rename:opacity-100"
          aria-hidden="true"
        />
      )}
    </button>
  )
}

export default InlineRenameText
