// Estimated and tracked time. Pure.
const UNITS = { w: 2400, d: 480, h: 60, m: 1 } // working minutes

/**
 * Minutes from text such as "16h", "1h 30m", "1d", "90" (a bare number is
 * minutes). Blank is null (no estimate); anything else is an error.
 * @returns {{ value: number | null } | { error: string }}
 */
export function parseDuration(text) {
  const source = String(text ?? '')
    .trim()
    .toLowerCase()
  if (!source) return { value: null }
  if (/^\d+$/.test(source)) return { value: Number(source) }
  const parts = source.match(/^(\d+(\.\d+)?\s*[wdhm]\s*)+$/)
  if (!parts) return { error: 'Use a time such as 2h, 1h 30m or 1d.' }
  let total = 0
  for (const [, amount, unit] of source.matchAll(
    /(\d+(?:\.\d+)?)\s*([wdhm])/g,
  )) {
    total += Number(amount) * UNITS[unit]
  }
  return { value: Math.round(total) }
}

/** "1h 30m" from minutes; "0m" for none. */
export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(minutes ?? 0))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

/** Details patch that starts the timer (no-op when running). */
export const startTimer = (details, now = new Date()) =>
  details.timerStartedAt ? {} : { timerStartedAt: now.toISOString() }

/** Details patch that stops the timer and adds the elapsed minutes (at least one). */
export function stopTimer(details, now = new Date()) {
  if (!details.timerStartedAt) return {}
  const elapsed = (now - new Date(details.timerStartedAt)) / 60000
  return {
    timerStartedAt: null,
    trackedMinutes: details.trackedMinutes + Math.max(1, Math.round(elapsed)),
  }
}
