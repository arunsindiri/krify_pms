// Date display shared by the screens. Dates are shown in English, which is the
// only confirmed language.
const FULL = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
const SHORT = new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit' })

const toDate = (value) => {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

/** "Nov 20, 2026" from an ISO timestamp; an em dash when missing or invalid. */
export function formatDate(value) {
  const date = toDate(value)
  return date ? FULL.format(date) : '—'
}

/**
 * "Jan 17" from a calendar date (`YYYY-MM-DD`, read as a local date so the day
 * never shifts with the time zone); an empty string when missing or invalid.
 */
export function formatShortDate(value) {
  const date = toDate(value ? `${value}T00:00:00` : null)
  return date ? SHORT.format(date) : ''
}

const STAMP = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

/** "Jan 16, 10:24 AM" from an ISO timestamp; an empty string when missing or invalid. */
export function formatDateTime(value) {
  const date = toDate(value)
  return date ? STAMP.format(date) : ''
}

const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

/** "2 days ago", "yesterday", "just now" from an ISO timestamp; an empty string when missing or invalid. */
export function formatRelative(value, now = new Date()) {
  const date = toDate(value)
  if (!date) return ''
  const seconds = Math.round((date - now) / 1000)
  if (Math.abs(seconds) < 60) return 'just now'
  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size)
      return RELATIVE.format(Math.round(seconds / size), unit)
  }
  return ''
}
