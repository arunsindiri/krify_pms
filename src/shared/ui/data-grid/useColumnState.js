import { useCallback, useState } from 'react'

/**
 * Optional helper that owns DataGrid's column state for callers that do not
 * keep it elsewhere (a store, the URL, a saved view). The grid itself never
 * holds this state: it renders whatever `columnState` it is given.
 *
 * - The initial order and pinned columns come from the `columns` passed on the
 *   first render (`column.pinned` is only an initial value).
 * - Columns added or removed later need no handling: the grid appends columns
 *   missing from `order` and ignores ids that no longer exist.
 *
 * @param {{ id: string, pinned?: boolean }[]} columns
 * @returns {{
 *   columnState: { order: string[], visibility: Record<string, boolean>, sizing: Record<string, number>, pinned: string[] },
 *   onColumnStateChange: (next: object) => void,
 *   setColumnVisible: (id: string, visible: boolean) => void,
 *   togglePinned: (id: string) => void,
 * }} Spread the first two onto DataGrid.
 */
export function useColumnState(columns) {
  const [columnState, setColumnState] = useState(() => ({
    order: columns.map((column) => column.id),
    visibility: {},
    sizing: {},
    pinned: columns
      .filter((column) => column.pinned)
      .map((column) => column.id),
  }))

  const setColumnVisible = useCallback((id, visible) => {
    setColumnState((previous) => ({
      ...previous,
      visibility: { ...previous.visibility, [id]: visible },
    }))
  }, [])

  const togglePinned = useCallback((id) => {
    setColumnState((previous) => ({
      ...previous,
      pinned: previous.pinned.includes(id)
        ? previous.pinned.filter((pinnedId) => pinnedId !== id)
        : [...previous.pinned, id],
    }))
  }, [])

  return {
    columnState,
    onColumnStateChange: setColumnState,
    setColumnVisible,
    togglePinned,
  }
}
