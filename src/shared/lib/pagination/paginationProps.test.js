import { describe, expect, it, vi } from 'vitest'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'

const pager = (over = {}) => ({
  pageSize: 25,
  pageIndex: 0,
  hasPrevious: false,
  next: vi.fn(),
  previous: vi.fn(),
  setPageSize: vi.fn(),
  ...over,
})

describe('paginationProps', () => {
  it('first page with more to come: range from 1, no total', () => {
    const props = paginationProps(pager(), {
      count: 25,
      nextCursor: 'c1',
      itemLabel: 'spaces',
    })
    expect(props).toMatchObject({
      rangeStart: 1,
      rangeEnd: 25,
      hasNext: true,
      hasPrevious: false,
      itemLabel: 'spaces',
    })
    expect(props.totalCount).toBeUndefined()
  })

  it('a later page continues the numbering and reports the cursor to follow', () => {
    const p = pager({ pageIndex: 2, hasPrevious: true })
    const props = paginationProps(p, { count: 25, nextCursor: 'c3' })
    expect(props).toMatchObject({
      rangeStart: 51,
      rangeEnd: 75,
      hasPrevious: true,
    })
    props.onNext()
    expect(p.next).toHaveBeenCalledWith('c3')
    props.onPrevious()
    expect(p.previous).toHaveBeenCalled()
  })

  it('the last page knows the total, and nothing is claimed before it', () => {
    const props = paginationProps(pager({ pageIndex: 2, hasPrevious: true }), {
      count: 12,
      nextCursor: null,
    })
    expect(props).toMatchObject({
      rangeStart: 51,
      rangeEnd: 62,
      hasNext: false,
      totalCount: 62,
    })
  })

  it('reports the page number being shown (known from the trail)', () => {
    expect(
      paginationProps(pager(), { count: 5, nextCursor: null }).currentPage,
    ).toBe(1)
    expect(
      paginationProps(pager({ pageIndex: 2 }), { count: 5, nextCursor: null })
        .currentPage,
    ).toBe(3)
  })

  it('an empty page has no range and no total', () => {
    const props = paginationProps(pager(), { count: 0, nextCursor: null })
    expect(props).toMatchObject({ rangeStart: 0, rangeEnd: 0 })
    expect(props.totalCount).toBeUndefined()
  })

  it('passes the page size handler and the loading flag through', () => {
    const p = pager()
    const props = paginationProps(p, {
      count: 5,
      nextCursor: null,
      isLoading: true,
    })
    expect(props.isLoading).toBe(true)
    props.onPageSizeChange(100)
    expect(p.setPageSize).toHaveBeenCalledWith(100)
  })
})
