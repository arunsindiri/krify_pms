import { useId, useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { GROUPS, NODE_TYPES } from '@/modules/workflows/model/nodeCatalog'
import NodeIcon from '@/modules/workflows/components/NodeIcon'
import { toneOf } from '@/modules/workflows/components/nodeIcons'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/**
 * The side panel that adds a node: a search box and the node types by group,
 * like n8n's nodes panel.
 * @param {object} props
 * @param {'trigger'|'step'|'any'} props.mode Triggers only, everything but
 *   triggers, or everything.
 * @param {string} [props.subtitle] What the new node is added after.
 * @param {(type: string) => void} props.onPick
 * @param {() => void} props.onClose
 */
function NodePicker({ mode, subtitle, onPick, onClose }) {
  const [query, setQuery] = useState('')
  const titleId = useId()
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GROUPS.filter((g) =>
      mode === 'trigger'
        ? g.id === 'trigger'
        : mode === 'step'
          ? g.id !== 'trigger'
          : true,
    )
      .map((g) => ({
        ...g,
        types: NODE_TYPES.filter(
          (t) =>
            t.group === g.id &&
            (!q ||
              t.label.toLowerCase().includes(q) ||
              t.description.toLowerCase().includes(q)),
        ),
      }))
      .filter((g) => g.types.length)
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
            <p className="px-2 pb-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">
              {group.label}
            </p>
            <ul>
              {group.types.map((t) => {
                return (
                  <li key={t.type}>
                    <button
                      type="button"
                      onClick={() => onPick(t.type)}
                      className={`flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-page ${FOCUS}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${toneOf(t.group)}`}
                      >
                        <NodeIcon type={t.type} className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-fg">
                          {t.label}
                        </span>
                        <span className="block text-xs text-fg-muted">
                          {t.description}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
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
