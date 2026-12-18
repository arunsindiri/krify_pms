// The field-type registry: the single place that says what each column type is
// and how it behaves. Pure (no React); the grid, the filters, the sorting and
// the "Add column" menu all read it, and a new type is one file plus one line
// here (and a cell in components/cells).
//
// A definition is:
//   id, label, description          what it is called and says
//   group                           where "Add column" lists it: 'essentials',
//                                   'super-useful' or 'more' (none: legacy, not offered)
//   defaultConfig()                 the configuration of a new column
//   validateConfig(config, { fields, field }) -> string[]
//   emptyValue                      the value of a task that has none
//   coerce(value, field, ctx)       -> { value } | { error }: validates and
//                                   normalizes a value a user entered
//   sortKey(value, field, ctx)      a comparable value for sorting
//   text(value, field, ctx)         plain text (search, accessibility)
//   readOnly?, compute?(item, field, ctx)   computed columns (Formula)
//   filterOptions?(field, ctx), matches?(value, expected, field)   filtering
//   backendRequired?                the column needs a service that does not exist
// `ctx` is { fields, people, links }: what a column may need from its project.
import {
  checkbox,
  date,
  number,
  tags,
  text,
} from '@/modules/work-items/model/fieldTypes/basic'
import { connect } from '@/modules/work-items/model/fieldTypes/connect'
import { document } from '@/modules/work-items/model/fieldTypes/document'
import { extract } from '@/modules/work-items/model/fieldTypes/extract'
import { files } from '@/modules/work-items/model/fieldTypes/files'
import { formula } from '@/modules/work-items/model/fieldTypes/formula'
import {
  dropdown,
  priority,
  select,
  status,
} from '@/modules/work-items/model/fieldTypes/options'
import { people, person } from '@/modules/work-items/model/fieldTypes/people'
import { timeline } from '@/modules/work-items/model/fieldTypes/timeline'
import { newFieldId } from '@/modules/work-items/model/fieldTypes/common'

const ALL = [
  status,
  dropdown,
  text,
  date,
  people,
  number,
  files,
  checkbox,
  document,
  formula,
  connect,
  extract,
  timeline,
  priority,
  select,
  person,
  tags, // legacy
]
export const FIELD_TYPES = Object.freeze(
  Object.fromEntries(ALL.map((t) => [t.id, t])),
)

export const FIELD_GROUPS = [
  { id: 'essentials', label: 'Essentials' },
  { id: 'super-useful', label: 'Super useful' },
]

/** The types "Add column" offers, in display order (legacy types are left out). */
export const CATALOGUE = ALL.filter((t) => t.group)

const FALLBACK = text
export const getFieldType = (type) => FIELD_TYPES[type] ?? FALLBACK

/** The value to show for a task: computed for Formula, else the stored one. */
export function valueOf(item, field, ctx) {
  const type = getFieldType(field.type)
  return type.compute ? type.compute(item, field, ctx) : item.values[field.id]
}

/** Validates and normalizes a value for a column: `{ value }` or `{ error }`. */
export function coerceValue(field, value, ctx = {}) {
  const type = getFieldType(field.type)
  if (type.readOnly) return { error: `${type.label} columns cannot be edited.` }
  return type.coerce(value, field, ctx)
}

/** A new column definition with a stable id (never derived from the label). */
export function createField({ type, label, config }) {
  const def = getFieldType(type)
  return {
    id: newFieldId(),
    label: label.trim(),
    type: def.id,
    config: config ?? def.defaultConfig(),
  }
}

/**
 * Errors in a column definition against the project's other columns: the name
 * (required, unique ignoring case, up to 60 characters) and its configuration.
 */
export function validateFieldDefinition(field, fields) {
  const errors = {}
  const name = field.label.trim()
  if (!name) errors.label = 'Enter a name.'
  else if (name.length > 60) errors.label = 'Use 60 characters or fewer.'
  else if (
    fields.some(
      (f) =>
        f.id !== field.id &&
        f.label.trim().toLowerCase() === name.toLowerCase(),
    )
  ) {
    errors.label = 'Another column already has this name.'
  }
  const config = getFieldType(field.type).validateConfig(field.config, {
    fields,
    field,
  })
  if (config.length) errors.config = config
  return errors
}
