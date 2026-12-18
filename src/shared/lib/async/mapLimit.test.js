// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mapLimit } from '@/shared/lib/async/mapLimit'

const tick = () => new Promise((resolve) => setTimeout(resolve, 1))

describe('mapLimit', () => {
  it('never runs more than the limit at once and keeps the order', async () => {
    let running = 0
    let peak = 0
    const out = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      running++
      peak = Math.max(peak, running)
      await tick()
      running--
      return n * 2
    })
    expect(peak).toBe(3)
    expect(out.map((r) => r.value)).toEqual([2, 4, 6, 8, 10, 12, 14])
  })

  it('settles failures without stopping the others', async () => {
    const out = await mapLimit([1, 2, 3], 2, async (n) => {
      if (n === 2) throw new Error('boom')
      return n
    })
    expect(out.map((r) => r.status)).toEqual([
      'fulfilled',
      'rejected',
      'fulfilled',
    ])
  })

  it('starts nothing more once aborted', async () => {
    const controller = new AbortController()
    const started = []
    const out = await mapLimit(
      [1, 2, 3, 4],
      1,
      async (n) => {
        started.push(n)
        controller.abort()
        return n
      },
      controller.signal,
    )
    expect(started).toEqual([1])
    expect(out.slice(1).every((r) => r.status === 'rejected')).toBe(true)
  })

  it('handles an empty list', async () => {
    expect(await mapLimit([], 4, async () => 1)).toEqual([])
  })
})
