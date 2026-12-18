// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  diffDays,
  isDay,
  monthWeeks,
  startOfWeek,
  todayOf,
  weekOf,
} from '@/shared/lib/date/days'

describe('days', () => {
  it('validates real days only', () => {
    expect(isDay('2026-02-28')).toBe(true)
    expect(isDay('2026-02-30')).toBe(false)
    expect(isDay('26-1-1')).toBe(false)
    expect(isDay(null)).toBe(false)
  })
  it('adds and measures days across month, year and leap boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(addDays('2024-02-28', 2)).toBe('2024-03-01')
    expect(diffDays('2026-03-07', '2026-03-10')).toBe(3)
    expect(diffDays('2026-03-10', '2026-03-07')).toBe(-3)
  })
  it('clamps the day when moving months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-03-15', -3)).toBe('2025-12-15')
  })
  it('starts weeks on Sunday', () => {
    expect(startOfWeek('2026-01-17')).toBe('2026-01-11') // a Saturday
    expect(weekOf('2026-01-14')).toHaveLength(7)
    expect(weekOf('2026-01-14')[0]).toBe('2026-01-11')
  })
  it('lays a month out in whole weeks', () => {
    const weeks = monthWeeks('2026-02-10')
    expect(weeks).toHaveLength(4) // Feb 2026 starts on a Sunday and has 28 days
    expect(weeks[0][0]).toBe('2026-02-01')
    expect(monthWeeks('2026-01-10')).toHaveLength(5)
  })
  it('reads today from the local clock', () => {
    expect(todayOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
