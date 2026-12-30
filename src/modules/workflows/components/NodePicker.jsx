import { useId, useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { SIDEBAR_GROUPS } from '@/modules/workflows/components/sidebarItems'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

function SidebarItem({ item, onPick }) {
  const ready = Boolean(item.type)
  const Icon = item.icon
  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => onPick(item.type, item.preset)}
      className={`flex w-full items-center gap-3 rounded-lg px-2 py-0.5 text-left ${ready ? 'hover:bg-page' : 'cursor-not-allowed'} ${FOCUS}`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${ready ? 'bg-brand-subtle text-brand' : 'bg-page text-fg-muted'}`}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block text-sm leading-tight font-medium ${ready ? 'text-fg' : 'text-fg-muted'}`}
        >
          {item.label}
        </span>
        <span className="block text-xs leading-tight text-fg-muted">
          {item.description}
        </span>
      </span>
      {!ready && (
        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-xs text-fg-muted">
          Coming soon
        </span>
      )}
    </button>
  )
}

/**
 * The side panel that adds a node: a search box and the items by category.
 * Items that are not built yet are grey and cannot be chosen.
 * @param {object} props
 * @param {'trigger'|'step'|'any'} props.mode Triggers only, everything but
 *   triggers, or everything.
 * @param {string} [props.subtitle] What the new node is added after.
 * @param {(type: string, preset?: object) => void} props.onPick
 * @param {() => void} props.onClose
 */
function NodePicker({ mode, subtitle, onPick, onClose }) {
  const [query, setQuery] = useState('')
  const titleId = useId()
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SIDEBAR_GROUPS.filter((g) =>
      mode === 'trigger'
        ? g.id === 'trigger'
        : mode === 'step'
          ? g.id !== 'trigger'
          : true,
    )
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) =>
            !q ||
            item.label.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.items.length)
  }, [mode, query])

  const title =
    mode === 'trigger' ? 'What triggers this workflow?' : 'What happens next?'

  return (
    <section aria-labelledby={titleId} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs text-fg-muted">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          aria-label="Close node list"
          onClick={onClose}
          className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-page hover:text-fg ${FOCUS}`}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="px-4 pt-3">
        <label className="relative block">
          <span className="sr-only">Search nodes</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
          />
          <input
            type="search"
            role="searchbox"
            aria-label="Search nodes"
            placeholder="Search nodes…"
            // the panel opens because the user asked to add a node
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`h-9 w-full rounded-lg border border-border-control bg-surface pr-3 pl-9 text-sm placeholder:text-fg-muted ${FOCUS}`}
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {groups.map((group) => (
          <div
            key={group.id}
            role="group"
            aria-label={group.label}
            className="mb-3"
          >
            <p className="px-2 pb-1 text-xs font-semibold tracking-wide text-fg-secondary uppercase">
              {group.label}
            </p>
            <ul>
              {group.items.map((item) => (
                <li key={item.label}>
                  <SidebarItem item={item} onPick={onPick} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!groups.length && (
          <p className="px-2 py-6 text-center text-sm text-fg-muted">
            No nodes match “{query.trim()}”.
          </p>
        )}
      </div>
    </section>
  )
}

export default NodePicker
