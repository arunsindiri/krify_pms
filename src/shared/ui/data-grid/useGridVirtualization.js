import { useVirtualizer } from '@tanstack/react-virtual'

// The only file that imports TanStack Virtual, so the library can be replaced
// without touching the grid. Fixed row height only: every row, including group
// rows, is `rowHeight` pixels, and the whole table is virtualized by rows (not
// columns). The sticky header occupies the first `rowHeight` pixels of the
// scroll area, which is why it is passed as start padding. Scrolling a row into
// view needs no code here: focusing a mounted cell scrolls the browser to it.
//
// Rows listed in `retainedIndexes` (the roving tab stop, the row being dragged)
// are always kept mounted, even when scrolled out of view, so the grid never
// loses its tab stop, focus can return to it, and a drag survives auto-scroll.

const DEFAULT_OVERSCAN = 8

/**
 * @param {object} args
 * @param {boolean} args.enabled Turn row virtualization on.
 * @param {number} args.count Number of body rows.
 * @param {number} args.rowHeight Fixed row height in pixels.
 * @param {{ current: HTMLElement | null }} args.scrollRef Scroll container.
 * @param {number[]} args.retainedIndexes Logical indexes that must stay mounted
 *   (the tab-stop row, the row being dragged); negative values are ignored.
 * @param {number} [args.overscan] Extra rows rendered on each side.
 * @returns {number[] | null} Ascending indexes of the rows to mount, or null
 *   when virtualization is off (mount every row). Spacers for the rest come
 *   from buildRenderPlan.
 */
export function useGridVirtualization({
  enabled,
  count,
  rowHeight,
  scrollRef,
  retainedIndexes,
  overscan = DEFAULT_OVERSCAN,
}) {
  // Known: TanStack Virtual's API cannot be memoized, so React Compiler skips
  // optimizing the component that calls this hook (react-hooks lint rule).
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count,
    enabled,
    overscan,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    paddingStart: rowHeight,
    rangeExtractor: (range) => {
      const indexes = []
      for (
        let index = Math.max(0, range.startIndex - range.overscan);
        index <= Math.min(range.count - 1, range.endIndex + range.overscan);
        index += 1
      ) {
        indexes.push(index)
      }
      let added = false
      for (const retained of retainedIndexes) {
        if (
          retained >= 0 &&
          retained < range.count &&
          !indexes.includes(retained)
        ) {
          indexes.push(retained)
          added = true
        }
      }
      if (added) indexes.sort((x, y) => x - y)
      return indexes
    },
  })

  return enabled
    ? virtualizer.getVirtualItems().map((item) => item.index)
    : null
}
