import { useState } from 'react'
import { CheckCircle2, Circle, Plus, Trash2, UserPlus } from 'lucide-react'
import FieldValue from '@/modules/work-items/components/task-details/FieldValue'
import Section from '@/modules/work-items/components/task-details/Section'
import {
  childrenOf,
  detailsOf,
  subtaskProgress,
} from '@/modules/work-items/model/taskDetails'

/**
 * Subtasks (Figma "Subtasks Section"): a bordered list with a completion
 * circle, the name (opens that subtask) and, at the end, the assignee or an
 * assign button, then "Add subtask". Subtasks are items of the same list, so
 * the grid shows every change at once.
 *
 * @param {object} props
 * @param {object} props.item The open task.
 * @param {object[]} props.items All items of the project.
 * @param {string} props.titleFieldId
 * @param {object | undefined} props.assigneeField The project's assignee column, if any.
 * @param {object} props.ctx
 * @param {boolean} props.canAdd Whether the nesting rules allow a subtask here.
 * @param {{ open: Function, addSubtask: Function, complete: Function, remove: Function, changeSubtaskValue: Function, reject: Function }} props.actions
 */
function SubtasksSection({
  item,
  items,
  titleFieldId,
  assigneeField,
  ctx,
  canAdd,
  actions,
}) {
  const [title, setTitle] = useState(null) // null = not adding
  const subtasks = childrenOf(items, item.id)
  const { done, total } = subtaskProgress(items, item.id)
  const submit = () => {
    if (title?.trim()) actions.addSubtask(title.trim())
    setTitle('')
  }
  return (
    <Section title="Subtasks" size="lg" count={`${done}/${total}`}>
      {total > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {subtasks.map((sub) => {
            const completed = detailsOf(sub).completed
            const name = String(sub.values[titleFieldId] ?? '')
            const Check = completed ? CheckCircle2 : Circle
            return (
              <li
                key={sub.id}
                className="group flex min-h-12 items-center gap-3 px-4"
              >
                <button
                  type="button"
                  aria-pressed={completed}
                  aria-label={`${completed ? 'Mark incomplete' : 'Mark complete'}: ${name}`}
                  onClick={() => actions.complete(sub.id, !completed)}
                  className={`rounded-full focus-visible:outline-2 focus-visible:outline-focus ${completed ? 'text-success' : 'text-fg-muted hover:text-success'}`}
                >
                  <Check className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Open subtask ${name}`}
                  onClick={() => actions.open(sub.id)}
                  className={`min-w-0 flex-1 truncate text-left text-sm hover:underline focus-visible:outline-2 focus-visible:outline-focus ${completed ? 'text-fg-muted line-through' : 'text-fg'}`}
                >
                  {name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete subtask ${name}`}
                  onClick={() => actions.remove(sub.id)}
                  className="rounded p-0.5 text-fg-muted opacity-0 hover:text-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
                {assigneeField && (
                  <span
                    className="shrink-0 text-sm"
                    title={`Assignee of ${name}`}
                  >
                    <FieldValue
                      field={assigneeField}
                      item={sub}
                      ctx={ctx}
                      empty={
                        <UserPlus
                          className="size-4 text-fg-muted"
                          aria-label={`Assign ${name}`}
                        />
                      }
                      onChange={(fieldId, value) =>
                        actions.changeSubtaskValue(sub.id, fieldId, value)
                      }
                      onRejected={actions.reject}
                    />
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {canAdd &&
        (title === null ? (
          <button
            type="button"
            onClick={() => setTitle('')}
            className="mt-3 flex items-center gap-2 rounded text-sm text-fg-secondary hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Plus className="size-4" aria-hidden="true" /> Add subtask
          </button>
        ) : (
          <input
            autoFocus
            aria-label="New subtask name"
            placeholder="Subtask name, then Enter"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
              if (event.key === 'Escape') setTitle(null)
            }}
            onBlur={() => {
              submit()
              setTitle(null)
            }}
            className="mt-3 w-full rounded-lg border border-border-control bg-surface px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-focus"
          />
        ))}
    </Section>
  )
}

export default SubtasksSection
