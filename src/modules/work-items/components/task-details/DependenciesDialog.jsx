import { useState } from 'react'
import { ChevronDown, Link2, Search } from 'lucide-react'
import {
  DEPENDENCY_TYPES,
  RELATIONS,
  canLink,
  linksOf,
} from '@/modules/work-items/model/taskDependencies'
import { getDescendantIds } from '@/modules/work-items/model/hierarchy'
import { ancestorsOf } from '@/modules/work-items/model/taskDetails'
import Button from '@/shared/ui/Button'
import Dialog from '@/shared/ui/Dialog'

const DEFAULTS = { relation: 'blocked-by', type: 'FS' }

// A compact native select (Figma: a small bordered pill with a chevron).
function PillSelect({ label, value, onChange, options, disabled }) {
  return (
    <span className="relative inline-flex">
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full appearance-none rounded-lg border border-border bg-surface pr-7 pl-3 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-focus"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-fg-muted"
        aria-hidden="true"
      />
    </span>
  )
}

/**
 * The Add Dependencies modal (Figma "Add Dependencies"): a search box, the
 * project's tasks grouped by section, and for each task a checkbox, whether it
 * is "Blocked by" or "Blocking" this task, and the link type (FS, SS, FF).
 * It starts from the task's current links; "Add Dependencies" reports the
 * whole selection (`onApply`), so unticking a task removes its link. Options
 * that would make a loop are disabled.
 *
 * @param {object} props
 * @param {object} props.item The open task.
 * @param {object[]} props.items
 * @param {object[]} props.groups
 * @param {string} props.titleFieldId
 * @param {(selected: { otherId: string, relation: string, type: string }[]) => void} props.onApply
 * @param {() => void} props.onClose
 */
function DependenciesDialog({
  item,
  items,
  groups,
  titleFieldId,
  onApply,
  onClose,
}) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(() =>
    Object.fromEntries(
      linksOf(items, item.id).map((l) => [
        l.other.id,
        { relation: l.relation, type: l.type },
      ]),
    ),
  )
  const [edits, setEdits] = useState({}) // relation and type chosen for rows not ticked yet
  // a task cannot depend on its own parents or subtasks, so they are not offered
  const family = new Set([
    ...ancestorsOf(items, item.id).map((a) => a.id),
    ...getDescendantIds(items, item.id),
  ])
  const nameOf = (i) => String(i.values[titleFieldId] ?? '')
  const needle = query.trim().toLowerCase()
  const candidates = items.filter(
    (other) =>
      other.id !== item.id &&
      !family.has(other.id) &&
      (!needle || nameOf(other).toLowerCase().includes(needle)),
  )
  const valueOf = (id) => picked[id] ?? { ...DEFAULTS, ...edits[id] }
  const change = (id, patch) =>
    picked[id]
      ? setPicked({ ...picked, [id]: { ...picked[id], ...patch } })
      : setEdits({ ...edits, [id]: { ...edits[id], ...patch } })
  const toggle = (id) => {
    if (picked[id]) {
      const { [id]: gone, ...rest } = picked
      void gone
      setPicked(rest)
    } else setPicked({ ...picked, [id]: valueOf(id) })
  }
  const groupsShown = groups
    .map((group) => ({
      group,
      rows: candidates.filter((c) => c.groupId === group.id),
    }))
    .filter((g) => g.rows.length > 0)

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-3">
          <Link2 className="size-5 text-brand" aria-hidden="true" />
          Add Dependencies
        </span>
      }
      description="Link dependent tasks and define the relationship and dependency type."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() =>
              onApply(
                Object.entries(picked).map(([otherId, v]) => ({
                  otherId,
                  ...v,
                })),
              )
            }
          >
            Add Dependencies
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="relative block">
          <span className="sr-only">Search tasks to add dependencies</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            placeholder="Search tasks to add dependencies…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 w-full rounded-lg border border-brand/25 bg-surface pr-3 pl-9 text-sm placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-focus"
          />
        </label>
        {groupsShown.length === 0 && (
          <p className="py-6 text-center text-sm text-fg-muted">
            No tasks match.
          </p>
        )}
        {groupsShown.map(({ group, rows }) => (
          <section key={group.id} aria-label={group.name} className="space-y-2">
            <h3 className="flex items-center gap-2 text-base font-semibold text-fg">
              {group.name}
              <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-fg-secondary">
                {rows.length} {rows.length === 1 ? 'task' : 'tasks'}
              </span>
            </h3>
            <ul className="space-y-2">
              {rows.map((other) => {
                const value = valueOf(other.id)
                const on = Boolean(picked[other.id])
                const possible = (relation) =>
                  canLink(items, item.id, other.id, relation)
                const blocked = !possible('blocked-by') && !possible('blocking')
                return (
                  <li
                    key={other.id}
                    className={`flex items-center gap-3 rounded-xl border py-2.5 pr-3 pl-4 ${on ? 'border-brand/25 border-l-[3px] border-l-brand bg-brand-subtle' : 'border-border bg-surface'} ${blocked ? 'opacity-60' : ''}`}
                    title={blocked ? 'This would make a loop' : undefined}
                  >
                    <input
                      type="checkbox"
                      id={`dep-${other.id}`}
                      checked={on}
                      disabled={blocked || (!on && !possible(value.relation))}
                      onChange={() => toggle(other.id)}
                      className="size-[1.125rem] accent-brand"
                    />
                    <label
                      htmlFor={`dep-${other.id}`}
                      className="min-w-0 flex-1 truncate text-sm font-medium"
                    >
                      {nameOf(other)}
                    </label>
                    <PillSelect
                      label={`Relation to ${nameOf(other)}`}
                      value={value.relation}
                      disabled={blocked}
                      onChange={(relation) => change(other.id, { relation })}
                      options={RELATIONS.map((r) => ({
                        ...r,
                        disabled: !possible(r.id),
                      }))}
                    />
                    <PillSelect
                      label={`Dependency type for ${nameOf(other)}`}
                      value={value.type}
                      disabled={blocked}
                      onChange={(type) => change(other.id, { type })}
                      options={DEPENDENCY_TYPES}
                    />
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </Dialog>
  )
}

export default DependenciesDialog
