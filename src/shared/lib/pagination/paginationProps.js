/**
 * The props of `Pagination` for a cursor-paged list, from the pagination state
 * (`useCursorPagination`) and what the current page returned. One place for the
 * range arithmetic, so every screen shows the same thing.
 *
 * A total is only reported on the last page (no further cursor), where it is
 * known: everything before it plus what this page returned.
 *
 * @param {ReturnType<import('./useCursorPagination').useCursorPagination>} pager
 * @param {object} page
 * @param {number} page.count Items on the current page.
 * @param {string | null | undefined} page.nextCursor `page.nextCursor` of the response (null when there is none).
 * @param {boolean} [page.isLoading] The page is being fetched (kept rows are placeholders).
 * @param {string} [page.itemLabel]
 */
export function paginationProps(
  pager,
  { count, nextCursor, isLoading = false, itemLabel },
) {
  const before = pager.pageIndex * pager.pageSize
  const hasNext = Boolean(nextCursor)
  return {
    pageSize: pager.pageSize,
    onPageSizeChange: pager.setPageSize,
    rangeStart: count > 0 ? before + 1 : 0,
    rangeEnd: count > 0 ? before + count : 0,
    totalCount: !hasNext && count > 0 ? before + count : undefined,
    itemLabel,
    hasPrevious: pager.hasPrevious,
    hasNext,
    onPrevious: pager.previous,
    onNext: () => pager.next(nextCursor),
    isLoading,
    currentPage: pager.pageIndex + 1,
  }
}
