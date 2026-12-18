import { useState } from 'react'
import { ChevronRight, Link2, X } from 'lucide-react'
import DependenciesDialog from '@/modules/work-items/components/task-details/DependenciesDialog'
import {
  DEPENDENCY_TYPES,
  linksOf,
} from '@/modules/work-items/model/taskDependencies'

const typeLabel = (id) => DEPENDENCY_TYPES.find((t) => t.id === id)?.label ?? id

/**
 * The "Relate items or add dependencies" row (Figma) that opens the Add
 * Dependencies modal, with the task's current links listed above it ("Blocked
 * by" or "Blocking", the other task, the link type; each can be removed or
 * opened).
 *
 * @param {object} props
 * @param {object} props.item
 * @param {object[]} props.items
 * @param {object[]} props.groups
 * @param {string} props.titleFieldId
 * @param {{ open: Function, applyLinks: Function }} props.actions
 */
function DependenciesSection({ item, items, groups, titleFieldId, actions }) {
  const [open, setOpen] = useState(false)
  const links = linksOf(items, item.id)
  const nameOf = (other) => String(other.values[titleFieldId] ?? '')
  const without = (otherId) =>
    links
      .filter((l) => l.other.id !== otherId)
      .map((l) => ({ otherId: l.other.id, relation: l.relation, type: l.type }))
  return (
    <section aria-label="Dependencies" className="space-y-2">
      {links.length > 0 && (
        <ul className="space-y-1">
          {links.map((link) => (
            <li
              key={`${link.relation}-${link.other.id}`}
              className="flex items-center gap-2 text-sm"
            >
              <span className="w-20 shrink-0 text-xs text-fg-muted">
                {link.relation === 'blocked-by' ? 'Blocked by' : 'Blocking'}
              </span>
              <button
                type="button"
                onClick={() => actions.open(link.other.id)}
                className="truncate rounded text-left hover:underline focus-visible:outline-2 focus-visible:outline-focus"
              >
                {nameOf(link.other)}
              </button>
              <span className="shrink-0 text-xs text-fg-muted">
                {typeLabel(link.type)}
              </span>
              <button
                type="button"
                aria-label={`Remove dependency on ${nameOf(link.other)}`}
                onClick={() => actions.applyLinks(without(link.other.id))}
                className="ml-auto rounded p-0.5 text-fg-muted hover:text-danger focus-visible:outline-2 focus-visible:outline-focus"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-page px-4 text-left text-sm font-semibold text-fg hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Link2 className="size-4 text-fg-muted" aria-hidden="true" />
        Relate items or add dependencies
        <ChevronRight
          className="ml-auto size-4 text-fg-muted"
          aria-hidden="true"
        />
      </button>
      {open && (
        <DependenciesDialog
          item={item}
          items={items}
          groups={groups}
          titleFieldId={titleFieldId}
          onApply={(selected) => {
            actions.applyLinks(selected)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  )
}

export default DependenciesSection
