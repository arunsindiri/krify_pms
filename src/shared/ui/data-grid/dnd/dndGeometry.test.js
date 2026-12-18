// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { AUTOSCROLL_MAX_SPEED, placementFor, scrollDelta } from './dndGeometry'

describe('placementFor', () => {
  it('is before in the first half and after in the second', () => {
    expect(placementFor(105, 100, 40)).toBe('before')
    expect(placementFor(119, 100, 40)).toBe('before')
    expect(placementFor(120, 100, 40)).toBe('after')
    expect(placementFor(139, 100, 40)).toBe('after')
  })
})

describe('scrollDelta', () => {
  // visible area 0..600, 40 px sticky header, edge zone 56 px
  const delta = (pointer, inset = 40) => scrollDelta(pointer, 0, 600, inset)

  it('does not scroll in the middle', () => {
    expect(delta(300)).toBe(0)
  })

  it('scrolls up near the top edge, after the covered header, faster when deeper', () => {
    const shallow = delta(40 + 50)
    const deep = delta(40 + 5)
    expect(shallow).toBeLessThan(0)
    expect(deep).toBeLessThan(shallow)
  })

  it('scrolls at full speed when the pointer is over or past the header', () => {
    expect(delta(20)).toBe(-AUTOSCROLL_MAX_SPEED)
    expect(delta(-300)).toBe(-AUTOSCROLL_MAX_SPEED)
  })

  it('scrolls down near the bottom edge and past it', () => {
    expect(delta(590)).toBeGreaterThan(0)
    expect(delta(560)).toBeLessThan(delta(595))
    expect(delta(900)).toBe(AUTOSCROLL_MAX_SPEED)
  })

  it('shrinks the zone in a very small container and works horizontally with an inset', () => {
    expect(scrollDelta(15, 0, 60, 0)).toBeLessThan(0)
    expect(scrollDelta(300, 0, 1000, 200)).toBe(0)
    expect(scrollDelta(210, 0, 1000, 200)).toBeLessThan(0)
    expect(scrollDelta(990, 0, 1000, 200)).toBeGreaterThan(0)
  })

  it('always returns at least one pixel inside a zone', () => {
    expect(
      Math.abs(scrollDelta(599, 0, 600, 0, 56, 28)),
    ).toBeGreaterThanOrEqual(1)
  })
})
