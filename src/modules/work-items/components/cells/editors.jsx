import { Paperclip, X } from 'lucide-react'
import PopoverEditor from '@/modules/work-items/components/cells/PopoverEditor'
import {
  PILL,
  SWATCH,
} from '@/modules/work-items/components/cells/optionColors'
import { optionsOf } from '@/modules/work-items/model/fieldTypes/common'
import { recordsOf } from '@/modules/work-items/model/fieldTypes/connect'
import { createLocalAttachment } from '@/modules/work-items/model/fieldTypes/files'
import { asList } from '@/modules/work-items/model/fieldTypes/options'
import Avatar from '@/shared/ui/Avatar'
import Checkbox from '@/shared/ui/Checkbox'
import Input from '@/shared/ui/Input'
import { coerceValue } from '@/modules/work-items/model/fieldTypes'

// Cell editors for the column types that need a panel. Each gets
// `{ field, ctx, value, commit, cancel, label }` and renders a PopoverEditor, so
// validation is the model's (`coerceValue`) and the grid only receives valid
// values. The simple types (text, number, date) use the shared grid editors.

const coerceFor = (field, ctx) => (draft) => coerceValue(field, draft, ctx)

/** A list of choices: one (click to choose) or several (tick, then Done). */
function ChoiceList({ items, selected, multiple, onChange, renderLabel }) {
  const has = (v) => selected.includes(v)
  const toggle = (v) =>
    onChange(has(v) ? selected.filter((x) => x !== v) : [...selected, v])
  if (items.length === 0) {
    return <p className="text-fg-muted">Nothing to choose from.</p>
  }
  return (
    <ul
      role="listbox"
      aria-multiselectable={multiple || undefined}
      className="max-h-56 space-y-0.5 overflow-auto"
    >
      {items.map((item, index) => (
        <li key={item.value}>
          {multiple ? (
            <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 hover:bg-page">
              <Checkbox
                checked={has(item.value)}
                onChange={() => toggle(item.value)}
                autoFocus={index === 0}
              />
              {renderLabel(item)}
            </label>
          ) : (
            <button
              type="button"
              role="option"
              aria-selected={has(item.value)}
              autoFocus={index === 0}
              onClick={() => onChange(has(item.value) ? [] : [item.value])}
              className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-page focus-visible:outline-2 focus-visible:outline-focus ${has(item.value) ? 'bg-brand-subtle' : ''}`}
            >
              {renderLabel(item)}
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

const optionLabel = (item) => (
  <span
    className={`inline-flex items-center gap-2 rounded-full border px-2 py-0.5 text-xs font-medium ${PILL[item.color] ?? PILL.gray}`}
  >
    <span
      className={`size-2 rounded-full ${SWATCH[item.color] ?? SWATCH.gray}`}
      aria-hidden="true"
    />
    {item.label}
  </span>
)

/** Status, Priority and Dropdown: pick from the configured options. */
export function OptionsEditor({ field, ctx, value, commit, cancel, label }) {
  const multiple = Boolean(field.config?.multiple)
  const options = optionsOf(field)
  const initial = asList(value)
  return (
    <PopoverEditor
      label={label}
      initial={initial}
      coerce={(draft) =>
        coerceFor(field, ctx)(multiple ? draft : (draft[0] ?? null))
      }
      commit={commit}
      cancel={cancel}
      display={options.find((o) => o.value === initial[0])?.label ?? ''}
    >
      {(draft, setDraft, done) => (
        <>
          <ChoiceList
            items={options}
            selected={draft}
            multiple={multiple}
            onChange={(next) => {
              setDraft(next)
              if (!multiple) done(next) // a single choice commits at once
            }}
            renderLabel={optionLabel}
          />
          {!multiple && (
            <button
              type="button"
              className="text-xs text-fg-muted underline"
              onClick={() => done([])}
            >
              Clear
            </button>
          )}
        </>
      )}
    </PopoverEditor>
  )
}

/** People: pick project members, with avatars. */
export function PeopleEditor({ field, ctx, value, commit, cancel, label }) {
  const multiple = Boolean(field.config?.multiple)
  const people = ctx.people ?? field.options ?? []
  const initial = asList(value)
  return (
    <PopoverEditor
      label={label}
      initial={initial}
      coerce={(draft) =>
        coerceFor(field, ctx)(multiple ? draft : (draft[0] ?? null))
      }
      commit={commit}
      cancel={cancel}
      display={people.find((p) => p.value === initial[0])?.label ?? ''}
    >
      {(draft, setDraft, done) => (
        <>
          <ChoiceList
            items={people}
            selected={draft}
            multiple={multiple}
            onChange={(next) => {
              setDraft(next)
              if (!multiple) done(next)
            }}
            renderLabel={(p) => (
              <span className="flex items-center gap-2">
                <Avatar name={p.label} size="sm" decorative />
                {p.label}
              </span>
            )}
          />
          {!multiple && (
            <button
              type="button"
              className="text-xs text-fg-muted underline"
              onClick={() => done([])}
            >
              Clear
            </button>
          )}
        </>
      )}
    </PopoverEditor>
  )
}

/** Timeline: a start and an end date. */
export function TimelineEditor({ field, ctx, value, commit, cancel, label }) {
  return (
    <PopoverEditor
      label={label}
      initial={{ start: value?.start ?? '', end: value?.end ?? '' }}
      coerce={coerceFor(field, ctx)}
      commit={commit}
      cancel={cancel}
      display={value ? `${value.start} – ${value.end}` : ''}
    >
      {(draft, setDraft) => (
        <div className="space-y-2">
          <Input
            label="Start"
            type="date"
            autoFocus
            value={draft.start}
            onChange={(e) => setDraft({ ...draft, start: e.target.value })}
          />
          <Input
            label="End"
            type="date"
            value={draft.end}
            min={draft.start || undefined}
            onChange={(e) => setDraft({ ...draft, end: e.target.value })}
          />
          <button
            type="button"
            className="text-xs text-fg-muted underline"
            onClick={() => setDraft({ start: '', end: '' })}
          >
            Clear
          </button>
        </div>
      )}
    </PopoverEditor>
  )
}

/** Document: a title and a web address. */
export function DocumentEditor({ field, ctx, value, commit, cancel, label }) {
  return (
    <PopoverEditor
      label={label}
      initial={{ title: value?.title ?? '', url: value?.url ?? '' }}
      coerce={coerceFor(field, ctx)}
      commit={commit}
      cancel={cancel}
      display={value?.title || value?.url || ''}
      note="This links to a document that already exists. Nothing is created or uploaded."
    >
      {(draft, setDraft) => (
        <div className="space-y-2">
          <Input
            label="Web address"
            type="url"
            autoFocus
            placeholder="https://"
            value={draft.url}
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
          />
          <Input
            label="Title (optional)"
            value={draft.title}
            maxLength={200}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <button
            type="button"
            className="text-xs text-fg-muted underline"
            onClick={() => setDraft({ title: '', url: '' })}
          >
            Remove link
          </button>
        </div>
      )}
    </PopoverEditor>
  )
}

const size = (bytes) =>
  typeof bytes !== 'number'
    ? ''
    : bytes < 1024
      ? `${bytes} B`
      : bytes < 1048576
        ? `${Math.round(bytes / 1024)} KB`
        : `${(bytes / 1048576).toFixed(1)} MB`

/** Files: choose files from this computer (metadata only) and remove attachments. */
export function FilesEditor({ field, ctx, value, commit, cancel, label }) {
  const initial = value ?? []
  return (
    <PopoverEditor
      label={label}
      initial={initial}
      coerce={coerceFor(field, ctx)}
      commit={commit}
      cancel={cancel}
      display={initial.length ? `${initial.length} file(s)` : ''}
      note="Selected files are only listed in this browser session. Nothing is uploaded or saved to a server."
    >
      {(draft, setDraft) => (
        <div className="space-y-2">
          <ul className="max-h-40 space-y-1 overflow-auto">
            {draft.map((file) => (
              <li key={file.id} className="flex items-center gap-2">
                <Paperclip
                  className="size-4 shrink-0 text-fg-muted"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="text-xs text-fg-muted">{size(file.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() =>
                    setDraft(draft.filter((f) => f.id !== file.id))
                  }
                  className="rounded p-0.5 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
            {draft.length === 0 && (
              <li className="text-fg-muted">No files attached.</li>
            )}
          </ul>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border-control px-3 py-1.5 font-semibold text-fg-secondary hover:bg-page focus-within:outline-2 focus-within:outline-focus">
            Choose files
            <input
              type="file"
              multiple
              autoFocus
              className="sr-only"
              onChange={(e) => {
                const picked = [...e.target.files].map(createLocalAttachment)
                setDraft([...draft, ...picked])
                e.target.value = ''
              }}
            />
          </label>
        </div>
      )}
    </PopoverEditor>
  )
}

/** Connect boards: choose records of the connected project (development fixtures). */
export function ConnectEditor({ field, ctx, value, commit, cancel, label }) {
  const records = recordsOf(field, ctx).map((r) => ({
    value: r.id,
    label: r.title,
  }))
  const initial = asList(value)
  return (
    <PopoverEditor
      label={label}
      initial={initial}
      coerce={coerceFor(field, ctx)}
      commit={commit}
      cancel={cancel}
      display={initial.length ? `${initial.length} linked` : ''}
      note="Linkable records are sample data until a backend provides them."
    >
      {(draft, setDraft) => (
        <ChoiceList
          items={records}
          selected={draft}
          multiple
          onChange={setDraft}
          renderLabel={(r) => r.label}
        />
      )}
    </PopoverEditor>
  )
}
