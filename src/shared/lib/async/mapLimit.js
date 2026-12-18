/**
 * Runs `task(item)` for every item with at most `limit` running at once, and
 * settles like Promise.allSettled (results keep the items' order). When `signal`
 * aborts, no further task starts and the unstarted items are reported as
 * rejected with the abort reason; tasks already running get the signal through
 * their own arguments.
 *
 * @template T, R
 * @param {T[]} items
 * @param {number} limit Maximum concurrent tasks (at least 1).
 * @param {(item: T, index: number) => Promise<R>} task
 * @param {AbortSignal} [signal]
 * @returns {Promise<PromiseSettledResult<R>[]>}
 */
export async function mapLimit(items, limit, task, signal) {
  const results = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const index = next++
      if (signal?.aborted) {
        results[index] = { status: 'rejected', reason: signal.reason }
        continue
      }
      try {
        results[index] = {
          status: 'fulfilled',
          value: await task(items[index], index),
        }
      } catch (reason) {
        results[index] = { status: 'rejected', reason }
      }
    }
  }
  const workers = Math.min(Math.max(1, limit), items.length)
  await Promise.all(Array.from({ length: workers }, worker))
  return results
}
