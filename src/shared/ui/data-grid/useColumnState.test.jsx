import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useColumnState } from './useColumnState'

const columns = [{ id: 'a', pinned: true }, { id: 'b' }]

describe('useColumnState', () => {
  it('starts from the columns: order, nothing hidden or resized, pinned from the definition', () => {
    const { result } = renderHook(() => useColumnState(columns))
    expect(result.current.columnState).toEqual({
      order: ['a', 'b'],
      visibility: {},
      sizing: {},
      pinned: ['a'],
    })
  })

  it('shows and hides columns', () => {
    const { result } = renderHook(() => useColumnState(columns))
    act(() => result.current.setColumnVisible('b', false))
    expect(result.current.columnState.visibility).toEqual({ b: false })
    act(() => result.current.setColumnVisible('b', true))
    expect(result.current.columnState.visibility).toEqual({ b: true })
  })

  it('toggles pinning on and off', () => {
    const { result } = renderHook(() => useColumnState(columns))
    act(() => result.current.togglePinned('b'))
    expect(result.current.columnState.pinned).toEqual(['a', 'b'])
    act(() => result.current.togglePinned('a'))
    expect(result.current.columnState.pinned).toEqual(['b'])
  })

  it('accepts a whole next state from the grid', () => {
    const { result } = renderHook(() => useColumnState(columns))
    act(() =>
      result.current.onColumnStateChange({
        ...result.current.columnState,
        sizing: { a: 300 },
      }),
    )
    expect(result.current.columnState.sizing).toEqual({ a: 300 })
  })

  it('keeps stable setters and does not re-read later column changes', () => {
    const { result, rerender } = renderHook(
      ({ cols }) => useColumnState(cols),
      { initialProps: { cols: columns } },
    )
    const first = result.current.setColumnVisible
    rerender({ cols: [...columns, { id: 'c' }] })
    expect(result.current.setColumnVisible).toBe(first)
    expect(result.current.columnState.order).toEqual(['a', 'b'])
  })
})
