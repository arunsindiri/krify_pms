import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatRelative,
  formatShortDate,
} from '@/shared/lib/format/date'

describe('date formatting', () => {
  it('formats a timestamp in full and falls back to a dash', () => {
    expect(formatDate('2026-11-20T09:00:00.000Z')).toMatch(/^Nov 2[01], 2026$/)
    expect(formatDate(undefined)).toBe('—')
    expect(formatDate('not a date')).toBe('—')
  })

  it('formats a calendar date without shifting the day', () => {
    expect(formatShortDate('2026-01-17')).toBe('Jan 17')
    expect(formatShortDate('2026-02-02')).toBe('Feb 02')
    expect(formatShortDate('')).toBe('')
    expect(formatShortDate('nope')).toBe('')
  })

  it('describes a time relative to now', () => {
    const now = new Date('2026-01-16T12:00:00Z')
    expect(formatRelative('2026-01-16T11:59:40Z', now)).toBe('just now')
    expect(formatRelative('2026-01-16T10:00:00Z', now)).toBe('2 hours ago')
    expect(formatRelative('2026-01-14T12:00:00Z', now)).toBe('2 days ago')
    expect(formatRelative('2026-01-15T12:00:00Z', now)).toBe('yesterday')
    expect(formatRelative('', now)).toBe('')
  })
})
