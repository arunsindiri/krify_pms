import { useState } from 'react'
import {
  ArrowUpLeft,
  CheckCircle2,
  Circle,
  ListChecks,
  Paperclip,
} from 'lucide-react'
import { PropertyGrid } from '@/modules/work-items/components/task-details/PropertyRows'
import Menu from '@/shared/ui/Menu'

// Section dot colors, cycled by the section's position (as the list's chips).
const DOTS = [
  'bg-brand',
  'bg-warning',
  'bg-success',
  'bg-danger',
  'bg-purple-600',
]

function SectionIndicator({ item, groups, actions }) {
  const index = Math.max(
    0,
    groups.findIndex((g) => g.id === item.groupId),
  )
  const name = groups[index]?.name
  const dot = (
    <span
      aria-hidden="true"
      className={`size-3 rounded-full ${DOTS[index % DOTS.length]}`}
    />
  )
  if (item.parentId || groups.length < 2) {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold text-fg-secondary">
        {dot}
        {name}
      </p>
    )
  }
  // a task's section is changed here: choosing another moves the task
  return (
    <Menu
      label="Move to section"
      items={groups.map((g) => ({
        id: g.id,
        label: g.name,
        checked: g.id === item.groupId,
        onSelect: () => actions.moveToGroup(g.id),
      }))}
      renderTrigger={(props) => (
        <button
          type="button"
          aria-label={`Section: ${name}`}
          className="flex items-center gap-2 rounded text-sm font-semibold text-fg-secondary hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
          {...props}
        >
          {dot}
          {name}
        </button>
      )}
    />
  )
}

/**
 * The top of the left column (Figma "LeftPanelTaskDetails"): subtask and
 * attachment counts with the completion toggle, the section, the editable
 * title and the property grid.
 */
function TaskSummary({
  item,
  parent,
  title,
  details,
  subtaskTotal,
  summary,
  custom,
  ctx,
  groups,
  actions,
}) {
  const [draft, setDraft] = useState(null)
  const titleFieldId = ctx.fields[0].id
  const Done = details.completed ? CheckCircle2 : Circle
  function commit() {
    const next = draft?.trim()
    setDraft(null)
    if (next && next !== title) actions.changeValue(titleFieldId, next)
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 text-sm text-fg-muted">
        <span className="flex items-center gap-1.5" title="Subtasks">
          <ListChecks className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Subtasks: </span>
          {subtaskTotal}
        </span>
        <span className="flex items-center gap-1.5" title="Attachments">
          <Paperclip className="size-3.5" aria-hidden="true" />
          <span className="sr-only">Attachments: </span>
          {details.attachments.length}
        </span>
        <button
          type="button"
          aria-pressed={details.completed}
          onClick={() => actions.complete(item.id, !details.completed)}
          className={`ml-auto flex items-center gap-1.5 rounded focus-visible:outline-2 focus-visible:outline-focus ${details.completed ? 'text-success' : 'hover:text-success'}`}
        >
          <Done className="size-4" aria-hidden="true" />
          {details.completed ? 'Completed' : 'Mark complete'}
        </button>
      </div>
      <div className="space-y-2">
        {parent && (
          <button
            type="button"
            onClick={() => actions.open(parent.id)}
            className="flex items-center gap-1 rounded text-xs text-fg-secondary hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
          >
            <ArrowUpLeft className="size-3.5" aria-hidden="true" />
            Subtask of {String(parent.values[titleFieldId] ?? '')}
          </button>
        )}
        <SectionIndicator item={item} groups={groups} actions={actions} />
        {draft === null ? (
          <h2 className="text-2xl leading-8 font-bold text-fg">
            <button
              type="button"
              aria-label="Edit title"
              onClick={() => setDraft(title)}
              className={`w-full rounded text-left hover:bg-page focus-visible:outline-2 focus-visible:outline-focus ${details.completed ? 'text-fg-muted line-through' : ''}`}
            >
              {title}
            </button>
          </h2>
        ) : (
          <input
            autoFocus
            aria-label="Task title"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              event.stopPropagation()
              if (event.key === 'Enter') commit()
              if (event.key === 'Escape') setDraft(null)
            }}
            className="w-full rounded border border-border-control text-2xl font-bold focus-visible:outline-2 focus-visible:outline-focus"
          />
        )}
      </div>
      <PropertyGrid
        item={item}
        summary={summary}
        custom={custom}
        details={details}
        ctx={ctx}
        actions={actions}
      />
    </div>
  )
}

export default TaskSummary
