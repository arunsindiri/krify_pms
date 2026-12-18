import { useCallback, useRef, useState } from 'react'
import AnchoredPanel from '@/shared/ui/AnchoredPanel'
import Button from '@/shared/ui/Button'

/**
 * The frame of a cell editor that needs more room than a cell: the cell shows
 * `display` and a panel opens beside it with the editor's controls
 * (`children(draft, setDraft)`). Done, Enter in a field, or a click outside
 * commits the draft through `coerce` (the model's validation): an error stays
 * in the panel and the draft is kept; Escape cancels. The grid only ever
 * receives a valid value.
 *
 * @param {object} props
 * @param {string} props.label Accessible name of the panel.
 * @param {import('react').ReactNode} [props.display] What the cell shows meanwhile.
 * @param {unknown} props.initial The draft to start from.
 * @param {(draft: unknown) => { value?: unknown, error?: string }} props.coerce
 * @param {(value: unknown) => void} props.commit The grid's commit.
 * @param {() => void} props.cancel The grid's cancel.
 * @param {(draft: unknown, setDraft: (next: unknown) => void, done: () => void) => import('react').ReactNode} props.children
 * @param {string} [props.note] Small print under the controls.
 */
function PopoverEditor({
  label,
  display,
  initial,
  coerce,
  commit,
  cancel,
  children,
  note,
}) {
  const anchorRef = useRef(null)
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const getAnchor = useCallback(() => anchorRef.current, [])

  const tryCommit = (value = draft) => {
    const result = coerce(value)
    if (result.error) {
      setError(result.error)
      return
    }
    commit(result.value)
  }
  const update = (next) => {
    setDraft(next)
    setError('')
  }

  return (
    <>
      <span ref={anchorRef} className="block min-h-6 truncate">
        {display}
      </span>
      <AnchoredPanel
        label={label}
        getAnchor={getAnchor}
        onClose={(reason) => (reason === 'escape' ? cancel() : tryCommit())}
        className="w-72 p-3"
      >
        <div className="space-y-3">
          {children(draft, update, tryCommit)}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {note && <p className="text-xs text-fg-muted">{note}</p>}
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={cancel}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => tryCommit()}>
              Done
            </Button>
          </div>
        </div>
      </AnchoredPanel>
    </>
  )
}

export default PopoverEditor
