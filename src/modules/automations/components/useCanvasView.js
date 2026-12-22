import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

export const ZOOM_MIN = 0.25
export const ZOOM_MAX = 2
const TOP = 56 // space above the flow when centred
const DRAG_THRESHOLD = 4 // px a press must move before it counts as a drag

// Presses on these start their own action (select a step, type), not a pan.
const INTERACTIVE = 'button, input, textarea, select, a, [contenteditable]'

const clamp = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z))

/**
 * Pan and zoom for a map-like canvas. `view` is { x, y, z }: where the content
 * sits inside the viewport and its scale. Works with:
 * - mouse: drag the background to move; Ctrl + wheel zooms at the pointer;
 *   the wheel alone moves the canvas
 * - touchpad: two-finger scroll moves; pinch zooms (browsers report the pinch
 *   as Ctrl + wheel; Safari as gesture events)
 * - touch screen: drag with one finger, pinch with two
 *
 * @param {{ current: HTMLElement | null }} contentRef The element that moves.
 */
export function useCanvasView(contentRef) {
  const viewportRef = useRef(null)
  const [view, setView] = useState({ x: 0, y: TOP, z: 1 })
  const [panning, setPanning] = useState(false)
  const viewRef = useRef(view)
  useLayoutEffect(() => {
    viewRef.current = view
  })
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const dragged = useRef(false)

  // Zoom to `z` keeping the viewport point (cx, cy) still.
  const zoomAt = useCallback((z, cx, cy) => {
    setView((v) => {
      const nz = clamp(z)
      const k = nz / v.z
      return { x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k, z: nz }
    })
  }, [])

  const center = useCallback(() => {
    const viewport = viewportRef.current
    const width = contentRef.current?.offsetWidth ?? 0
    setView({
      x: Math.max(16, ((viewport?.clientWidth ?? 0) - width) / 2),
      y: TOP,
      z: 1,
    })
  }, [contentRef])

  // Start centred, as soon as the viewport has a size (the editor's dialog
  // may not be laid out on the first render).
  useLayoutEffect(() => {
    const el = viewportRef.current
    if (!el) return undefined
    if (el.clientWidth) {
      center()
      return undefined
    }
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => {
      if (!el.clientWidth) return
      center()
      observer.disconnect()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [center])

  /** Zoom in or out by `factor` around the middle of the viewport. */
  const zoomBy = useCallback(
    (factor) => {
      const el = viewportRef.current
      zoomAt(
        viewRef.current.z * factor,
        (el?.clientWidth ?? 0) / 2,
        (el?.clientHeight ?? 0) / 2,
      )
    },
    [zoomAt],
  )

  // Wheel and Safari gestures need non-passive listeners to stop the page
  // from scrolling or zooming instead of the canvas.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return undefined
    const local = (e) => {
      const r = el.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const onWheel = (e) => {
      e.preventDefault()
      if (e.ctrlKey || e.metaKey) {
        const [cx, cy] = local(e)
        // A touchpad pinch sends small steps; a mouse wheel notch a big
        // one, capped so a notch zooms about 35 %.
        const step = Math.max(-30, Math.min(30, e.deltaY))
        zoomAt(viewRef.current.z * Math.exp(-step * 0.01), cx, cy)
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }))
      }
    }
    let base = 1
    const onGestureStart = (e) => {
      e.preventDefault()
      base = viewRef.current.z
    }
    const onGestureChange = (e) => {
      e.preventDefault()
      const [cx, cy] = local(e)
      zoomAt(base * e.scale, cx, cy)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', onGestureStart)
    el.addEventListener('gesturechange', onGestureChange)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', onGestureStart)
      el.removeEventListener('gesturechange', onGestureChange)
    }
  }, [zoomAt])

  // Snapshot of the pointers for a drag (one) or a pinch (two).
  const startGesture = () => {
    const pts = [...pointers.current.values()]
    const v = viewRef.current
    if (pts.length === 1) {
      gesture.current = { kind: 'drag', start: pts[0], view: v }
    } else if (pts.length >= 2) {
      const [a, b] = pts
      gesture.current = {
        kind: 'pinch',
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        view: v,
      }
    } else {
      gesture.current = null
    }
  }

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (e.target.closest?.(INTERACTIVE)) return
    const r = viewportRef.current.getBoundingClientRect()
    pointers.current.set(e.pointerId, {
      x: e.clientX - r.left,
      y: e.clientY - r.top,
    })
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragged.current = false
    startGesture()
  }

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return
    const r = viewportRef.current.getBoundingClientRect()
    pointers.current.set(e.pointerId, {
      x: e.clientX - r.left,
      y: e.clientY - r.top,
    })
    const g = gesture.current
    if (!g) return
    if (g.kind === 'drag') {
      const p = pointers.current.get(e.pointerId)
      const dx = p.x - g.start.x
      const dy = p.y - g.start.y
      if (!dragged.current && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      dragged.current = true
      setPanning(true)
      setView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy })
    } else {
      const [a, b] = [...pointers.current.values()]
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const z = clamp(
        (g.view.z * Math.hypot(a.x - b.x, a.y - b.y)) / g.distance,
      )
      const k = z / g.view.z
      dragged.current = true
      setView({
        z,
        x: mid.x - (g.mid.x - g.view.x) * k,
        y: mid.y - (g.mid.y - g.view.y) * k,
      })
    }
  }

  const onPointerEnd = (e) => {
    if (!pointers.current.delete(e.pointerId)) return
    startGesture()
    if (!pointers.current.size) setPanning(false)
  }

  return {
    viewportRef,
    view,
    panning,
    zoomBy,
    reset: center,
    /** True once after a drag, so the click that ends it does not deselect. */
    consumeDrag: () => {
      const was = dragged.current
      dragged.current = false
      return was
    },
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  }
}
