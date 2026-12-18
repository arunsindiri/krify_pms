import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { normalizeTag } from '@/modules/work-items/model/taskDetails'

// Tag colors, cycled by position (Figma: purple and blue chips).
const TONES = [
  'bg-purple-50 text-purple-700',
  'bg-brand-subtle text-brand',
  'bg-success-subtle text-success',
  'bg-warning-subtle text-warning',
]

/** The task's tags as chips: remove with the cross, add with the plus. */
function TagsField({ tags, onChange }) {
  const [draft, setDraft] = useState(null) // null = not adding
  function commit() {
    const tag = normalizeTag(draft)
    setDraft(null)
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.map((tag, index) => (
        <span
          key={tag}
          className={`group inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-sm font-medium ${TONES[index % TONES.length]}`}
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove tag ${tag}`}
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            className="rounded-full opacity-0 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-70"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </span>
      ))}
      {draft === null ? (
        <button
          type="button"
          aria-label="Add tag"
          onClick={() => setDraft('')}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm text-fg-muted hover:bg-page hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          {tags.length === 0 && 'Add tag'}
        </button>
      ) : (
        <input
          autoFocus
          aria-label="New tag"
          placeholder="#tag"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') setDraft(null)
          }}
          className="w-28 rounded-full border border-border-control px-3 py-0.5 text-sm focus-visible:outline-2 focus-visible:outline-focus"
        />
      )}
    </div>
  )
}

export default TagsField
