import { useState } from 'react'
import { Copy, Plus, Trash2, TriangleAlert, X } from 'lucide-react'
import {
  OPERATORS,
  PROJECT_OWNER,
  nodeType,
  operatorDef,
  visibleFields,
} from '@/modules/workflows/model/nodeCatalog'
import { usesData } from '@/modules/workflows/model/taskChoice'
import {
  NODE_NAME_MAX,
  availableData,
  dataToken,
  fieldOf,
} from '@/modules/workflows/model/workflowGraph'
import DateField from '@/modules/workflows/components/DateField'
import ExpressionInput from '@/modules/workflows/components/ExpressionInput'
import NodeIcon from '@/modules/workflows/components/NodeIcon'
import { toneOf } from '@/modules/workflows/components/nodeIcons'
import {
  CONTROL,
  FOCUS,
  ICON_BUTTON,
  LINK_BUTTON,
} from '@/modules/workflows/components/settingsStyles'
import TaskField from '@/modules/workflows/components/TaskField'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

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
  if (field.kind === 'text' || field.kind === 'textarea') {
    return (
      <ExpressionInput
        label={field.label}
        value={value}
        placeholder={field.placeholder}
        multiline={field.kind === 'textarea'}
        expression={Boolean(field.expression)}
        dataGroups={dataGroups}
        onChange={set}
      />
    )
  }
  if (field.kind === 'date') {
    return (
      <DateField
        label={field.label}
        value={value}
        dataGroups={dataGroups}
        onChange={set}
      />
    )
  }
  if (field.kind === 'task') {
    const project = projects.find((p) => p.id === config[field.searchIn])
    return (
      <TaskField
        label={field.label}
        value={value}
        project={project}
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
  if (field.kind === 'fieldValue') {
    // drawn as the chosen custom field needs it
    const custom = fieldOf(field, config, projects)
    if (custom?.type === 'date')
      return (
        <DateField
          key={custom.id}
          label={field.label}
          value={value}
          dataGroups={dataGroups}
          onChange={set}
        />
      )
    if (custom?.type === 'dropdown' && !usesData(value))
      return (
        <Select
          label={field.label}
          value={value ?? ''}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Choose a value</option>
          {custom.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      )
    return (
      <ExpressionInput
        key={custom?.id}
        label={field.label}
        value={value}
        expression
        dataGroups={dataGroups}
        onChange={set}
      />
    )
  }
  // project, section, status, custom field, member
  const project =
    field.kind === 'project'
      ? null
      : projects.find((p) => p.id === config[field.projectField])
  // the project or section that an earlier step made or is about
  const fromSteps = dataGroups
    .filter(({ fields }) => fields.some((f) => f.path === field.offersData))
    .map(({ node }) => ({
      id: dataToken(node.name, field.offersData),
      name: `${field.label} of “${node.name}”`,
    }))
  const options = {
    project: projects,
    section: project?.sections ?? [],
    status: project?.statuses ?? [],
    field: project?.fields ?? [],
    member: [
      ...(field.offersOwner ? [PROJECT_OWNER] : []),
      ...(project?.members ?? []),
    ],
  }[field.kind]
  const needsProject =
    field.kind !== 'project' &&
    !project &&
    !usesData(config[field.projectField])
  return (
    <Select
      label={field.label}
      value={value ?? ''}
      disabled={needsProject}
      helperText={
        needsProject
          ? 'Choose a project first.'
          : field.kind === 'field' && !options.length
            ? 'This project has no custom fields.'
            : undefined
      }
      onChange={(e) => set(e.target.value)}
    >
      <option value="">
        {field.anyLabel ?? `Choose a ${field.label.toLowerCase()}`}
      </option>
      {[...fromSteps, ...options].map((o) => (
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
      if (f.projectField === key || f.fieldKey === key) next[f.key] = ''
      // … and a task chosen from the old one (not data of an earlier step)
      if (f.searchIn === key && !usesData(next[f.key])) next[f.key] = ''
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
