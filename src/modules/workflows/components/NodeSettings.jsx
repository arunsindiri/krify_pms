import { useId, useRef, useState } from 'react'
import { Braces, Copy, Plus, Trash2, TriangleAlert, X } from 'lucide-react'
import {
  OPERATORS,
  nodeType,
  operatorDef,
  readable,
  visibleFields,
} from '@/modules/workflows/model/nodeCatalog'
import {
  NODE_NAME_MAX,
  availableData,
  dataToken,
} from '@/modules/workflows/model/workflowGraph'
import NodeIcon from '@/modules/workflows/components/NodeIcon'
import { toneOf } from '@/modules/workflows/components/nodeIcons'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const CONTROL = `block w-full rounded-lg border border-border-control bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-muted ${FOCUS}`
const ICON_BUTTON = `inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-page hover:text-fg ${FOCUS}`
const LINK_BUTTON = `inline-flex items-center gap-1 rounded text-sm font-medium text-brand hover:underline ${FOCUS}`

// The data of earlier nodes, to put into a field: n8n's "drag a field from
// the input" as a list. Choosing a field inserts its expression.
function DataPicker({ groups, onInsert, onClose }) {
  if (!groups.length) {
    return (
      <div className="mt-1 rounded-lg border border-border bg-surface p-3 text-xs text-fg-muted shadow-md">
        No data yet. Connect this node after a trigger or another step to use
        its data.
        <button
          type="button"
          className={`ml-2 ${LINK_BUTTON} text-xs`}
          onClick={onClose}
        >
          Close
        </button>
      </div>
    )
  }
  return (
    <div
      role="group"
      aria-label="Data from earlier steps"
      className="mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-md"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }
      }}
    >
      {groups.map(({ node, fields }) => (
        <div key={node.id} className="py-1">
          <p className="px-3 py-1 text-xs font-semibold text-fg-muted">
            {node.name}
          </p>
          {fields.map((f) => (
            <button
              key={f.path}
              type="button"
              onClick={() => onInsert(dataToken(node.name, f.path))}
              className={`flex w-full items-baseline gap-2 px-3 py-1.5 text-left text-sm hover:bg-page ${FOCUS}`}
              aria-label={`Insert ${f.label} from ${node.name}`}
            >
              <span className="text-fg">{f.label}</span>
              <span className="ml-auto truncate text-xs text-fg-muted">
                {f.example}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * A text setting that can use data from earlier steps, through the
 * "Insert data" button. One line, several lines, or code.
 */
function ExpressionInput({
  label,
  hideLabel,
  value,
  onChange,
  multiline,
  code,
  placeholder,
  error,
  dataGroups,
  expression = true,
}) {
  const id = useId()
  const ref = useRef(null)
  const [picking, setPicking] = useState(false)
  const insert = (token) => {
    const el = ref.current
    const text = String(value ?? '')
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    onChange(`${text.slice(0, start)}${token}${text.slice(end)}`)
    setPicking(false)
    requestAnimationFrame(() => {
      el?.focus()
      const at = start + token.length
      el?.setSelectionRange?.(at, at)
    })
  }
  const Tag = multiline || code ? 'textarea' : 'input'
  const usesData = /\{\{.*\}\}/.test(String(value ?? ''))
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center gap-2">
        <label
          htmlFor={id}
          className={hideLabel ? 'sr-only' : 'text-sm font-semibold text-fg'}
        >
          {label}
        </label>
        {expression && (
          <button
            type="button"
            aria-expanded={picking}
            aria-label={`Insert data into ${label}`}
            title="Use data from an earlier step"
            onClick={() => setPicking((p) => !p)}
            className={`ml-auto inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-xs font-medium text-fg-muted hover:bg-page hover:text-brand ${FOCUS}`}
          >
            <Braces aria-hidden="true" className="size-3.5" />
            Data
          </button>
        )}
      </div>
      <Tag
        ref={ref}
        id={id}
        value={value ?? ''}
        placeholder={placeholder}
        rows={code ? 6 : multiline ? 3 : undefined}
        spellCheck={code ? false : undefined}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL} ${code ? 'font-mono text-xs' : ''} ${error ? 'border-danger' : ''}`}
      />
      {usesData && !code && (
        <p className="mt-1 text-xs break-words text-fg-muted">
          Uses: {readable(value)}
        </p>
      )}
      {picking && (
        <DataPicker
          groups={dataGroups}
          onInsert={insert}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

function RemoveRow({ label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={ICON_BUTTON}
      onClick={onClick}
    >
      <X aria-hidden="true" className="size-4" />
    </button>
  )
}

function ConditionsField({ field, value, onChange, dataGroups }) {
  const rows = value ?? []
  const set = (i, row) => onChange(rows.map((r, j) => (j === i ? row : r)))
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-semibold">{field.label}</legend>
      {rows.map((row, i) => {
        const op = operatorDef(row.op)
        return (
          <div
            key={i}
            className="space-y-2 rounded-lg border border-border bg-page/50 p-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-fg-muted">
                Condition {i + 1}
              </span>
              <RemoveRow
                label={`Remove condition ${i + 1}`}
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
              />
            </div>
            <ExpressionInput
              label={`Condition ${i + 1} value`}
              hideLabel
              placeholder="Value, e.g. data from the trigger"
              value={row.left}
              dataGroups={dataGroups}
              onChange={(left) => set(i, { ...row, left })}
            />
            <select
              aria-label={`Condition ${i + 1} operator`}
              value={row.op}
              onChange={(e) => set(i, { ...row, op: e.target.value })}
              className={CONTROL}
            >
              {OPERATORS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            {!op?.unary && (
              <ExpressionInput
                label={`Condition ${i + 1} compare to`}
                hideLabel
                placeholder="Compare to"
                value={row.right}
                dataGroups={dataGroups}
                onChange={(right) => set(i, { ...row, right })}
              />
            )}
          </div>
        )
      })}
      <button
        type="button"
        className={LINK_BUTTON}
        onClick={() =>
          onChange([...rows, { left: '', op: 'equals', right: '' }])
        }
      >
        <Plus aria-hidden="true" className="size-4" />
        Add condition
      </button>
    </fieldset>
  )
}

function CasesField({ field, value, onChange }) {
  const rows = value ?? []
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold">{field.label}</legend>
      <p className="text-xs text-fg-muted">
        Each path gets the items whose value matches. The rest go to
        “Otherwise”.
      </p>
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-1">
          <input
            aria-label={`Path ${i + 1} matches`}
            placeholder={`Path ${i + 1} matches…`}
            value={row}
            onChange={(e) =>
              onChange(rows.map((r, j) => (j === i ? e.target.value : r)))
            }
            className={CONTROL}
          />
          <RemoveRow
            label={`Remove path ${i + 1}`}
            onClick={() => onChange(rows.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <button
        type="button"
        className={LINK_BUTTON}
        disabled={rows.length >= 10}
        onClick={() => onChange([...rows, ''])}
      >
        <Plus aria-hidden="true" className="size-4" />
        Add path
      </button>
    </fieldset>
  )
}

function PairsField({ field, value, onChange, dataGroups }) {
  const rows = value ?? []
  const set = (i, row) => onChange(rows.map((r, j) => (j === i ? row : r)))
  const noun = field.key === 'headers' ? 'header' : 'field'
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold">{field.label}</legend>
      {rows.map((row, i) => (
        <div
          key={i}
          className="space-y-2 rounded-lg border border-border bg-page/50 p-2.5"
        >
          <div className="flex items-center gap-1">
            <input
              aria-label={`${field.label} ${i + 1} name`}
              placeholder="Name"
              value={row.key}
              onChange={(e) => set(i, { ...row, key: e.target.value })}
              className={CONTROL}
            />
            <RemoveRow
              label={`Remove ${noun} ${i + 1}`}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
            />
          </div>
          <ExpressionInput
            label={`${field.label} ${i + 1} value`}
            hideLabel
            placeholder="Value"
            value={row.value}
            dataGroups={dataGroups}
            onChange={(v) => set(i, { ...row, value: v })}
          />
        </div>
      ))}
      <button
        type="button"
        className={LINK_BUTTON}
        onClick={() => onChange([...rows, { key: '', value: '' }])}
      >
        <Plus aria-hidden="true" className="size-4" />
        Add {noun}
      </button>
    </fieldset>
  )
}

function Field({ field, config, onChange, projects, dataGroups }) {
  const value = config[field.key]
  const set = (v) => onChange(field.key, v)
  if (field.kind === 'conditions')
    return (
      <ConditionsField
        field={field}
        value={value}
        onChange={set}
        dataGroups={dataGroups}
      />
    )
  if (field.kind === 'cases')
    return <CasesField field={field} value={value} onChange={set} />
  if (field.kind === 'pairs')
    return (
      <PairsField
        field={field}
        value={value}
        onChange={set}
        dataGroups={dataGroups}
      />
    )
  if (
    field.kind === 'text' ||
    field.kind === 'textarea' ||
    field.kind === 'code'
  ) {
    return (
      <ExpressionInput
        label={field.label}
        value={value}
        placeholder={field.placeholder}
        multiline={field.kind === 'textarea'}
        code={field.kind === 'code'}
        expression={Boolean(field.expression)}
        dataGroups={dataGroups}
        onChange={set}
      />
    )
  }
  if (field.kind === 'number') {
    return (
      <Input
        label={field.label}
        type="number"
        min={field.min}
        max={field.max}
        value={value ?? ''}
        onChange={(e) =>
          set(e.target.value === '' ? '' : Number(e.target.value))
        }
      />
    )
  }
  if (field.kind === 'select') {
    return (
      <Select
        label={field.label}
        value={value ?? field.default ?? ''}
        onChange={(e) => set(e.target.value)}
      >
        {field.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    )
  }
  // project, section, member
  const project =
    field.kind === 'project'
      ? null
      : projects.find((p) => p.id === config[field.projectField])
  const options =
    field.kind === 'project'
      ? projects
      : field.kind === 'section'
        ? (project?.sections ?? [])
        : (project?.members ?? [])
  const needsProject = field.kind !== 'project' && !project
  return (
    <Select
      label={field.label}
      value={value ?? ''}
      disabled={needsProject}
      helperText={needsProject ? 'Choose a project first.' : undefined}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">
        {field.anyLabel ?? `Choose a ${field.label.toLowerCase()}`}
      </option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </Select>
  )
}

/**
 * The settings of the selected node: its name, its fields, what is still
 * missing, and delete / duplicate.
 */
function NodeSettings({
  workflow,
  node,
  projects,
  issues,
  onConfig,
  onRename,
  onDuplicate,
  onDelete,
  onClose,
}) {
  const def = nodeType(node.type)
  const [name, setName] = useState(node.name)
  const [nameError, setNameError] = useState('')
  const config = node.config ?? {}
  const dataGroups = availableData(workflow, node.id)
  const commitName = () => {
    const error = onRename(name)
    setNameError(error ?? '')
    if (!error) setName((n) => n.trim())
  }
  const change = (key, value) => {
    const next = { ...config, [key]: value }
    // a new project makes its section and member choices invalid
    for (const f of def?.fields ?? []) {
      if (f.projectField === key) next[f.key] = ''
    }
    onConfig(next)
  }

  return (
    <section
      aria-label={`${node.name} settings`}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex items-start gap-3 border-b border-border px-4 py-3">
        <span
          aria-hidden="true"
          className={`mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${toneOf(def?.group)}`}
        >
          <NodeIcon type={node.type} className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <input
            aria-label="Node name"
            value={name}
            maxLength={NODE_NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commitName()
              }
            }}
            aria-invalid={nameError ? true : undefined}
            className={`h-8 w-full rounded-md border border-transparent bg-transparent px-1.5 text-base font-semibold hover:border-border-control ${FOCUS} ${nameError ? 'border-danger' : ''}`}
          />
          {nameError ? (
            <p role="alert" className="px-1.5 text-xs text-danger">
              {nameError}
            </p>
          ) : (
            <p className="px-1.5 text-xs text-fg-muted">
              {def?.label ?? 'Unknown node'} · {def?.description}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="Close node settings"
          onClick={onClose}
          className={ICON_BUTTON}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {issues.length > 0 && (
          <div
            role="status"
            className="rounded-lg border border-danger/40 bg-danger-subtle px-3 py-2 text-sm text-danger"
          >
            <p className="flex items-center gap-1.5 font-semibold">
              <TriangleAlert aria-hidden="true" className="size-4" />
              Fix before activating
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
              {issues.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        {node.type === 'trigger.webhook' && (
          <div className="rounded-lg border border-border bg-page px-3 py-2 text-xs text-fg-secondary">
            <p className="font-semibold text-fg">Webhook URL</p>
            <p className="mt-1 font-mono break-all">
              …/webhook/{config.path || '<path>'}
            </p>
            <p className="mt-1 text-fg-muted">
              The full test and production URLs appear once the workflow server
              is connected.
            </p>
          </div>
        )}

        {visibleFields(def, config).map((field) => (
          <Field
            key={field.key}
            field={field}
            config={config}
            projects={projects}
            dataGroups={dataGroups}
            onChange={change}
          />
        ))}
        {def && !visibleFields(def, config).length && (
          <p className="text-sm text-fg-muted">This node has no settings.</p>
        )}
        {def?.passThrough && (
          <p className="text-xs text-fg-muted">
            The data from the step before passes through this node unchanged.
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border px-4 py-3">
        <button type="button" className={LINK_BUTTON} onClick={onDuplicate}>
          <Copy aria-hidden="true" className="size-4" />
          Duplicate
        </button>
        <button
          type="button"
          className={`ml-auto inline-flex items-center gap-1 rounded text-sm font-medium text-danger hover:underline ${FOCUS}`}
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          Delete node
        </button>
      </div>
    </section>
  )
}

export default NodeSettings
