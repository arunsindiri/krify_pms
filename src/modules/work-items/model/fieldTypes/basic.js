import {
  fail,
  isBlank,
  isIsoDate,
  ok,
} from '@/modules/work-items/model/fieldTypes/common'

// Text, Numbers, Checkbox, Date (and the legacy Tags type): values the user
// types directly. Each definition is documented in fieldTypes/index.js.

const MAX_TEXT = 2000

export const text = {
  id: 'text',
  label: 'Text',
  description: 'Free text on every task.',
  group: 'essentials',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: '',
  coerce(value) {
    if (isBlank(value)) return ok('')
    const s = String(value)
    return s.length > MAX_TEXT
      ? fail(`Use ${MAX_TEXT} characters or fewer.`)
      : ok(s)
  },
  sortKey: (value) => String(value ?? ''),
  text: (value) => String(value ?? ''),
}

export const number = {
  id: 'number',
  label: 'Numbers',
  description: 'Numbers you can sort and use in formulas.',
  group: 'essentials',
  defaultConfig: () => ({ decimals: null, unit: '' }),
  validateConfig(config) {
    const { decimals, unit } = config ?? {}
    const errors = []
    if (decimals !== null && decimals !== undefined) {
      if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) {
        errors.push('Decimals must be a whole number from 0 to 6.')
      }
    }
    if (typeof unit === 'string' && unit.length > 8) {
      errors.push('The unit can have up to 8 characters.')
    }
    return errors
  },
  emptyValue: null,
  coerce(value) {
    if (isBlank(value)) return ok(null)
    const n = typeof value === 'number' ? value : Number(String(value).trim())
    return Number.isFinite(n) ? ok(n) : fail('Enter a valid number.')
  },
  sortKey: (value) =>
    typeof value === 'number' ? value : Number.NEGATIVE_INFINITY,
  /** The number as shown: fixed decimals when configured, with the unit. */
  text(value, field) {
    if (typeof value !== 'number') return ''
    const { decimals = null, unit = '' } = field.config ?? {}
    const shown =
      decimals === null || decimals === undefined
        ? String(value)
        : value.toFixed(decimals)
    return unit ? `${shown} ${unit}` : shown
  },
}

export const checkbox = {
  id: 'checkbox',
  label: 'Checkbox',
  description: 'A yes or no you can tick.',
  group: 'super-useful',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: false,
  coerce: (value) => ok(Boolean(value)),
  sortKey: (value) => (value ? 1 : 0),
  text: (value) => (value ? 'Checked' : 'Unchecked'),
  filterOptions: () => [
    { value: 'true', label: 'Checked' },
    { value: 'false', label: 'Unchecked' },
  ],
  matches: (value, expected) => Boolean(value) === (expected === 'true'),
}

export const date = {
  id: 'date',
  label: 'Date',
  description: 'A calendar date with a date picker.',
  group: 'essentials',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: null,
  coerce(value) {
    if (isBlank(value)) return ok(null)
    return isIsoDate(value) ? ok(value) : fail('Enter a valid date.')
  },
  sortKey: (value) => value ?? '',
  text: (value) => value ?? '',
}

// Legacy types, kept so existing field definitions keep working. They are not
// offered when adding a column (no `group`).
export const tags = {
  id: 'tags',
  label: 'Tags',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: [],
  coerce: (value) => ok(Array.isArray(value) ? value.map(String) : []),
  sortKey: (value) => (value ?? []).join(','),
  text: (value) => (value ?? []).join(', '),
  matches: (value, expected) => (value ?? []).includes(expected),
}
