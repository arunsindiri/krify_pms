import { useRef, useState } from 'react'
import {
  ArrowDownUp,
  ChevronDown,
  Filter,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react'
import { getFieldType } from '@/modules/work-items/model/fieldTypes'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Menu from '@/shared/ui/Menu'
import Select from '@/shared/ui/Select'

/** The columns a "column equals value" filter applies to, with their choices. */
const filterable = (fields, ctx) =>
  fields
    .map((field) => ({
      field,
      choices: getFieldType(field.type).filterOptions?.(field, ctx),
    }))
    .filter(({ choices }) => choices)

function FilterBar({ fields, ctx, view, onViewChange, onCleared }) {
  const setFilter = (patch) =>
    onViewChange({ ...view, filter: { ...view.filter, ...patch } })
  const patchEquals = (fieldId, value) => {
    const equals = { ...view.filter.equals }
    if (value) equals[fieldId] = value
    else delete equals[fieldId]
    setFilter({ equals })
  }
  const active =
    Object.keys(view.filter.equals ?? {}).length + (view.filter.text ? 1 : 0)
  return (
    <div
      role="group"
      aria-label="Filters"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3"
    >
      {filterable(fields, ctx).map(({ field: f, choices }) => (
        <div key={f.id} className="w-44">
          <Select
            label={f.label}
            value={view.filter.equals?.[f.id] ?? ''}
            onChange={(e) => patchEquals(f.id, e.target.value)}
          >
            <option value="">All</option>
            {choices.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      ))}
      <Button
        variant="secondary"
        size="sm"
        disabled={!active}
        onClick={() => {
          setFilter({ text: '', equals: {} })
          onCleared()
        }}
      >
        Clear filters
      </Button>
    </div>
  )
}

/**
 * Add task (with a menu for Add section), Filter, Sort, Options and Search.
 * The filter bar and the search box open and close here; the filter and sort
 * values live in the `view` the caller owns.
 */
function ProjectToolbar({
  fields,
  view,
  onViewChange,
  sortItems,
  optionItems,
  addItems,
  onAddTask,
  hasTasks = true,
  canAddTask = true,
  canAddSection = true,
  people,
  links,
}) {
  const splitRef = useRef(null) // the whole split button: the add menu sits under it
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(Boolean(view.filter.text))
  const activeFilters =
    Object.keys(view.filter.equals ?? {}).length + (view.filter.text ? 1 : 0)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div ref={splitRef} className="flex items-center">
          {canAddTask && (
            <Button
              size="sm"
              className={`gap-1.5 ${canAddSection && addItems.length > 0 ? 'rounded-r-none' : ''}`}
              onClick={onAddTask}
            >
              <Plus className="size-4" aria-hidden="true" /> Add task
            </Button>
          )}
          {canAddTask && canAddSection && addItems.length > 0 && (
            <Menu
              label="More ways to add"
              items={addItems}
              align="start"
              getAnchor={() => splitRef.current}
              renderTrigger={(props) => (
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label="More ways to add"
                  className="rounded-l-none border-l-0"
                  {...props}
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </Button>
              )}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasTasks && (
            <>
              <Button
                size="sm"
                variant="secondary"
                className="gap-1.5"
                aria-pressed={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <Filter className="size-4" aria-hidden="true" /> Filter
                {activeFilters ? ` (${activeFilters})` : ''}
              </Button>
              <Menu
                label="Sort by"
                items={sortItems}
                renderTrigger={(props) => (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="gap-1.5"
                    {...props}
                  >
                    <ArrowDownUp className="size-4" aria-hidden="true" /> Sort
                  </Button>
                )}
              />
            </>
          )}
          <Menu
            label="Options"
            items={optionItems}
            renderTrigger={(props) => (
              <Button
                size="sm"
                variant="secondary"
                className="gap-1.5"
                {...props}
              >
                <MoreHorizontal className="size-4" aria-hidden="true" /> Options
              </Button>
            )}
          />
          {hasTasks &&
            (searchOpen ? (
              <div className="w-56">
                <Input
                  aria-label="Search tasks"
                  placeholder="Search tasks"
                  value={view.filter.text}
                  onChange={(e) =>
                    onViewChange({
                      ...view,
                      filter: { ...view.filter, text: e.target.value },
                    })
                  }
                  autoFocus
                />
              </div>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                aria-label="Search tasks"
                onClick={() => setSearchOpen(true)}
              >
                <Search className="size-4" aria-hidden="true" />
              </Button>
            ))}
        </div>
      </div>
      {hasTasks && filtersOpen && (
        <FilterBar
          fields={fields}
          ctx={{ fields, people, links }}
          view={view}
          onViewChange={onViewChange}
          onCleared={() => setSearchOpen(false)}
        />
      )}
    </>
  )
}

export default ProjectToolbar
