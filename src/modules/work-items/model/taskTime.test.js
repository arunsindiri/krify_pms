import { describe, expect, it } from 'vitest'
import {
  formatDuration,
  parseDuration,
  startTimer,
  stopTimer,
} from './taskTime'

describe('durations', () => {
  it('parses hours, minutes, days and bare minutes', () => {
    expect(parseDuration('16h')).toEqual({ value: 960 })
    expect(parseDuration('1h 30m')).toEqual({ value: 90 })
    expect(parseDuration('1d')).toEqual({ value: 480 })
    expect(parseDuration('90')).toEqual({ value: 90 })
    expect(parseDuration('')).toEqual({ value: null })
    expect(parseDuration('soon').error).toMatch(/Use a time/)
  })

  it('formats minutes', () => {
    expect(formatDuration(0)).toBe('0m')
    expect(formatDuration(90)).toBe('1h 30m')
    expect(formatDuration(960)).toBe('16h')
  })

  it('starts and stops a timer, adding at least a minute', () => {
    const t0 = new Date('2026-01-01T10:00:00Z')
    const started = startTimer({ timerStartedAt: null, trackedMinutes: 5 }, t0)
    expect(started.timerStartedAt).toBe(t0.toISOString())
    expect(startTimer({ timerStartedAt: 'x' })).toEqual({})
    const later = new Date('2026-01-01T10:45:00Z')
    expect(stopTimer({ ...started, trackedMinutes: 5 }, later)).toEqual({
      timerStartedAt: null,
      trackedMinutes: 50,
    })
    const quick = new Date('2026-01-01T10:00:10Z')
    expect(
      stopTimer({ ...started, trackedMinutes: 0 }, quick).trackedMinutes,
    ).toBe(1)
    expect(stopTimer({ timerStartedAt: null })).toEqual({})
  })
})
