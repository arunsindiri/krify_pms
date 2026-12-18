import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePersistedState } from '@/shared/lib/storage/usePersistedState'

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('usePersistedState', () => {
  it('starts from the fallback, stores changes and restores them after a remount', () => {
    const { result, unmount } = renderHook(() =>
      usePersistedState('k', { a: 1 }),
    )
    expect(result.current[0]).toEqual({ a: 1 })
    act(() => result.current[1]((v) => ({ ...v, b: 2 })))
    expect(JSON.parse(window.localStorage.getItem('k'))).toEqual({ a: 1, b: 2 })
    unmount()
    const again = renderHook(() => usePersistedState('k', { a: 1 }))
    expect(again.result.current[0]).toEqual({ a: 1, b: 2 })
  })

  it('keeps separate values per key', () => {
    window.localStorage.setItem('u1', JSON.stringify({ x: true }))
    const { result, rerender } = renderHook(
      ({ k }) => usePersistedState(k, {}),
      {
        initialProps: { k: 'u1' },
      },
    )
    expect(result.current[0]).toEqual({ x: true })
    rerender({ k: 'u2' })
    expect(result.current[0]).toEqual({})
  })

  it('works in memory when storage is unavailable or holds junk', () => {
    window.localStorage.setItem('bad', '{not json')
    const { result } = renderHook(() => usePersistedState('bad', 5))
    expect(result.current[0]).toBe(5)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    act(() => result.current[1](6))
    expect(result.current[0]).toBe(6)
  })

  it('does not store anything without a key', () => {
    const { result } = renderHook(() => usePersistedState(null, 1))
    act(() => result.current[1](2))
    expect(result.current[0]).toBe(2)
    expect(window.localStorage.length).toBe(0)
  })
})
