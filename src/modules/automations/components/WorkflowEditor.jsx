import { useEffect, useId, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowRightLeft,
  ArrowUp,
  Calendar,
  CalendarClock,
  CalendarX,
  ChevronLeft,
  CircleCheck,
  Copy,
  Ellipsis,
  FolderInput,
  FolderKanban,
  FolderMinus,
  ListPlus,
  Shapes,
  Sparkles,
  SquarePlus,
  Flag,
  Hourglass,
  ListChecks,
  Maximize2,
  MessageSquare,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Plus,
  Search,
  Stamp,
  Trash2,
  TriangleAlert,
  Type,
  User,
  UserPlus,
  Users,
  Workflow,
  Zap,
} from 'lucide-react'
import {
  ACTIONS,
  MAX_ACTIONS,
  NAME_MAX,
  PRIORITIES,
  TRIGGERS,
  actionDef,
  describeAction,
  describeTrigger,
  groupOptions,
  hasErrors,
  moveDraftToProject,
  newAction,
  newId,
  newTrigger,
  ruleName,
  triggerDef,
  validateRule,
} from '@/modules/automations/model/automationCatalog'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import Textarea from '@/shared/ui/Textarea'
import {
  ZOOM_MAX,
  ZOOM_MIN,
  useCanvasView,
} from '@/modules/automations/components/useCanvasView'

const TRIGGER_ICONS = {
  task_moved: ArrowRight,
  task_created: Plus,
  task_assigned: UserPlus,
  task_type_changed: CircleCheck,
  task_name_changed: Type,
  task_description_changed: Type,
  priority_changed: Flag,
  due_date_changed: Calendar,
  due_date_approaching: CalendarClock,
  task_overdue: CalendarX,
  start_date_changed: Calendar,
  start_date_approaching: CalendarClock,
  start_date_passed: CalendarX,
  approval_status_changed: Stamp,
  task_unblocked: Hourglass,
  task_completion_changed: ListChecks,
  task_completed: CircleCheck,
  attachment_added: Paperclip,
  comment_added: MessageSquare,
  collaborator_added: User,
}
const ACTION_ICONS = {
  move_to_section: ArrowRightLeft,
  add_to_project: FolderInput,
  remove_from_project: FolderMinus,
  draft_ai_update: Sparkles,
  mark_complete: CircleCheck,
  assign_task: UserPlus,
  set_due_date: Calendar,
  set_task_name: Type,
  set_task_description: Type,
  set_priority: Flag,
  create_task: SquarePlus,
  create_subtasks: ListPlus,
  create_approval: Stamp,
  convert_to_project: FolderKanban,
  set_task_type: Shapes,
  add_comment: MessageSquare,
  add_collaborator: Users,
}

const ZOOM_FACTOR = 1.2

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const TOOL_BUTTON = `inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-page hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`
const MENU_ITEM = `flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-page disabled:cursor-not-allowed disabled:text-fg-muted disabled:hover:bg-transparent focus-visible:bg-page focus-visible:outline-none`
const NODE_TOOL = `inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-page hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`

// The empty starting point of a new workflow: nothing chosen yet, like a blank
// canvas. Validation reports the missing trigger and actions on publish.
const emptyDraft = (projectId) => ({
  name: '',
  projectId: projectId ?? '',
  enabled: true,
  trigger: { type: '', config: {} },
  actions: [],
})

// An action step not chosen yet ("What happens next?").
const emptyAction = () => ({ id: newId('act'), type: '', config: {} })

