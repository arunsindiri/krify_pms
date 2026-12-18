// Calendar-day arithmetic on `YYYY-MM-DD` strings (the form dates are stored
// in). A day is read and written as a LOCAL date, so it never shifts with the
// time zone, and daylight saving never changes a day count (all maths runs on
// UTC midnight). Pure; formatting for display lives in shared/lib/format/date.
const DAY_MS = 86_400_000

const toUtc = (day) => {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const fromUtc = (ms) => new Date(ms).toISOString().slice(0, 10)

/** True for a real `YYYY-MM-DD` day. */
export function isDay(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    fromUtc(toUtc(value)) === value
  )
}

/** Today's local day. */
export function todayOf(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const addDays = (day, n) => fromUtc(toUtc(day) + n * DAY_MS)
/** Whole days from `a` to `b` (negative when b is earlier). */
export const diffDays = (a, b) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS)
/** 0 (Sunday) to 6. */
export const weekdayOf = (day) => new Date(toUtc(day)).getUTCDay()
export const startOfWeek = (day) => addDays(day, -weekdayOf(day))

export function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number)
  const first = Date.UTC(y, m - 1 + n, 1)
  const last = new Date(
    Date.UTC(
      new Date(first).getUTCFullYear(),
      new Date(first).getUTCMonth() + 1,
      0,
    ),
  ).getUTCDate()
  return fromUtc(first + (Math.min(d, last) - 1) * DAY_MS)
}
export const startOfMonth = (day) => `${day.slice(0, 7)}-01`
export const monthOf = (day) => Number(day.slice(5, 7)) - 1
export const yearOf = (day) => Number(day.slice(0, 4))
export const dayOfMonth = (day) => Number(day.slice(8, 10))

/** The weeks (arrays of 7 days, Sunday first) that cover the month of `day`. */
export function monthWeeks(day) {
  const first = startOfMonth(day)
  const next = addMonths(first, 1)
  const weeks = []
  for (let w = startOfWeek(first); w < next; w = addDays(w, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)))
  }
  return weeks
}

export const weekOf = (day) => {
  const s = startOfWeek(day)
  return Array.from({ length: 7 }, (_, i) => addDays(s, i))
}
