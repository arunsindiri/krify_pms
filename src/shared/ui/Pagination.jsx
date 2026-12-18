import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '@/shared/ui/Button'
import Spinner from '@/shared/ui/Spinner'

const DEFAULT_SIZES = [10, 25, 50, 100]

// Page numbers to show around the current page: 1 … 4 5 [6] 7 8 … 20.
function pageWindow(page, pages) {
  const shown = new Set([1, pages, page - 1, page, page + 1])
  const list = [...shown]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b)
  const out = []
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1] > 1) out.push('gap')
    out.push(n)
  })
  return out
}

/**
 * Controlled pagination bar: result range, page-size select and page
 * navigation. It renders what the backend's metadata allows, and nothing more.
 *
 * - Cursor mode (default): Previous and Next only, with "Showing 51-100". The
 *   backend gives no total and no page numbers, so none are shown. Pass
 *   `totalCount` only when it is really known (for example on the last page).
 * - Numbered mode: when the caller has a real `totalCount` AND handles
 *   `onPageChange(pageNumber)` with a 1-based `page`, page buttons are shown.
 *
 * The component holds no state and fetches nothing; see
 * `useCursorPagination` for the cursor state.
 *
 * @param {object} props
 * @param {number} props.pageSize
 * @param {number[]} [props.pageSizeOptions]
 * @param {(size: number) => void} [props.onPageSizeChange] Shows the page-size select.
 * @param {number} props.rangeStart 1-based index of the first shown item (0 when none).
 * @param {number} props.rangeEnd 1-based index of the last shown item (0 when none).
 * @param {number} [props.totalCount] Only when known.
 * @param {string} [props.itemLabel] Plural noun for the range, for example "members".
 * @param {boolean} [props.hasPrevious]
 * @param {boolean} [props.hasNext]
 * @param {() => void} [props.onPrevious]
 * @param {() => void} [props.onNext]
 * @param {boolean} [props.isLoading] A page is being fetched: navigation is disabled.
 * @param {number} [props.currentPage] Cursor mode: the 1-based number of the page being shown (known from the trail), shown as the active page chip. It is not a total.
 * @param {number} [props.page] Numbered mode: 1-based current page.
 * @param {(page: number) => void} [props.onPageChange] Numbered mode.
 * @param {string} [props.label] Accessible name of the navigation.
 */
function Pagination({
  pageSize,
  pageSizeOptions = DEFAULT_SIZES,
  onPageSizeChange,
  rangeStart,
  rangeEnd,
  totalCount,
  itemLabel = 'results',
  hasPrevious = false,
  hasNext = false,
  onPrevious,
  onNext,
  isLoading = false,
  currentPage,
  page,
  onPageChange,
  label = 'Pagination',
}) {
  const numbered =
    Number.isInteger(totalCount) && Number.isInteger(page) && onPageChange
  const pages = numbered ? Math.max(1, Math.ceil(totalCount / pageSize)) : 0
  const sizes = pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pageSize].sort((a, b) => a - b)

  let summary = `No ${itemLabel}`
  if (rangeEnd > 0) {
    summary = `Showing ${rangeStart} – ${rangeEnd}`
    if (Number.isInteger(totalCount)) summary += ` of ${totalCount}`
    summary += ` ${itemLabel}`
  }

  const prevDisabled = isLoading || (numbered ? page <= 1 : !hasPrevious)
  const nextDisabled = isLoading || (numbered ? page >= pages : !hasNext)
  const goPrevious = () => (numbered ? onPageChange(page - 1) : onPrevious?.())
  const goNext = () => (numbered ? onPageChange(page + 1) : onNext?.())

  return (
    <nav
      aria-label={label}
      aria-busy={isLoading || undefined}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg shadow-sm"
    >
      <p aria-live="polite" className="flex items-center gap-2">
        {summary}
        {isLoading && <Spinner size="sm" label="Loading page" />}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange && (
          <label className="relative flex items-center">
            <span className="sr-only">Items per page</span>
            <select
              value={pageSize}
              disabled={isLoading}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="min-h-9 appearance-none rounded-lg border border-border-control bg-surface py-1 pr-9 pl-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-disabled"
            >
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size} per page
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 size-4 text-fg-muted"
              aria-hidden="true"
            />
          </label>
        )}
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="secondary"
            aria-label="Previous page"
            disabled={prevDisabled}
            onClick={goPrevious}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          {numbered &&
            pageWindow(page, pages).map((entry, index) =>
              entry === 'gap' ? (
                <span key={`gap-${index}`} className="px-1" aria-hidden="true">
                  …
                </span>
              ) : (
                <Button
                  key={entry}
                  size="sm"
                  variant={entry === page ? 'primary' : 'secondary'}
                  aria-label={`Page ${entry}`}
                  aria-current={entry === page ? 'page' : undefined}
                  disabled={isLoading}
                  onClick={() => onPageChange(entry)}
                >
                  {entry}
                </Button>
              ),
            )}
          {!numbered && Number.isInteger(currentPage) && (
            <span
              aria-current="page"
              aria-label={`Page ${currentPage}`}
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg bg-brand px-2 text-sm font-semibold text-fg-inverse"
            >
              {currentPage}
            </span>
          )}
          <Button
            size="sm"
            variant="secondary"
            aria-label="Next page"
            disabled={nextDisabled}
            onClick={goNext}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </nav>
  )
}

export default Pagination
