// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { applyLinks, canLink, linksOf } from './taskDependencies'
import { updateItemDetails } from './taskDetails'
import { items } from './testFixture'

const successor = (list, id, predecessorId, type = 'FS') =>
  updateItemDetails(list, id, {
    dependencies: [{ itemId: predecessorId, type }],
  })

describe('task dependencies', () => {
  it("shows a link on both tasks, from each one's point of view", () => {
    const list = successor(items, 'a', 'b', 'SS') // a comes after b
    expect(linksOf(list, 'a')[0]).toMatchObject({
      relation: 'blocked-by',
      type: 'SS',
      other: { id: 'b' },
    })
    expect(linksOf(list, 'b')[0]).toMatchObject({
      relation: 'blocking',
      type: 'SS',
      other: { id: 'a' },
    })
    expect(linksOf(list, 'c')).toEqual([])
  })

  it('ignores a link to a task that no longer exists', () => {
    expect(linksOf(successor(items, 'a', 'gone'), 'a')).toEqual([])
  })

  it('refuses itself, its parents and subtasks, and unknown tasks', () => {
    expect(canLink(items, 'a', 'a', 'blocked-by')).toBe(false)
    expect(canLink(items, 'a', 'a1', 'blocked-by')).toBe(false)
    expect(canLink(items, 'a1', 'a', 'blocking')).toBe(false)
    expect(canLink(items, 'a', 'zzz', 'blocked-by')).toBe(false)
    expect(canLink(items, 'a', 'b', 'blocked-by')).toBe(true)
  })

  it('refuses a link that would make a loop', () => {
    const list = successor(items, 'a', 'b') // b first, then a
    expect(canLink(list, 'b', 'a', 'blocked-by')).toBe(true) // replaces the pair's link
    // c after a, a after b: b cannot come after c
    const chain = successor(list, 'c', 'a')
    expect(canLink(chain, 'b', 'c', 'blocked-by')).toBe(false)
    expect(canLink(chain, 'b', 'c', 'blocking')).toBe(true)
  })

  it('stores a chosen link once, on the successor, and replaces or removes the old one', () => {
    // a is blocked by b: stored on a
    let patches = applyLinks(items, 'a', [
      { otherId: 'b', relation: 'blocked-by', type: 'FF' },
    ])
    expect(patches).toEqual([
      { itemId: 'a', patch: { dependencies: [{ itemId: 'b', type: 'FF' }] } },
    ])
    let list = items
    for (const p of patches) list = updateItemDetails(list, p.itemId, p.patch)
    // changing it to Blocking from a moves the record to b
    patches = applyLinks(list, 'a', [
      { otherId: 'b', relation: 'blocking', type: 'SS' },
    ])
    expect(patches).toEqual([
      { itemId: 'a', patch: { dependencies: [] } },
      { itemId: 'b', patch: { dependencies: [{ itemId: 'a', type: 'SS' }] } },
    ])
    for (const p of patches) list = updateItemDetails(list, p.itemId, p.patch)
    expect(linksOf(list, 'a')[0].relation).toBe('blocking')
    // unselecting removes it; nothing else changes
    patches = applyLinks(list, 'a', [])
    expect(patches).toEqual([{ itemId: 'b', patch: { dependencies: [] } }])
    expect(applyLinks(items, 'a', [])).toEqual([])
  })
})
