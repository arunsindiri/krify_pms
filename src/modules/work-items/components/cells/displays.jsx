import {
  Calendar,
  FileText,
  Flag,
  Link2,
  Paperclip,
  Sparkles,
} from 'lucide-react'
import { optionsOf } from '@/modules/work-items/model/fieldTypes/common'
import { computeFormula } from '@/modules/work-items/model/fieldTypes/formula'
import { asList } from '@/modules/work-items/model/fieldTypes/options'
import { recordsOf } from '@/modules/work-items/model/fieldTypes/connect'
import {
  FLAG,
  PILL,
  hexPillStyle,
  isHexColor,
} from '@/modules/work-items/components/cells/optionColors'
import { formatShortDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'
import Badge from '@/shared/ui/Badge'
import Checkbox from '@/shared/ui/Checkbox'
import { getFieldType } from '@/modules/work-items/model/fieldTypes'

// How each column type shows its value inside a grid cell. Every display gets
// `{ field, value, item, ctx, onChange, readOnly }`; `ctx` is the project's
// `{ fields, people, links }`. Displays only read: editing is in editors.jsx.

const optionOf = (field, value) =>
  optionsOf(field).find((o) => o.value === value)

function Pill({ option }) {
  const hex = isHexColor(option.color)
  return (
    <span
      style={hex ? hexPillStyle(option.color) : undefined}
      className={`inline-flex max-w-full items-center truncate rounded-full border px-2 py-0.5 text-xs font-medium ${hex ? '' : (PILL[option.color] ?? PILL.gray)}`}
    >
      {option.label}
    </span>
  )
}

function Pills({ field, value }) {
  const options = asList(value)
    .map((v) => optionOf(field, v))
    .filter(Boolean)
  return (
    <span className="flex gap-1 overflow-hidden">
      {options.map((option) => (
        <Pill key={option.value} option={option} />
      ))}
    </span>
  )
}

function StatusDisplay({ field, value }) {
  const option = optionOf(field, value)
  return option ? <Pill option={option} /> : null
}

function PriorityDisplay({ field, value }) {
  const option = optionOf(field, value)
  if (!option) return null
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${FLAG[option.color] ?? FLAG.gray}`}
    >
      <Flag className="size-3.5 fill-current" aria-hidden="true" />
      <span className="text-fg">{option.label}</span>
    </span>
  )
}

function PeopleDisplay({ field, value, ctx }) {
  const people = ctx.people ?? field.options ?? []
  const chosen = asList(value)
    .map((v) => people.find((p) => p.value === v))
    .filter(Boolean)
  if (chosen.length === 0) return null
  if (chosen.length === 1) {
    return (
      <span className="flex items-center gap-2">
        <Avatar name={chosen[0].label} size="sm" />
        <span className="truncate">{chosen[0].label}</span>
      </span>
    )
  }
  return (
    <span
      className="flex items-center"
      title={chosen.map((p) => p.label).join(', ')}
    >
      <span className="flex -space-x-1">
        {chosen.slice(0, 3).map((p) => (
          <Avatar
            key={p.value}
            name={p.label}
            size="sm"
            className="ring-2 ring-surface"
          />
        ))}
      </span>
      {chosen.length > 3 && (
        <span className="ml-1.5 text-xs text-fg-secondary">
          +{chosen.length - 3}
        </span>
      )}
    </span>
  )
}

function NumberDisplay({ field, value }) {
  return (
    <span className="block truncate text-right tabular-nums">
      {getFieldType('number').text(value, field)}
    </span>
  )
}

function DateDisplay({ field, value }) {
  if (field.display === 'short-date') {
    return (
      <span className="inline-flex items-center gap-2 text-fg-secondary">
        <Calendar className="size-4 text-fg-muted" aria-hidden="true" />
        {formatShortDate(value)}
      </span>
    )
  }
  return <span className="truncate">{value ?? ''}</span>
}

function TimelineDisplay({ value }) {
  if (!value) return null
  return (
    <span className="inline-flex items-center gap-2 text-fg-secondary">
      <Calendar className="size-4 text-fg-muted" aria-hidden="true" />
      {formatShortDate(value.start)} – {formatShortDate(value.end)}
    </span>
  )
}

function CheckboxDisplay({ field, value, item, onChange, readOnly }) {
  return (
    <span className="inline-flex w-4">
      <Checkbox
        aria-label={field.label}
        tabIndex={-1}
        data-grid-control=""
        className="mt-0"
        checked={Boolean(value)}
        disabled={readOnly}
        onChange={(event) => onChange(item.id, event.target.checked)}
      />
    </span>
  )
}

function FilesDisplay({ value }) {
  const list = value ?? []
  if (list.length === 0) return null
  return (
    <span
      className="inline-flex items-center gap-1.5 text-fg-secondary"
      title={list.map((f) => f.name).join(', ')}
    >
      <Paperclip className="size-4 text-fg-muted" aria-hidden="true" />
      <span className="truncate">
        {list.length === 1 ? list[0].name : `${list.length} files`}
      </span>
    </span>
  )
}

function DocumentDisplay({ value }) {
  if (!value) return null
  return (
    <a
      href={value.url}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      data-grid-control=""
      className="inline-flex max-w-full items-center gap-1.5 text-brand hover:underline"
    >
      <FileText className="size-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{value.title || value.url}</span>
    </a>
  )
}

function FormulaDisplay({ field, item, ctx }) {
  const result = computeFormula(field, item, ctx.fields ?? [])
  if (result.error) {
    return (
      <span className="truncate text-danger" title={result.error}>
        Error: {result.error}
      </span>
    )
  }
  if (result.value === null) return null
  return (
    <span className="block truncate text-right tabular-nums">
      {getFieldType('formula').text(result.value, field)}
    </span>
  )
}

function ConnectDisplay({ field, value, ctx }) {
  const records = recordsOf(field, ctx)
  const titles = asList(value).map(
    (id) => records.find((r) => r.id === id)?.title ?? id,
  )
  if (titles.length === 0) return null
  return (
    <span className="flex gap-1 overflow-hidden" title={titles.join(', ')}>
      <Link2 className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
      {titles.map((title) => (
        <Badge key={title}>{title}</Badge>
      ))}
    </span>
  )
}

function ExtractDisplay() {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-fg-muted"
      title="Extracting information needs a backend service that is not available yet."
    >
      <Sparkles className="size-4" aria-hidden="true" />
      Needs backend
    </span>
  )
}

function TextDisplay({ value }) {
  return <span className="truncate">{value ?? ''}</span>
}

// Legacy types
function SelectDisplay({ field, value }) {
  const option = optionOf(field, value)
  if (!option) return null
  if (field.display === 'flag') {
    return (
      <PriorityDisplay
        field={{
          ...field,
          config: {
            options: [{ ...option, color: LEGACY_TONES[option.tone] }],
          },
        }}
        value={value}
      />
    )
  }
  return <Badge variant={option.variant}>{option.label}</Badge>
}
const LEGACY_TONES = {
  danger: 'red',
  orange: 'orange',
  yellow: 'yellow',
  success: 'green',
}

function PersonDisplay(props) {
  return <PeopleDisplay {...props} />
}

function TagsDisplay({ value }) {
  return (
    <span className="flex gap-1 overflow-hidden">
      {(value ?? []).map((tag) => (
        <Badge key={tag}>{tag}</Badge>
      ))}
    </span>
  )
}

export const DISPLAYS = {
  status: StatusDisplay,
  priority: PriorityDisplay,
  dropdown: Pills,
  people: PeopleDisplay,
  number: NumberDisplay,
  date: DateDisplay,
  timeline: TimelineDisplay,
  checkbox: CheckboxDisplay,
  files: FilesDisplay,
  document: DocumentDisplay,
  formula: FormulaDisplay,
  connect: ConnectDisplay,
  extract: ExtractDisplay,
  text: TextDisplay,
  select: SelectDisplay,
  person: PersonDisplay,
  tags: TagsDisplay,
}
