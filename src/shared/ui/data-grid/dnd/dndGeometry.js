// Pure geometry for the drag-and-drop adapter. No React, no DOM.

const AUTOSCROLL_EDGE = 56
export const AUTOSCROLL_MAX_SPEED = 28

/** 'before' in the first half of an element, 'after' in the second. */
export function placementFor(pointer, start, size) {
  return pointer < start + size / 2 ? 'before' : 'after'
}

/**
 * Pixels to scroll this frame along one axis while dragging.
 * The scroll zone is the `edge` pixels at each end of the visible area
 * (`viewStart` to `viewEnd`). `insetStart` is covered space at the start
 * (the sticky header or pinned columns): the start zone begins after it, and a
 * pointer over or beyond it scrolls at full speed. Negative scrolls toward the
 * start. Speed grows with how deep the pointer is in the zone.
 */
export function scrollDelta(
  pointer,
  viewStart,
  viewEnd,
  insetStart = 0,
  edge = AUTOSCROLL_EDGE,
  maxSpeed = AUTOSCROLL_MAX_SPEED,
) {
  const usable = viewEnd - viewStart - insetStart
  const zone = Math.max(1, Math.min(edge, usable / 3))
  const startLimit = viewStart + insetStart
  if (pointer < startLimit + zone) {
    const depth = Math.min(1, (startLimit + zone - pointer) / zone)
    return -Math.max(1, Math.round(maxSpeed * depth))
  }
  if (pointer > viewEnd - zone) {
    const depth = Math.min(1, (pointer - (viewEnd - zone)) / zone)
    return Math.max(1, Math.round(maxSpeed * depth))
  }
  return 0
}
