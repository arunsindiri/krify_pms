import { useEffect, useMemo, useRef, useState } from 'react'
import { FolderKanban, Search } from 'lucide-react'
import AnchoredPanel from '@/shared/ui/AnchoredPanel'

/**
 * The first step of creating an automation: which project it watches. Opens
 * under the "Create automation" button; picking a project calls
 * `onPick(projectId)`, and the workflow editor opens for it.
 */
function ProjectPickerPopover({ getAnchor, projects, onPick, onClose }) {
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return projects
    return projects.filter((p) =>
      `${p.name} ${p.space ?? ''}`.toLowerCase().includes(needle),
    )
  }, [projects, query])

  return (
    <AnchoredPanel
      getAnchor={getAnchor}
      onClose={onClose}
      label="Choose project to watch"
      align="end"
      className="w-80 p-3"
    >
      <p className="px-1 pb-2 font-semibold text-fg">Choose project to watch</p>
      <label className="relative block">
        <Search
          aria-hidden="true"
          className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
        />
        <input
          ref={inputRef}
          type="search"
          aria-label="Find a project"
          placeholder="Add a project by name"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-10 w-full rounded-lg border border-border-control bg-surface pr-3 pl-9 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
      </label>
      <p className="mt-3 px-1 text-xs font-medium text-fg-muted">Projects</p>
      {matches.length ? (
        <ul className="mt-1 max-h-64 overflow-y-auto">
          {matches.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onPick(p.id)}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-fg hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus"
              >
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-brand">
                  <FolderKanban aria-hidden="true" className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                {p.space && (
                  <span className="text-xs text-fg-muted">{p.space}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-1 py-3 text-fg-muted">No project matches.</p>
      )}
    </AnchoredPanel>
  )
}

export default ProjectPickerPopover
