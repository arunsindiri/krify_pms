import { useEffect, useId, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import ExpressionInput from '@/modules/workflows/components/ExpressionInput'
import {
  CONTROL,
  FOCUS,
  LINK_BUTTON,
} from '@/modules/workflows/components/settingsStyles'
import {
  useTask,
  useTaskSearch,
} from '@/modules/workflows/data/workflowQueries'
import {
  notATask,
  taskMode,
  taskSources,
} from '@/modules/workflows/model/taskChoice'

const SEARCH_DELAY_MS = 250

/** What tells two tasks with the same name apart. */
const taskDetails = (task, showProject) =>
  [
    showProject && task.project?.name,
    task.priority,
    task.assignee?.name ?? 'Unassigned',
    task.completed && 'Completed',
  ]
    .filter(Boolean)
    .join(' · ')

function Warning({ children }) {
  return (
    <p role="status" className="mt-1.5 flex gap-1.5 text-xs text-danger">
      <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function LoadError({ onRetry }) {
  return (
    <p role="alert" className="mt-1.5 text-xs text-danger">
      Tasks could not be loaded.{' '}
      <button
        type="button"
        className={`${LINK_BUTTON} text-xs`}
        onClick={onRetry}
      >
        Try again
      </button>
    </p>
  )
}

// Search by name, then click a task.
function TaskSearch({ label, project, onChoose }) {
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => {
    const id = setTimeout(() => setSearch(text.trim()), SEARCH_DELAY_MS)
    return () => clearTimeout(id)
  }, [text])
  const query = useTaskSearch({ search, projectId: project?.id ?? '' })
  const tasks = query.data?.tasks ?? []
  return (
    <div>
      <input
        type="search"
        aria-label={`Search for ${label.toLowerCase()}`}
        placeholder={
          project ? `Search tasks in ${project.name}` : 'Search tasks by name'
        }
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={CONTROL}
      />
      {query.isPending && (
        <p role="status" className="mt-1.5 text-xs text-fg-muted">
          Loading tasks…
        </p>
      )}
      {query.isError && <LoadError onRetry={() => query.refetch()} />}
      {query.isSuccess && !tasks.length && (
        <p role="status" className="mt-1.5 text-xs text-fg-muted">
          {search
            ? `No tasks match “${search}”.`
            : `No tasks${project ? ` in ${project.name}` : ''} yet.`}
        </p>
      )}
      {!query.isError && tasks.length > 0 && (
        <ul
          aria-label="Tasks"
          className="mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-surface py-1"
        >
          {tasks.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => onChoose(task.id)}
                className={`block w-full px-3 py-1.5 text-left hover:bg-page ${FOCUS}`}
              >
                <span className="block text-sm break-words text-fg">
                  {task.name}
                </span>
                <span className="block text-xs text-fg-muted">
                  {taskDetails(task, !project)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.data?.hasMore && !query.isError && (
        <p className="mt-1 text-xs text-fg-muted">
          There are more tasks. Type part of the name to find yours.
        </p>
      )}
    </div>
  )
}

// The task that was chosen, by name.
function ChosenTask({ taskId, onClear }) {
  const query = useTask(taskId)
  const task = query.data
  return (
    <div>
      <div className="flex items-start gap-2 rounded-lg border border-border bg-page/50 px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium break-words text-fg">
            {task?.name ?? (query.isPending ? 'Loading task…' : taskId)}
          </p>
          {task && (
            <p className="text-xs text-fg-muted">
              {taskDetails(task, true)} · {task.id}
            </p>
          )}
        </div>
        <button type="button" className={LINK_BUTTON} onClick={onClear}>
          Change
        </button>
      </div>
      {query.isError && <LoadError onRetry={() => query.refetch()} />}
      {query.isSuccess && !task && (
        <Warning>There is no task “{taskId}”. Choose another one.</Warning>
      )}
    </div>
  )
}

/**
 * Which task a step works on, without having to know its ID: the task of an
 * earlier step, one task found by name, or (for anything else) an ID or data.
 * `project` limits the search to that project.
 */
function TaskField({ label, value, project, dataGroups, onChange }) {
  const name = useId()
  const sources = taskSources(dataGroups)
  const text = String(value ?? '').trim()
  // the way the person picked, until the saved value says otherwise
  const [mode, setMode] = useState(() => taskMode(value, sources))
  const wrong = notATask(value, dataGroups)

  const choose = (next) => {
    if (next === mode) return
    setMode(next)
    if (next === 'step') onChange(sources[0].token)
    // "Something else" starts from the current value, to edit it
    if (next === 'task') onChange('')
  }
  const options = [
    {
      id: 'step',
      text: 'The task from an earlier step',
      disabled: !sources.length,
      hint: 'No earlier step has a task. Start with a Task event trigger, or add Find tasks before this step.',
    },
    { id: 'task', text: 'A specific task' },
    { id: 'custom', text: 'Something else (task ID or data)' },
  ]

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-fg">{label}</legend>
      <div className="space-y-1.5">
        {options.map((o) => (
          <div key={o.id}>
            <label
              className={`flex items-center gap-2 text-sm ${o.disabled ? 'text-fg-muted' : 'text-fg'}`}
            >
              <input
                type="radio"
                name={name}
                checked={mode === o.id}
                disabled={o.disabled && mode !== o.id}
                aria-describedby={o.disabled ? `${name}-${o.id}` : undefined}
                onChange={() => choose(o.id)}
                className={`size-4 accent-brand ${FOCUS}`}
              />
              {o.text}
            </label>
            {o.disabled && (
              <p
                id={`${name}-${o.id}`}
                className="mt-0.5 pl-6 text-xs text-fg-muted"
              >
                {o.hint}
              </p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2.5">
        {mode === 'step' && (
          <select
            aria-label={`${label}: from which step`}
            value={sources.some((s) => s.token === text) ? text : ''}
            onChange={(e) => onChange(e.target.value)}
            className={CONTROL}
          >
            <option value="" disabled>
              Choose a step
            </option>
            {sources.map((s) => (
              <option key={s.token} value={s.token}>
                {s.label}
              </option>
            ))}
          </select>
        )}
        {mode === 'task' &&
          (text ? (
            <ChosenTask taskId={text} onClear={() => onChange('')} />
          ) : (
            <TaskSearch label={label} project={project} onChoose={onChange} />
          ))}
        {mode === 'custom' && (
          <ExpressionInput
            label={`${label} ID or data`}
            hideLabel
            placeholder="Task ID, or data from an earlier step"
            value={value}
            error={Boolean(wrong)}
            dataGroups={dataGroups}
            onChange={onChange}
          />
        )}
        {wrong && (
          <Warning>
            “{wrong.label}” from {wrong.node} is not a task, so this step will
            fail. Choose a task instead.
          </Warning>
        )}
      </div>
    </fieldset>
  )
}

export default TaskField
