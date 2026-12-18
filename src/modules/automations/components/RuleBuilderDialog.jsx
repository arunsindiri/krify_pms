import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2, Workflow, Zap } from 'lucide-react'
import {
  ACTIONS,
  MAX_ACTIONS,
  NAME_MAX,
  PRIORITIES,
  TRIGGERS,
  actionDef,
  hasErrors,
  moveDraftToProject,
  newAction,
  newDraft,
  newTrigger,
  ruleName,
  triggerDef,
  validateRule,
} from '@/modules/automations/model/automationCatalog'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import Textarea from '@/shared/ui/Textarea'

const ICON_BUTTON =
  'inline-flex size-8 items-center justify-center rounded-lg text-fg-muted hover:bg-surface hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

// One setting of a trigger or action, rendered from its catalogue field.
function ConfigField({ field, value, onChange, project, error, labelPrefix }) {
  const label = `${labelPrefix} ${field.label.toLowerCase()}`
  const common = { 'aria-label': label, error, value: value ?? '' }
  if (field.kind === 'text') {
    return (
      <Textarea
        {...common}
        rows={2}
        maxLength={field.maxLength}
        placeholder="Write the comment to post"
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
  const options =
    field.kind === 'section'
      ? project?.sections
      : field.kind === 'member'
        ? project?.members
        : PRIORITIES.map((p) => ({ id: p.id, name: p.label }))
  return (
    <Select {...common} onChange={(e) => onChange(e.target.value)}>
      {!options?.length && <option value="">Choose a project first</option>}
      {options?.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </Select>
  )
}

function StepFields({ def, step, project, errors, labelPrefix, onConfig }) {
  if (!def?.fields.length) return null
  return (
    <div className="mt-3 grid gap-3">
      {def.fields.map((field) => (
        <ConfigField
          key={field.key}
          field={field}
          value={step.config?.[field.key]}
          project={project}
          error={errors?.[field.key]}
          labelPrefix={labelPrefix}
          onChange={(value) => onConfig({ ...step.config, [field.key]: value })}
        />
      ))}
    </div>
  )
}

/**
 * Creates a rule (no `rule`) or edits one. `initialValues` prefills a new rule
 * (used by Duplicate). `onSubmit(values)` receives
 * `{ id?, name, projectId, enabled, trigger, actions }` and may reject; the
 * dialog then stays open and shows `describeError(error)`.
 */
function RuleBuilderDialog({
  open,
  rule,
  initialValues,
  projects,
  defaultProjectId,
  onClose,
  onSubmit,
  describeError,
}) {
  const nameRef = useRef(null)
  const [draft, setDraft] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const projectOf = (id) => projects.find((p) => p.id === id)
  const initialProject = projectOf(defaultProjectId) ?? projects[0]
  const source = rule ?? initialValues
  const [fallback] = useState(() => newDraft(initialProject))
  const current =
    draft ??
    (source
      ? {
          name: source.name,
          projectId: source.projectId,
          enabled: source.enabled,
          trigger: source.trigger,
          actions: source.actions,
        }
      : fallback)
  const project = projectOf(current.projectId)

  const update = (next) => {
    setDraft(next)
    if (hasErrors(errors))
      setErrors(validateRule(next, projectOf(next.projectId)))
  }
  const setAction = (index, next) =>
    update({
      ...current,
      actions: current.actions.map((a, i) => (i === index ? next : a)),
    })
  const moveAction = (index, by) => {
    const actions = [...current.actions]
    const [item] = actions.splice(index, 1)
    actions.splice(index + by, 0, item)
    update({ ...current, actions })
  }

  const close = () => {
    setDraft(null)
    setErrors({})
    setSubmitError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    const found = validateRule(current, project)
    setErrors(found)
    if (hasErrors(found)) return
    setSubmitError('')
    setSaving(true)
    try {
      await onSubmit({
        ...(rule ? { id: rule.id } : {}),
        name: ruleName(current, project),
        projectId: current.projectId,
        enabled: current.enabled,
        trigger: current.trigger,
        actions: current.actions,
      })
      close()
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

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={rule ? 'Edit automation' : 'Create automation'}
      description="When the trigger happens in the project, the actions run in order."
      initialFocusRef={nameRef}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Input
          ref={nameRef}
          label="Name (optional)"
          placeholder="Leave empty to name it after the rule"
          value={current.name}
          maxLength={NAME_MAX}
          error={errors.name}
          onChange={(e) => update({ ...current, name: e.target.value })}
        />
        <Select
          label="Project"
          required
          value={current.projectId}
          error={errors.projectId}
          onChange={(e) =>
            update(moveDraftToProject(current, projectOf(e.target.value)))
          }
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.space}
            </option>
          ))}
        </Select>

        <fieldset className="rounded-xl border border-border bg-page p-4">
          <legend className="flex items-center gap-2 px-1 text-sm font-semibold">
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-brand-subtle text-brand">
              <Zap aria-hidden="true" className="size-3.5" />
            </span>
            When
          </legend>
          <Select
            aria-label="Trigger"
            value={current.trigger.type}
            onChange={(e) =>
              update({
                ...current,
                trigger: newTrigger(e.target.value, project),
              })
            }
          >
            {TRIGGERS.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </Select>
          <StepFields
            def={triggerDef(current.trigger.type)}
            step={current.trigger}
            project={project}
            errors={errors.trigger}
            labelPrefix="Trigger"
            onConfig={(config) =>
              update({ ...current, trigger: { ...current.trigger, config } })
            }
          />
        </fieldset>

        <fieldset className="rounded-xl border border-border bg-page p-4">
          <legend className="flex items-center gap-2 px-1 text-sm font-semibold">
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-success-subtle text-success">
              <Workflow aria-hidden="true" className="size-3.5" />
            </span>
            Do these actions
          </legend>
          <ol className="space-y-3">
            {current.actions.map((action, index) => {
              const n = index + 1
              return (
                <li
                  key={action.id}
                  className="rounded-lg border border-border bg-surface p-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-page text-xs font-semibold text-fg-secondary"
                    >
                      {n}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Select
                        aria-label={`Action ${n}`}
                        value={action.type}
                        onChange={(e) =>
                          setAction(index, {
                            ...newAction(e.target.value, project),
                            id: action.id,
                          })
                        }
                      >
                        {ACTIONS.map((a) => (
                          <option key={a.type} value={a.type}>
                            {a.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      aria-label={`Move action ${n} up`}
                      disabled={index === 0}
                      onClick={() => moveAction(index, -1)}
                    >
                      <ArrowUp aria-hidden="true" className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      aria-label={`Move action ${n} down`}
                      disabled={index === current.actions.length - 1}
                      onClick={() => moveAction(index, 1)}
                    >
                      <ArrowDown aria-hidden="true" className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={`${ICON_BUTTON} hover:text-danger`}
                      aria-label={`Remove action ${n}`}
                      disabled={current.actions.length === 1}
                      onClick={() =>
                        update({
                          ...current,
                          actions: current.actions.filter(
                            (_, i) => i !== index,
                          ),
                        })
                      }
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                  <StepFields
                    def={actionDef(action.type)}
                    step={action}
                    project={project}
                    errors={errors.actions?.[action.id]}
                    labelPrefix={`Action ${n}`}
                    onConfig={(config) =>
                      setAction(index, { ...action, config })
                    }
                  />
                </li>
              )
            })}
          </ol>
          <button
            type="button"
            disabled={current.actions.length >= MAX_ACTIONS}
            onClick={() =>
              update({
                ...current,
                actions: [
                  ...current.actions,
                  newAction(ACTIONS[0].type, project),
                ],
              })
            }
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-brand hover:bg-brand-subtle disabled:cursor-not-allowed disabled:text-fg-muted disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add action
          </button>
          <p className="mt-1 text-xs text-fg-muted">
            {current.actions.length} of {MAX_ACTIONS} actions
          </p>
          {errors.form && (
            <p className="mt-2 text-sm text-danger">{errors.form}</p>
          )}
        </fieldset>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={current.enabled}
            onChange={(e) => update({ ...current, enabled: e.target.checked })}
          />
          Turn on after saving
        </label>

        <DialogActions
          onCancel={close}
          submitLabel={rule ? 'Save changes' : 'Create automation'}
          isLoading={saving}
          error={submitError}
        />
      </form>
    </Dialog>
  )
}

export default RuleBuilderDialog
