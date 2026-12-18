import { useLayoutEffect, useState } from 'react'

const GAP = 4
const MARGIN = 8

/**
 * Where to put a floating panel (position: fixed) next to an anchor element: just
 * below it, flipped above when there is no room, and always inside the
 * viewport. It measures the real panel and anchor, so no offset is hard-coded,
 * and it re-places on window resize and on scrolling anywhere (capture), so the
 * panel follows its anchor. Shared by AnchoredPanel and Menu.
 *
 * @param {{ current: Element | null }} panelRef The panel (measured after render).
 * @param {() => Element | null} getAnchor The element to sit next to.
 * @param {'start' | 'end'} [align] Which edge of the anchor to line up with.
 * @returns {{ top: number, left: number } | null} null until placed.
 */
export function useAnchoredPosition(panelRef, getAnchor, align = 'start') {
  const [position, setPosition] = useState(null)

  useLayoutEffect(() => {
    const place = () => {
      const anchor = getAnchor()
      const panel = panelRef.current
      if (!anchor || !panel) return
      const a = anchor.getBoundingClientRect()
      const { width, height } = panel.getBoundingClientRect()
      const below = a.bottom + GAP
      const top =
        below + height > window.innerHeight - MARGIN &&
        a.top - GAP - height > MARGIN
          ? a.top - GAP - height
          : below
      const left = align === 'end' ? a.right - width : a.left
      const next = {
        top: Math.max(
          MARGIN,
          Math.min(top, window.innerHeight - height - MARGIN),
        ),
        left: Math.max(
          MARGIN,
          Math.min(left, window.innerWidth - width - MARGIN),
        ),
      }
      // unchanged: keep the same object, so re-measuring never re-renders
      setPosition((current) =>
        current && current.top === next.top && current.left === next.left
          ? current
          : next,
      )
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [panelRef, getAnchor, align])

  return position
}
