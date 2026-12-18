import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { SWATCH } from '@/modules/work-items/components/cells/optionColors'
import {
  OPTION_COLORS,
  newOptionId,
} from '@/modules/work-items/model/fieldTypes/common'
import {
  formulaFromLabels,
  formulaToLabels,
} from '@/modules/work-items/model/fieldTypes/formula'
import Button from '@/shared/ui/Button'
import Checkbox from '@/shared/ui/Checkbox'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import Textarea from '@/shared/ui/Textarea'

// The type-specific part of the column setup dialog. Each editor receives
// `{ config, onChange, fields, links, field }` and edits the column's `config`
// as a whole; the model validates it (validateFieldDefinition).

/** Status, Priority and Dropdown: named options with colors, in order. */
function OptionsConfig({ config, onChange, typeId }) {
  const options = config.options ?? []
  const set = (next) => onChange({ ...config, options: next })
  const move = (i, d) => {
    const next = [...options]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    set(next)
  }
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-fg">
        {typeId === 'priority'
          ? 'Priority levels (most urgent first)'
          : typeId === 'status'
            ? 'Labels'
            : 'Options'}
      </legend>
      <ul className="space-y-2">
        {options.map((option, i) => (
          <li key={option.value} className="flex items-end gap-2">
            <span
              className={`mb-3 size-3 shrink-0 rounded-full ${SWATCH[option.color] ?? SWATCH.gray}`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <Input
                label={`Name of option ${i + 1}`}
                value={option.label}
                maxLength={60}
                onChange={(e) =>
                  set(
                    options.map((o, k) =>
                      k === i ? { ...o, label: e.target.value } : o,
                    ),
                  )
                }
              />
            </div>
            <div className="w-28">
              <Select
                label={`Color of option ${i + 1}`}
                value={option.color}
                onChange={(e) =>
                  set(
                    options.map((o, k) =>
                      k === i ? { ...o, color: e.target.value } : o,
                    ),
                  )
                }
              >
                {OPTION_COLORS.map((c) => (
                  <option key={c} value={c}>
                    {c[0].toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="mb-1 flex gap-1">
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Move option ${i + 1} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Move option ${i + 1} down`}
                disabled={i === options.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown className="size-4" aria-hidden="true" />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Remove option ${i + 1}`}
                disabled={options.length <= 1}
                onClick={() => set(options.filter((_, k) => k !== i))}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Button
        size="sm"
        variant="secondary"
        className="gap-1.5"
        onClick={() =>
          set([...options, { value: newOptionId(), label: '', color: 'gray' }])
        }
      >
        <Plus className="size-4" aria-hidden="true" /> Add option
      </Button>
      {typeId === 'dropdown' && (
        <Checkbox
          label="Allow choosing several options"
          checked={Boolean(config.multiple)}
          onChange={(e) => onChange({ ...config, multiple: e.target.checked })}
        />
      )}
    </fieldset>
  )
}

function PeopleConfig({ config, onChange }) {
  return (
    <Checkbox
      label="Allow assigning several people"
      checked={Boolean(config.multiple)}
      onChange={(e) => onChange({ ...config, multiple: e.target.checked })}
    />
  )
}

function NumberConfig({ config, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        label="Decimals"
        value={config.decimals ?? ''}
        onChange={(e) =>
          onChange({
            ...config,
            decimals: e.target.value === '' ? null : Number(e.target.value),
          })
        }
      >
        <option value="">As typed</option>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </Select>
      <Input
        label="Unit (optional)"
        value={config.unit ?? ''}
        maxLength={8}
        onChange={(e) => onChange({ ...config, unit: e.target.value })}
      />
    </div>
  )
}

/** Formula: edited with column names, stored with column ids. */
function FormulaConfig({ config, onChange, fields, field }) {
  const usable = useMemo(
    () =>
      fields.filter(
        (f) =>
          f.id !== field?.id && (f.type === 'number' || f.type === 'formula'),
      ),
    [fields, field],
  )
  const [text, setText] = useState(() =>
    formulaToLabels(config.expression, fields),
  )
  const { unknown } = formulaFromLabels(text, fields)
  return (
    <div className="space-y-3">
      <Textarea
        label="Formula"
        value={text}
        rows={3}
        maxLength={500}
        placeholder="{Price} * {Quantity}"
        helperText="Use +, -, *, /, %, parentheses, and SUM, AVG, MIN, MAX, ABS, ROUND."
        onChange={(e) => {
          setText(e.target.value)
          onChange({
            ...config,
            expression: formulaFromLabels(e.target.value, fields).expression,
          })
        }}
      />
      <p className="text-xs text-fg-muted">
        Number columns you can use:{' '}
        {usable.length
          ? usable.map((f) => `{${f.label}}`).join(', ')
          : 'none yet. Add a Numbers column first.'}
      </p>
      {unknown.length > 0 && (
        <p role="alert" className="text-sm text-danger">
          Unknown column{unknown.length > 1 ? 's' : ''}: {unknown.join(', ')}
        </p>
      )}
      <Select
        label="Decimals"
        value={config.decimals ?? ''}
        onChange={(e) =>
          onChange({
            ...config,
            decimals: e.target.value === '' ? null : Number(e.target.value),
          })
        }
      >
        <option value="">As calculated</option>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </Select>
    </div>
  )
}

function ConnectConfig({ config, onChange, links }) {
  return (
    <div className="space-y-2">
      <Select
        label="Project to connect"
        value={config.projectId}
        onChange={(e) => onChange({ ...config, projectId: e.target.value })}
      >
        <option value="">Choose a project</option>
        {links.map((l) => (
          <option key={l.projectId} value={l.projectId}>
            {l.projectName}
          </option>
        ))}
      </Select>
      <p className="text-xs text-fg-muted">
        The projects and records listed here are sample data. Linking real
        records needs a backend API.
      </p>
    </div>
  )
}

function ExtractConfig({ config, onChange, fields, field }) {
  return (
    <div className="space-y-3">
      <p
        role="note"
        className="rounded-lg border border-warning/25 bg-warning-subtle px-3 py-2 text-sm text-warning"
      >
        Extracting information needs a backend service that is not available
        yet. You can set the column up now; it stays empty until the service
        exists.
      </p>
      <Select
        label="Extract from"
        value={config.sourceFieldId}
        onChange={(e) => onChange({ ...config, sourceFieldId: e.target.value })}
      >
        <option value="">Choose a column</option>
        {fields
          .filter((f) => f.id !== field?.id && f.type !== 'extract')
          .map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
      </Select>
      <Textarea
        label="What to extract"
        value={config.instruction}
        rows={3}
        maxLength={500}
        placeholder="For example: the invoice total and due date"
        onChange={(e) => onChange({ ...config, instruction: e.target.value })}
      />
    </div>
  )
}

const EDITORS = {
  status: OptionsConfig,
  priority: OptionsConfig,
  dropdown: OptionsConfig,
  people: PeopleConfig,
  number: NumberConfig,
  formula: FormulaConfig,
  connect: ConnectConfig,
  extract: ExtractConfig,
}

/** The configuration editor of a column type, or null when it has none. */
export function ColumnConfigEditor({ typeId, ...props }) {
  const Editor = EDITORS[typeId]
  return Editor ? <Editor typeId={typeId} {...props} /> : null
}
