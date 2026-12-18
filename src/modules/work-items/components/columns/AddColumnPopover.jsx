import { useCallback, useMemo, useState } from 'react'
import { Columns3, LayoutGrid, Search, X } from 'lucide-react'
import { TypeBadge } from '@/modules/work-items/components/columns/columnTypeIcons'
import { CATALOGUE, FIELD_GROUPS } from '@/modules/work-items/model/fieldTypes'
import AnchoredPanel from '@/shared/ui/AnchoredPanel'

/**
 * The Add column menu: a title, a search box and the column types in groups
 * (Essentials, Super useful), each with a coloured icon, and a "More columns"
 * link to the column list. Choosing a type reports it; what happens next (the
 * setup dialog) is the caller's.
 *
 * @param {object} props
 * @param {() => Element | null} props.getAnchor The "+" button the menu hangs from.
 * @param {() => void} props.onClose
 * @param {(typeId: string) => void} props.onPick
 * @param {() => void} props.onMore Opens the full column list (Manage columns).
 */
function AddColumnPopover({ getAnchor, onClose, onPick, onMore }) {
  const [query, setQuery] = useState('')
  const stableAnchor = useCallback(() => getAnchor(), [getAnchor])
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FIELD_GROUPS.map((group) => ({
      ...group,
      types: CATALOGUE.filter(
        (t) =>
          t.group === group.id &&
          (!q || `${t.label} ${t.description}`.toLowerCase().includes(q)),
      ),
    })).filter((group) => group.types.length > 0)
  }, [query])

  return (
    <AnchoredPanel
      label="Add column"
      getAnchor={stableAnchor}
      align="end"
      onClose={onClose}
      className="w-[min(22.5rem,calc(100vw-1rem))] rounded-xl p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Columns3 className="size-4 text-brand" aria-hidden="true" />
          Add Column
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="rounded p-1 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="relative mb-3">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          autoFocus
          aria-label="Search column types"
          placeholder="Search or describe a column..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-9 w-full rounded-lg border border-brand bg-surface py-1 pr-3 pl-9 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
      </div>
      <div className="max-h-[min(24rem,calc(100vh-14rem))] overflow-y-auto">
        {groups.length === 0 && (
          <p className="px-2 py-3 text-fg-muted">
            No column type matches “{query}”.
          </p>
        )}
        {groups.map((group) => (
          <section key={group.id} aria-label={group.label} className="mb-2">
            <h3 className="mb-1 text-xs font-medium text-fg-muted">
              {group.label}
            </h3>
            <ul className="grid grid-cols-2 gap-x-2">
              {group.types.map((type) => (
                <li key={type.id}>
                  <button
                    type="button"
                    title={type.description}
                    onClick={() => onPick(type.id)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-1 py-2 text-left text-sm text-fg hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <TypeBadge typeId={type.id} />
                    <span className="truncate">{type.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-1 border-t border-border pt-3 text-center">
        <button
          type="button"
          onClick={onMore}
          className="inline-flex items-center gap-2 rounded px-2 py-1 text-sm font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-focus"
        >
          <LayoutGrid className="size-4" aria-hidden="true" />
          More columns
        </button>
      </div>
    </AnchoredPanel>
  )
}

export default AddColumnPopover
