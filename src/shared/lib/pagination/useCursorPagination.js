import { useCallback, useState } from 'react'

// Cursor pagination state for a server-side list. The backend's lists answer
// `{ data, page: { nextCursor, hasMore } }` and accept `limit` and `cursor`: it
// has no total count, no page numbers and no "previous" cursor. So the state is
// the trail of cursors already visited: page 1 has no cursor, page N is
// requested with the `nextCursor` of page N-1, and "Previous" steps back along
// the trail (each visited page stays in the TanStack Query cache, so going back
// does not need a new request).
//
// `resetKey` identifies the list being paged (filters, search, sort). When it
// changes the trail restarts at page 1 and the page size is kept. Changing the
// page size also restarts at page 1. The reset is derived while rendering, with
// no effect and no stale first render.

const FIRST_PAGE = [undefined]

const current = (state, resetKey) =>
  state.key === resetKey
    ? state
    : { key: resetKey, pageSize: state.pageSize, trail: FIRST_PAGE }

/**
 * @param {object} options
 * @param {string} options.resetKey A string that changes when the list does.
 * @param {number} [options.initialPageSize]
 * @returns {{ cursor: string | undefined, pageSize: number, pageIndex: number,
 *   hasPrevious: boolean, next: (nextCursor: string) => void,
 *   previous: () => void, setPageSize: (size: number) => void }}
 */
export function useCursorPagination({ resetKey, initialPageSize = 50 }) {
  const [state, setState] = useState({
    key: resetKey,
    pageSize: initialPageSize,
    trail: FIRST_PAGE,
  })
  // Derived reset: a different list starts at page 1 (same page size). The
  // actions below rebuild from the same rule, so they never act on a stale list.
  const live = current(state, resetKey)

  const next = useCallback(
    (nextCursor) => {
      if (!nextCursor) return
      setState((prev) => {
        const base = current(prev, resetKey)
        return { ...base, trail: [...base.trail, nextCursor] }
      })
    },
    [resetKey],
  )
  const previous = useCallback(() => {
    setState((prev) => {
      const base = current(prev, resetKey)
      return base.trail.length <= 1
        ? base
        : { ...base, trail: base.trail.slice(0, -1) }
    })
  }, [resetKey])
  const setPageSize = useCallback(
    (size) =>
      setState((prev) => ({
        ...current(prev, resetKey),
        pageSize: size,
        trail: FIRST_PAGE,
      })),
    [resetKey],
  )

  const pageIndex = live.trail.length - 1
  return {
    cursor: live.trail[pageIndex],
    pageSize: live.pageSize,
    pageIndex,
    hasPrevious: pageIndex > 0,
    next,
    previous,
    setPageSize,
  }
}