// One setting of a trigger or action, rendered from its catalogue field.
function ConfigField({
  field,
  value,
  onChange,
  project,
  projects,
  error,
  labelPrefix,
}) {
  const common = {
    label: field.label,
    'aria-label': `${labelPrefix} ${field.label.toLowerCase()}`,
    error,
    value: value ?? '',
  }
  if (field.kind === 'text') {
    return (
      <Textarea
        {...common}
        rows={field.rows ?? 4}
        maxLength={field.maxLength}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }
  if (field.kind === 'number') {
    return (
      <Input
        {...common}
        type="number"
        min={field.min}
        max={field.max}
        onChange={(e) =>
          onChange(e.target.value === '' ? '' : Number(e.target.value))
        }
      />
    )
  }
  if (field.kind === 'choice') {
    return (
      <Select
        {...common}
        value={value ?? field.default}
        onChange={(e) => onChange(e.target.value)}
      >
        {field.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    )
  }
  const options =
    field.kind === 'section'
      ? project?.sections
      : field.kind === 'member'
        ? project?.members
        : field.kind === 'project'
          ? projects?.filter((p) => p.id !== project?.id)
          : PRIORITIES.map((p) => ({ id: p.id, name: p.label }))
  return (
    <Select {...common} onChange={(e) => onChange(e.target.value)}>
      {field.kind === 'project' && <option value="">Choose a project</option>}
      {!options?.length && field.kind !== 'project' && (
        <option value="">Choose a project first</option>
      )}
      {options?.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </Select>
  )
}

// The searchable, grouped list of triggers or actions in the side panel.
function OptionPicker({ kind, options, icons, current, onPick }) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const groups = groupOptions(
    needle
      ? options.filter((o) =>
          `${o.label} ${o.group}`.toLowerCase().includes(needle),
        )
      : options,
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-3 pb-2">
        <label className="relative block">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
          />
          <input
            type="search"
            aria-label={`Search ${kind}s`}
            placeholder={`Search ${kind}s`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`h-10 w-full rounded-lg border border-border-control bg-surface pr-3 pl-9 text-sm text-fg placeholder:text-fg-muted ${FOCUS}`}
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {groups.length === 0 && (
          <p className="px-2 py-4 text-sm text-fg-muted">
            No {kind} matches “{query.trim()}”.
          </p>
        )}
        {groups.map(({ group, items }) => (
          <div key={group} className="mt-2">
            <p className="px-2 pb-1 text-xs font-medium text-fg-muted">
              {group}
            </p>
            <ul>
              {items.map((option) => {
                const Icon = icons[option.type] ?? Zap
                const selected = option.type === current
                return (
                  <li key={option.type}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onPick(option.type)}
                      className={`flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus ${selected ? 'bg-brand-subtle font-medium text-brand' : 'text-fg'}`}
                    >
                      <Icon
                        aria-hidden="true"
                        className={`size-4 shrink-0 ${selected ? 'text-brand' : 'text-fg-muted'}`}
                      />
                      {option.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

// The side panel for the selected trigger or action: the list to choose from
// while nothing is chosen (or "Change" was pressed), otherwise its settings.
function StepPanel({
  kind,
  title,
  step,
  def,
  options,
  icons,
  project,
  projects,
  errors,
  labelPrefix,
  onType,
  onConfig,
  onRemove,
}) {
  const [picking, setPicking] = useState(!step.type)
  const showList = picking || !def
  const Icon = icons[step.type] ?? Zap

  return (
    <>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        {showList && def && (
          <button
            type="button"
            className={TOOL_BUTTON}
            aria-label="Back to settings"
            onClick={() => setPicking(false)}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
        )}
        <h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>
        {onRemove && (
          <button
            type="button"
            className={`${TOOL_BUTTON} hover:bg-danger-subtle hover:text-danger`}
            aria-label={`Remove ${title.toLowerCase()}`}
            onClick={onRemove}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {showList ? (
        <OptionPicker
          kind={kind}
          options={options}
          icons={icons}
          current={step.type}
          onPick={(type) => {
            onType(type)
            setPicking(false)
          }}
        />
      ) : (
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-page p-3">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-brand">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-fg-muted">{def.group}</p>
              <p className="truncate text-sm font-medium">{def.label}</p>
            </div>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className={`rounded-md px-2 py-1 text-sm font-semibold text-brand hover:bg-brand-subtle ${FOCUS}`}
            >
              Change
            </button>
          </div>
          {def.fields.length ? (
            def.fields.map((field) => (
              <ConfigField
                key={field.key}
                field={field}
                value={step.config?.[field.key]}
                project={project}
                projects={projects}
                error={errors?.[field.key]}
                labelPrefix={labelPrefix}
                onChange={(value) =>
                  onConfig({ ...step.config, [field.key]: value })
                }
              />
            ))
          ) : (
            <p className="text-sm text-fg-muted">
              Nothing to set up for this {kind}.
            </p>
          )}
        </div>
      )}
    </>
  )
}

// What the panel shows when no node is selected.
function OverviewPanel({ draft, projects, onProject }) {
  return (
    <>
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-semibold">Workflow</h2>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-sm">
        <Select
          label="Project"
          value={draft.projectId}
          onChange={(e) => onProject(e.target.value)}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.space ? ` · ${p.space}` : ''}
            </option>
          ))}
        </Select>
        <div className="rounded-lg bg-page p-3 text-fg-secondary">
          <p className="font-semibold text-fg">How it works</p>
          <p className="mt-1">
            When the trigger happens to a task in this project, the actions run
            in order, top to bottom. Select a step on the canvas to change it.
          </p>
        </div>
      </div>
    </>
  )
}

// The "⋯" menu of a step. Kept inside the editor (not a portal): the editor is
// a modal dialog, and anything outside it cannot be clicked.
function StepMenu({ label, items }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const away = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  return (
    <div
      ref={ref}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          // Close the menu, not the whole editor.
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
        }
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={NODE_TOOL}
        onClick={() => setOpen((o) => !o)}
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute top-full right-0 z-20 mt-1 w-44 cursor-default rounded-lg border border-border bg-surface py-1 shadow-lg"
        >
          {items.map(
            ({ label: text, icon: Icon, onSelect, disabled, danger }) => (
              <button
                key={text}
                type="button"
                role="menuitem"
                disabled={disabled}
                onClick={() => {
                  setOpen(false)
                  onSelect()
                }}
                className={`${MENU_ITEM} ${danger ? 'text-danger hover:bg-danger-subtle' : 'text-fg'}`}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {text}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

const TriggerBadge = () => (
  <span className="mb-0.5 inline-flex items-center gap-1 rounded bg-success-subtle px-1.5 py-0.5 text-xs font-medium text-success">
    <Zap aria-hidden="true" className="size-3" />
    Trigger
  </span>
)

function FlowNode({
  label,
  text,
  icon: Icon,
  selected,
  invalid,
  placeholder,
  onSelect,
  tools,
}) {
  return (
    <div
      className={`group relative flex w-full items-center rounded-xl border bg-surface shadow-xs transition-shadow hover:shadow-md ${selected ? 'border-brand ring-2 ring-brand/30' : invalid ? 'border-danger' : 'border-border'}`}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus"
      >
        <span
          className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${placeholder ? 'border border-dashed border-border-control text-fg-muted' : 'bg-brand-subtle text-brand'}`}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          {label && <span className="block">{label}</span>}
          <span
            className={`block truncate text-sm ${placeholder ? 'text-fg-secondary' : 'font-medium text-fg'}`}
          >
            {text}
          </span>
        </span>
        {invalid && (
          <TriangleAlert
            aria-label="Needs attention"
            className="size-4 shrink-0 text-danger"
          />
        )}
      </button>
      {tools && <div className="flex shrink-0 items-center pr-2">{tools}</div>}
    </div>
  )
}

const Connector = () => (
  <div aria-hidden="true" className="flex flex-col items-center">
    <span className="h-7 w-px bg-border-control" />
  </div>
)

/**
 * The full-screen workflow builder, opened for a new rule in `projectId`, to
 * edit `rule`, or prefilled with `initialValues` (Duplicate). Like a canvas:
 * the project's trigger card at the top, the actions below it, and a side
 * panel to choose and set up the selected step. `onSubmit(values)` receives
 * `{ id?, name, projectId, enabled, trigger, actions }` and may reject; the
 * editor then stays open and shows `describeError(error)`.
 */
function WorkflowEditor({
  rule,
  initialValues,
  projectId,
  projects,
  onClose,
  onSubmit,
  describeError,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const source = rule ?? initialValues
  const [draft, setDraft] = useState(() =>
    source
      ? {
          name: source.name,
          projectId: source.projectId,
          enabled: source.enabled,
          trigger: source.trigger,
          actions: source.actions,
        }
      : emptyDraft(projectId ?? projects[0]?.id),
  )
  // The selected node: { kind: 'trigger' } or { kind: 'action', id }, or null.
  const [selected, setSelected] = useState(() =>
    source ? null : { kind: 'trigger' },
  )
  const [panelOpen, setPanelOpen] = useState(true)
  const flowRef = useRef(null)
  const {
    viewportRef,
    view,
    panning,
    zoomBy,
    reset: resetView,
    consumeDrag,
    handlers: canvasHandlers,
  } = useCanvasView(flowRef)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  const projectOf = (id) => projects.find((p) => p.id === id)
  const project = projectOf(draft.projectId)

  const update = (next) => {
    setDraft(next)
    if (hasErrors(errors))
      setErrors(validateRule(next, projectOf(next.projectId)))
  }
  const setAction = (id, next) =>
    update({
      ...draft,
      actions: draft.actions.map((a) => (a.id === id ? next : a)),
    })
  const moveAction = (index, by) => {
    const actions = [...draft.actions]
    const [item] = actions.splice(index, 1)
    actions.splice(index + by, 0, item)
    update({ ...draft, actions })
  }
  const removeAction = (id) => {
    update({ ...draft, actions: draft.actions.filter((a) => a.id !== id) })
    if (selected?.kind === 'action' && selected.id === id) setSelected(null)
  }
  const addAction = () => {
    const action = emptyAction()
    update({ ...draft, actions: [...draft.actions, action] })
    setSelected({ kind: 'action', id: action.id })
    setPanelOpen(true)
  }
  const duplicateAction = (index) => {
    const copy = { ...draft.actions[index], id: newId('act') }
    const actions = [...draft.actions]
    actions.splice(index + 1, 0, copy)
    update({ ...draft, actions })
    setSelected({ kind: 'action', id: copy.id })
  }
  // Choosing the trigger, like in Asana, puts an empty "What happens next?"
  // step under it. It is selected right away unless the trigger has settings
  // to fill in first.
  const chooseTrigger = (type) => {
    const next = { ...draft, trigger: newTrigger(type, project) }
    if (!next.actions.length) {
      const action = emptyAction()
      next.actions = [action]
      if (!triggerDef(type)?.fields.length)
        setSelected({ kind: 'action', id: action.id })
    }
    update(next)
  }
  const select = (next) => {
    setSelected(next)
    setPanelOpen(true)
  }

  async function publish() {
    const found = validateRule(draft, project)
    setErrors(found)
    if (hasErrors(found)) {
      if (found.trigger) select({ kind: 'trigger' })
      else if (found.actions) {
        const first = draft.actions.find((a) => found.actions[a.id])
        if (first) select({ kind: 'action', id: first.id })
      }
      return
    }
    setSubmitError('')
    setSaving(true)
    try {
      await onSubmit({
        ...(rule ? { id: rule.id } : {}),
        name: ruleName(draft, project, projects),
        projectId: draft.projectId,
        enabled: draft.enabled,
        trigger: draft.trigger,
        actions: draft.actions,
      })
      onClose()
    } catch (err) {
      setSubmitError(
        describeError
          ? describeError(err)
          : 'The automation could not be saved.',
      )
    } finally {
      setSaving(false)
    }
  }

  const selectedIndex =
    selected?.kind === 'action'
      ? draft.actions.findIndex((a) => a.id === selected.id)
      : -1
  const selectedAction = draft.actions[selectedIndex]
  const triggerText = draft.trigger.type
    ? `1. ${describeTrigger(draft.trigger, project)}`
    : 'What starts this workflow?'
  const problem =
    errors.form ||
    (hasErrors(errors) ? 'Fix the highlighted steps before publishing.' : '')

  const renderPanel = () => {
    if (selected?.kind === 'trigger') {
      return (
        <StepPanel
          key={`trigger-${draft.trigger.type ? 'set' : 'empty'}`}
          kind="trigger"
          title="Trigger"
          step={draft.trigger}
          def={triggerDef(draft.trigger.type)}
          options={TRIGGERS}
          icons={TRIGGER_ICONS}
          project={project}
          errors={errors.trigger}
          labelPrefix="Trigger"
          onType={chooseTrigger}
          onConfig={(config) =>
            update({ ...draft, trigger: { ...draft.trigger, config } })
          }
        />
      )
    }
    if (selectedAction) {
      const n = selectedIndex + 1
      return (
        <StepPanel
          key={selectedAction.id}
          kind="action"
          title={`Step ${n + 1}`}
          step={selectedAction}
          def={actionDef(selectedAction.type)}
          options={ACTIONS}
          icons={ACTION_ICONS}
          project={project}
          projects={projects}
          errors={errors.actions?.[selectedAction.id]}
          labelPrefix={`Action ${n}`}
          onType={(type) =>
            setAction(selectedAction.id, {
              ...newAction(type, project),
              id: selectedAction.id,
            })
          }
          onConfig={(config) =>
            setAction(selectedAction.id, { ...selectedAction, config })
          }
          onRemove={() => removeAction(selectedAction.id)}
        />
      )
    }
    return (
      <OverviewPanel
        draft={draft}
        projects={projects}
        onProject={(id) => update(moveDraftToProject(draft, projectOf(id)))}
      />
    )
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onCloseRef.current?.()
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-surface p-0 font-ui text-fg open:flex"
    >
      <h1 id={titleId} className="sr-only">
        {rule ? 'Edit automation' : 'Create automation'}
      </h1>

      {/* Top bar: name, on/draft, cancel and publish. */}
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-4 py-2.5">
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand-subtle text-brand">
          <Workflow aria-hidden="true" className="size-4" />
        </span>
        <input
          aria-label="Automation name"
          placeholder="Untitled automation"
          value={draft.name}
          maxLength={NAME_MAX}
          onChange={(e) => update({ ...draft, name: e.target.value })}
          className={`h-9 w-64 max-w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 text-sm font-semibold text-fg placeholder:text-fg-muted hover:border-border-control ${FOCUS}`}
        />
        <label className="inline-flex items-center gap-2 text-sm text-fg-secondary">
          <button
            type="button"
            role="switch"
            aria-checked={draft.enabled}
            aria-label="Turn on when published"
            onClick={() => update({ ...draft, enabled: !draft.enabled })}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${FOCUS} ${draft.enabled ? 'bg-brand' : 'bg-border-control'}`}
          >
            <span
              aria-hidden="true"
              className={`inline-block size-4 rounded-full bg-surface shadow-xs transition-transform ${draft.enabled ? 'translate-x-4.5' : 'translate-x-0.5'}`}
            />
          </button>
          {draft.enabled ? 'On' : 'Draft'}
        </label>
        <div className="ml-auto flex items-center gap-2">
          {submitError && (
            <p role="alert" className="text-sm text-danger">
              {submitError}
            </p>
          )}
          <Button variant="secondary" onClick={() => onCloseRef.current?.()}>
            Cancel
          </Button>
          <Button onClick={publish} disabled={saving}>
            {saving ? 'Saving…' : rule ? 'Save changes' : 'Publish'}
          </Button>
          <button
            type="button"
            className={TOOL_BUTTON}
            aria-label={panelOpen ? 'Hide side panel' : 'Show side panel'}
            onClick={() => setPanelOpen((o) => !o)}
          >
            {panelOpen ? (
              <PanelRightClose aria-hidden="true" className="size-4" />
            ) : (
              <PanelRightOpen aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Canvas */}
        {/* Drag the background to move around; pinch or Ctrl + scroll to
            zoom (see useCanvasView). */}
        <div
          ref={viewportRef}
          role="region"
          aria-label="Workflow canvas"
          className={`relative min-w-0 flex-1 touch-none overflow-hidden bg-page select-none ${panning ? 'cursor-grabbing' : 'cursor-grab'}`}
          style={{
            backgroundImage:
              'radial-gradient(var(--color-border) 1.2px, transparent 1.2px)',
            backgroundSize: `${20 * view.z}px ${20 * view.z}px`,
            backgroundPosition: `${view.x}px ${view.y}px`,
          }}
          {...canvasHandlers}
          onClick={(e) => {
            if (consumeDrag()) return
            if (!e.target.closest('button, input, textarea, select, a'))
              setSelected(null)
          }}
        >
          <div className="absolute top-4 left-4 z-10 flex cursor-default flex-col gap-1 rounded-lg border border-border bg-surface p-1 shadow-xs">
            <button
              type="button"
              className={TOOL_BUTTON}
              aria-label="Zoom in"
              disabled={view.z >= ZOOM_MAX}
              onClick={() => zoomBy(ZOOM_FACTOR)}
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              className={TOOL_BUTTON}
              aria-label="Zoom out"
              disabled={view.z <= ZOOM_MIN}
              onClick={() => zoomBy(1 / ZOOM_FACTOR)}
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              className={TOOL_BUTTON}
              aria-label="Reset view"
              title="Reset view"
              onClick={resetView}
            >
              <Maximize2 aria-hidden="true" className="size-4" />
            </button>
            <span
              aria-live="polite"
              className="py-1 text-center text-[11px] text-fg-muted tabular-nums"
            >
              {Math.round(view.z * 100)}%
            </span>
          </div>

          <div
            ref={flowRef}
            className="absolute top-0 left-0 flex w-[24rem] flex-col items-stretch pb-24 will-change-transform"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
              transformOrigin: '0 0',
            }}
          >
            {/* Trigger card, headed by the project it watches. */}
            <div className="rounded-2xl border border-border bg-surface/80 p-1.5 shadow-sm">
              <div className="flex items-center gap-2 px-2.5 pt-1 pb-2 text-sm text-fg-muted">
                Tasks in
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-md bg-page px-2 py-0.5 font-medium text-fg">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-brand"
                  />
                  <span className="truncate">
                    {project?.name ?? 'No project'}
                  </span>
                </span>
                <span className="ml-auto text-xs font-semibold text-brand">
                  {rule ? 'Editing' : 'New'}
                </span>
              </div>
              <FlowNode
                label={draft.trigger.type ? <TriggerBadge /> : null}
                text={triggerText}
                icon={TRIGGER_ICONS[draft.trigger.type] ?? Zap}
                placeholder={!draft.trigger.type}
                selected={selected?.kind === 'trigger'}
                invalid={Boolean(errors.trigger)}
                onSelect={() => select({ kind: 'trigger' })}
              />
            </div>

            {draft.actions.map((action, index) => {
              const n = index + 1
              return (
                <div
                  key={action.id}
                  className="relative flex flex-col focus-within:z-30"
                >
                  <Connector />
                  {/* Asana-style step card: what it acts on, then the step. */}
                  <div className="rounded-2xl border border-border bg-surface/80 p-1.5 shadow-sm">
                    <div className="flex items-center px-2.5 pt-1 pb-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-page px-2 py-0.5 text-xs font-medium text-fg">
                        <CircleCheck
                          aria-hidden="true"
                          className="size-3.5 text-fg-muted"
                        />
                        1. Task
                      </span>
                    </div>
                    <FlowNode
                      text={
                        action.type
                          ? `${n + 1}. ${describeAction(action, project, projects)}`
                          : 'What happens next?'
                      }
                      icon={ACTION_ICONS[action.type] ?? Zap}
                      placeholder={!action.type}
                      selected={
                        selected?.kind === 'action' && selected.id === action.id
                      }
                      invalid={Boolean(errors.actions?.[action.id])}
                      onSelect={() => select({ kind: 'action', id: action.id })}
                      tools={
                        <StepMenu
                          label={`Action ${n} options`}
                          items={[
                            {
                              label: 'Move up',
                              icon: ArrowUp,
                              disabled: index === 0,
                              onSelect: () => moveAction(index, -1),
                            },
                            {
                              label: 'Move down',
                              icon: ArrowDown,
                              disabled: index === draft.actions.length - 1,
                              onSelect: () => moveAction(index, 1),
                            },
                            {
                              label: 'Duplicate',
                              icon: Copy,
                              disabled: draft.actions.length >= MAX_ACTIONS,
                              onSelect: () => duplicateAction(index),
                            },
                            {
                              label: 'Delete',
                              icon: Trash2,
                              danger: true,
                              onSelect: () => removeAction(action.id),
                            },
                          ]}
                        />
                      }
                    />
                  </div>
                </div>
              )
            })}

            <Connector />
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={addAction}
                disabled={draft.actions.length >= MAX_ACTIONS}
                className={`inline-flex items-center gap-1.5 rounded-full border border-border-control bg-surface px-3 py-1.5 text-sm font-semibold text-fg-secondary shadow-xs hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border-control disabled:hover:text-fg-secondary ${FOCUS}`}
              >
                <Plus aria-hidden="true" className="size-4" />
                Add action
              </button>
              <span className="text-xs text-fg-muted">
                {draft.actions.length} of {MAX_ACTIONS} actions
              </span>
            </div>
          </div>

          <p className="pointer-events-none absolute bottom-3 left-4 hidden text-xs text-fg-muted sm:block">
            Drag to move · Pinch or Ctrl + scroll to zoom
          </p>

          {problem && (
            <p
              role="alert"
              className="absolute bottom-4 left-1/2 flex w-fit max-w-[calc(100%-2rem)] -translate-x-1/2 cursor-default items-center gap-2 rounded-lg border border-danger bg-surface px-3 py-2 text-sm text-danger shadow-md"
            >
              <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
              {problem}
            </p>
          )}
        </div>

        {/* Side panel */}
        {panelOpen && (
          <aside
            aria-label="Step settings"
            className="flex w-[22rem] max-w-[85vw] shrink-0 flex-col border-l border-border bg-surface"
          >
            {renderPanel()}
          </aside>
        )}
      </div>
    </dialog>
  )
}

export default WorkflowEditor
