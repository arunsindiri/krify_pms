import { useId, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

/**
 * A titled block of the Task Details panel (Figma: chevron, bold title, count
 * chip). The chevron collapses it; `size="lg"` is the larger title of the main
 * sections (Subtasks, Checklists).
 */
function Section({ title, count, size = 'md', defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = useId()
  const Icon = open ? ChevronDown : ChevronRight
  return (
    <section className="space-y-3">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen(!open)}
          className={`flex items-center gap-2 rounded font-semibold text-fg focus-visible:outline-2 focus-visible:outline-focus ${size === 'lg' ? 'text-base' : 'text-sm'}`}
        >
          <Icon className="size-4 text-fg-muted" aria-hidden="true" />
          {title}
          {count != null && (
            <span className="rounded-md bg-page px-1.5 py-0.5 text-xs font-medium text-fg-secondary">
              {count}
            </span>
          )}
        </button>
      </h3>
      <div id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  )
}

export default Section
