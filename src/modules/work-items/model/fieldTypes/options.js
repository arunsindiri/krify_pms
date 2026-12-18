import {
  fail,
  isBlank,
  makeOptions,
  ok,
  optionsErrors,
  optionsOf,
} from '@/modules/work-items/model/fieldTypes/common'

// Status, Dropdown and Priority: the value is the id of a configured option
// (or an array of ids for a multiple-choice Dropdown). Renaming or recoloring
// an option never changes stored values, because values are option ids.

const asList = (value) =>
  Array.isArray(value) ? value : isBlank(value) ? [] : [value]

function coerceOptions(value, field) {
  const known = new Set(optionsOf(field).map((o) => o.value))
  const multiple = Boolean(field.config?.multiple)
  const list = [...new Set(asList(value))]
  const unknown = list.find((v) => !known.has(v))
  if (unknown !== undefined) return fail('Choose one of the listed options.')
  if (multiple) return ok(list)
  return list.length > 1 ? fail('Choose one option.') : ok(list[0] ?? null)
}

const optionLabel = (field, value) =>
  optionsOf(field).find((o) => o.value === value)?.label ?? ''

const optionFilter = {
  filterOptions: (field) =>
    optionsOf(field).map((o) => ({ value: o.value, label: o.label })),
  matches: (value, expected) => asList(value).includes(expected),
}

export const status = {
  id: 'status',
  label: 'Status',
  description: 'Labels with colors, such as Not started, In progress and Done.',
  group: 'essentials',
  defaultConfig: () => ({
    options: makeOptions([
      ['Not started', 'gray'],
      ['In progress', 'blue'],
      ['Done', 'green'],
    ]),
  }),
  validateConfig: (config) => optionsErrors(config?.options),
  emptyValue: null,
  coerce: coerceOptions,
  sortKey: (value, field) =>
    optionsOf(field).findIndex((o) => o.value === value),
  text: (value, field) => optionLabel(field, value),
  ...optionFilter,
}

export const priority = {
  id: 'priority',
  label: 'Priority',
  description: 'Priority levels, most urgent first, with colors.',
  group: 'super-useful',
  defaultConfig: () => ({
    options: makeOptions([
      ['Urgent', 'red'],
      ['High', 'orange'],
      ['Medium', 'yellow'],
      ['Low', 'green'],
    ]),
  }),
  validateConfig: (config) => optionsErrors(config?.options),
  emptyValue: null,
  coerce: coerceOptions,
  // the first level is the most urgent: ascending puts it first
  sortKey: (value, field) => {
    const i = optionsOf(field).findIndex((o) => o.value === value)
    return i < 0 ? Number.POSITIVE_INFINITY : i
  },
  text: (value, field) => optionLabel(field, value),
  ...optionFilter,
}

export const dropdown = {
  id: 'dropdown',
  label: 'Dropdown',
  description: 'A list of choices: one or several per task.',
  group: 'essentials',
  defaultConfig: () => ({
    multiple: false,
    options: makeOptions([
      ['Option 1', 'blue'],
      ['Option 2', 'purple'],
    ]),
  }),
  validateConfig: (config) => optionsErrors(config?.options),
  emptyValue: null,
  coerce: coerceOptions,
  sortKey: (value, field) =>
    asList(value)
      .map((v) => optionLabel(field, v).toLowerCase())
      .join(','),
  text: (value, field) =>
    asList(value)
      .map((v) => optionLabel(field, v))
      .join(', '),
  ...optionFilter,
}

// Legacy: a single option list with its own `options` (variant/tone styling).
export const select = {
  id: 'select',
  label: 'Select',
  defaultConfig: () => ({ options: [] }),
  validateConfig: () => [],
  emptyValue: null,
  coerce: (value) => ok(value), // legacy: stored as given
  sortKey: (value, field) =>
    optionsOf(field).findIndex((o) => o.value === value),
  text: (value, field) => optionLabel(field, value),
  ...optionFilter,
}

export { asList }
