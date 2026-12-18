// Pieces shared by the field-type definitions. Pure: no React, no DOM.

const randomPart = () => Math.random().toString(36).slice(2, 10)

/** A stable id for a column. Never reused, never derived from the label. */
export const newFieldId = () => `fld_${randomPart()}`
/** A stable id for an option, a file or a similar sub-record. */
export const newOptionId = () => `opt_${randomPart()}`

/** Option colors: names the UI maps to token classes (see cells/optionColors.js). */
export const OPTION_COLORS = [
  'gray',
  'blue',
  'green',
  'yellow',
  'orange',
  'red',
  'purple',
  'pink',
]

export const ok = (value) => ({ value })
export const fail = (error) => ({ error })

export const isBlank = (value) =>
  value === undefined || value === null || value === ''

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** True for a real calendar date written as YYYY-MM-DD. */
export function isIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** The options of an option-based column (new `config.options`, or legacy `options`). */
export const optionsOf = (field) => field.config?.options ?? field.options ?? []

/** Errors in an options list: at least one, labels present and unique. */
export function optionsErrors(options) {
  if (!Array.isArray(options) || options.length === 0) {
    return ['Add at least one option.']
  }
  const errors = []
  const seen = new Set()
  for (const option of options) {
    const label = String(option.label ?? '').trim()
    if (!label) errors.push('Every option needs a name.')
    else if (seen.has(label.toLowerCase())) {
      errors.push(`"${label}" is used twice.`)
    }
    seen.add(label.toLowerCase())
    if (option.color && !OPTION_COLORS.includes(option.color)) {
      errors.push(`"${label}" has an unknown color.`)
    }
  }
  return errors
}

/** `[{ id, label, color }]` with new ids, for default configurations. */
export const makeOptions = (specs) =>
  specs.map(([label, color]) => ({ value: newOptionId(), label, color }))
