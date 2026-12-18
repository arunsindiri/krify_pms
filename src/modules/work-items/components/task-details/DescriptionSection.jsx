import { useState } from 'react'
import Button from '@/shared/ui/Button'
import Textarea from '@/shared/ui/Textarea'

/** The description: plain text under a divider until clicked, then a box with Save and Cancel. */
function DescriptionSection({ value, onSave }) {
  const [draft, setDraft] = useState(null)
  if (draft === null) {
    return (
      <button
        type="button"
        aria-label="Edit description"
        onClick={() => setDraft(value)}
        className="min-h-12 w-full max-w-3xl rounded-lg text-left text-sm leading-6 whitespace-pre-wrap text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
      >
        {value || <span className="text-fg-muted">Add a description…</span>}
      </button>
    )
  }
  return (
    <div className="space-y-2">
      <Textarea
        autoFocus
        aria-label="Description"
        rows={5}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setDraft(null)
        }}
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => {
            onSave(draft.trim())
            setDraft(null)
          }}
        >
          Save
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setDraft(null)}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

export default DescriptionSection
