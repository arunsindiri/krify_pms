import { DISPLAYS } from '@/modules/work-items/components/cells/displays'
import {
  ConnectEditor,
  DocumentEditor,
  FilesEditor,
  OptionsEditor,
  PeopleEditor,
  TimelineEditor,
} from '@/modules/work-items/components/cells/editors'
import {
  DateEditor,
  NumberEditor,
  SelectEditor,
  TextEditor,
} from '@/shared/ui/data-grid/editors'

// Which display and which editor each column type uses in the grid. The model
// says what a type *is* (fieldTypes/); this says how it looks and is edited.
// Types without an editor (Checkbox toggles in place; Formula and Extract info
// are read-only) are simply absent from EDITORS.

function parseTags(text) {
  return text
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

const EDITORS = {
  status: OptionsEditor,
  priority: OptionsEditor,
  dropdown: OptionsEditor,
  people: PeopleEditor,
  timeline: TimelineEditor,
  document: DocumentEditor,
  files: FilesEditor,
  connect: ConnectEditor,
  number: (p) => <NumberEditor {...p} />,
  date: (p) => <DateEditor {...p} />,
  text: (p) => <TextEditor {...p} />,
  // legacy types
  select: ({ field, ...p }) => (
    <SelectEditor
      {...p}
      options={[{ value: '', label: '(none)' }, ...(field.options ?? [])]}
    />
  ),
  person: ({ field, ...p }) => (
    <SelectEditor
      {...p}
      options={[{ value: '', label: '(none)' }, ...(field.options ?? [])]}
    />
  ),
  tags: (p) => (
    <TextEditor
      {...p}
      value={(p.value ?? []).join(', ')}
      commit={(t) => p.commit(parseTags(t))}
    />
  ),
}

/** The cell content of a column for one task. */
export function renderCell(field, { data, value }, env) {
  const Display = DISPLAYS[field.type] ?? DISPLAYS.text
  return (
    <Display
      field={field}
      value={value}
      item={data}
      ctx={env.ctx}
      readOnly={!env.onItemChange || !env.isEditable(data, field)}
      onChange={(itemId, next) =>
        env.onItemChange({ itemId, fieldId: field.id, value: next })
      }
    />
  )
}

/** The editor render function for a column, or undefined when it has none. */
export function editorFor(field, env) {
  const Editor = EDITORS[field.type]
  if (!Editor || field.editable === false) return undefined
  return (context) => <Editor {...context} field={field} ctx={env.ctx} />
}
