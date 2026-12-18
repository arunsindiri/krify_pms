import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'

const setup = (resetKey = 'a', initialPageSize = 25) =>
  renderHook(
    ({ key }) => useCursorPagination({ resetKey: key, initialPageSize }),
    {
      initialProps: { key: resetKey },
    },
  )

describe('useCursorPagination', () => {
  it('starts on the first page, without a cursor or a previous page', () => {
    const { result } = setup()
    expect(result.current).toMatchObject({
      cursor: undefined,
      pageSize: 25,
      pageIndex: 0,
      hasPrevious: false,
    })
  })

  it('follows the backend cursors forward and back along the visited trail', () => {
    const { result } = setup()
    act(() => result.current.next('c1'))
    expect(result.current).toMatchObject({
      cursor: 'c1',
      pageIndex: 1,
      hasPrevious: true,
    })
    act(() => result.current.next('c2'))
    expect(result.current.cursor).toBe('c2')
    act(() => result.current.previous())
    expect(result.current.cursor).toBe('c1')
    act(() => result.current.previous())
    expect(result.current).toMatchObject({ cursor: undefined, pageIndex: 0 })
    act(() => result.current.previous()) // nothing before the first page
    expect(result.current.pageIndex).toBe(0)
  })

  it('ignores a missing cursor (no next page)', () => {
    const { result } = setup()
    act(() => result.current.next(null))
    act(() => result.current.next(undefined))
    expect(result.current.pageIndex).toBe(0)
  })

  it('returns to page 1 when the page size changes, and keeps the new size', () => {
    const { result } = setup()
    act(() => result.current.next('c1'))
    act(() => result.current.setPageSize(100))
    expect(result.current).toMatchObject({
      pageSize: 100,
      pageIndex: 0,
      cursor: undefined,
    })
  })

  it('returns to page 1 when the list changes (filters, search, sort), keeping the page size', () => {
    const { result, rerender } = setup('status=active')
    act(() => result.current.setPageSize(10))
    act(() => result.current.next('c1'))
    expect(result.current.pageIndex).toBe(1)
    rerender({ key: 'status=archived' })
    expect(result.current).toMatchObject({
      pageIndex: 0,
      cursor: undefined,
      pageSize: 10,
    })
    // and the new list pages on from its own first page
    act(() => result.current.next('d1'))
    expect(result.current.cursor).toBe('d1')
  })
})
