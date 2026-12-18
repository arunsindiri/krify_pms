// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  applyMove,
  canMove,
  moveInArray,
  resolveDrop,
  resolveDropOnGroup,
  resolveIndent,
  resolveOutdent,
} from './movement'
import { buildTree } from './hierarchy'

const item = (id, groupId, parentId = null, extra = {}) => ({
  id,
  groupId,
  parentId,
  title: id,
  ...extra,
})

const items = [
  item('a', 'g1'),
  item('a1', 'g1', 'a'),
  item('a11', 'g1', 'a1'),
  item('a2', 'g1', 'a'),
  item('b', 'g1'),
  item('c', 'g2'),
]

describe('canMove', () => {
  it('rejects self, descendant (cycle), other-group parent and unknown ids', () => {
    expect(
      canMove(items, { id: 'a', toGroupId: 'g1', toParentId: 'a' }).reason,
    ).toBe('self-parent')
    expect(
      canMove(items, { id: 'a', toGroupId: 'g1', toParentId: 'a11' }).reason,
    ).toBe('cycle')
    expect(
      canMove(items, { id: 'b', toGroupId: 'g1', toParentId: 'c' }).reason,
    ).toBe('parent-in-other-group')
    expect(canMove(items, { id: 'zz', toGroupId: 'g1' }).reason).toBe(
      'unknown-item',
    )
    expect(
      canMove(items, { id: 'b', toGroupId: 'g1', toParentId: 'zz' }).reason,
    ).toBe('unknown-parent')
  })

  it('allows root moves, including into an empty group', () => {
    expect(canMove(items, { id: 'a', toGroupId: 'g3' }).ok).toBe(true)
  })

  it('enforces the provisional max depth including the moved subtree', () => {
    const deep = [
      item('r', 'g1'),
      item('r1', 'g1', 'r'),
      item('r2', 'g1', 'r1'),
      item('r3', 'g1', 'r2'),
      item('s', 'g1'),
      item('s1', 'g1', 's'),
    ]
    // r3 is at level 4: nothing may go under it.
    expect(
      canMove(
        deep,
        { id: 's', toGroupId: 'g1', toParentId: 'r3' },
        { maxDepth: 4 },
      ).reason,
    ).toBe('max-depth')
    // s has a child (2 levels): under r1 (level 2) -> levels 3 and 4: ok.
    expect(
      canMove(
        deep,
        { id: 's', toGroupId: 'g1', toParentId: 'r1' },
        { maxDepth: 4 },
      ).ok,
    ).toBe(true)
    // under r2 (level 3) -> levels 4 and 5: rejected.
    expect(
      canMove(
        deep,
        { id: 's', toGroupId: 'g1', toParentId: 'r2' },
        { maxDepth: 4 },
      ).reason,
    ).toBe('max-depth')
  })
})

describe('applyMove', () => {
  it('reorders a task before a sibling', () => {
    const next = applyMove(items, { id: 'b', toGroupId: 'g1', beforeId: 'a' })
    expect(
      next.filter((i) => !i.parentId && i.groupId === 'g1').map((i) => i.id),
    ).toEqual(['b', 'a'])
    expect(next).toHaveLength(items.length)
  })

  it('moves a parent together with its descendants to another group', () => {
    const next = applyMove(items, { id: 'a', toGroupId: 'g3' })
    const moved = next.filter((i) => i.groupId === 'g3').map((i) => i.id)
    expect(moved.sort()).toEqual(['a', 'a1', 'a11', 'a2'])
    expect(next.find((i) => i.id === 'a1').parentId).toBe('a')
    expect(next.find((i) => i.id === 'a').parentId).toBeNull()
  })

  it('moves a subtask under another parent, last among siblings', () => {
    const next = applyMove(items, {
      id: 'a2',
      toGroupId: 'g1',
      toParentId: 'b',
    })
    expect(next.find((i) => i.id === 'a2').parentId).toBe('b')
    const { nodes } = buildTree(next)
    expect(nodes.get('b').children.map((n) => n.item.id)).toEqual(['a2'])
  })

  it('places a subtask before a sibling under the same parent', () => {
    const next = applyMove(items, {
      id: 'a2',
      toGroupId: 'g1',
      toParentId: 'a',
      beforeId: 'a1',
    })
    const { nodes } = buildTree(next)
    expect(nodes.get('a').children.map((n) => n.item.id)).toEqual(['a2', 'a1'])
  })

  it('does not mutate its input', () => {
    const snapshot = JSON.stringify(items)
    applyMove(items, { id: 'a', toGroupId: 'g2' })
    expect(JSON.stringify(items)).toBe(snapshot)
  })

  it('keeps every id exactly once and never creates a cycle (randomized)', () => {
    let seed = 7
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    // 200 items over 4 groups; ~40% are children of an earlier item in the group
    const fixture = []
    for (let n = 0; n < 200; n += 1) {
      const groupId = `g${Math.floor(rand() * 4) + 1}`
      const peers = fixture.filter((i) => i.groupId === groupId)
      const parent =
        peers.length && rand() < 0.4
          ? peers[Math.floor(rand() * peers.length)]
          : null
      fixture.push(item(`n${n}`, groupId, parent?.id ?? null))
    }
    let list = fixture
    for (let n = 0; n < 300; n += 1) {
      const moving = list[Math.floor(rand() * list.length)]
      const target = list[Math.floor(rand() * list.length)]
      const move = {
        id: moving.id,
        toGroupId: target.groupId,
        toParentId: target.id,
      }
      if (canMove(list, move).ok) list = applyMove(list, move)
    }
    expect(new Set(list.map((i) => i.id)).size).toBe(fixture.length)
    const byId = new Map(list.map((i) => [i.id, i]))
    for (const i of list) {
      const seen = new Set()
      for (let c = i; c; c = c.parentId ? byId.get(c.parentId) : undefined) {
        expect(seen.has(c.id)).toBe(false)
        seen.add(c.id)
        if (c.parentId) expect(byId.get(c.parentId).groupId).toBe(c.groupId)
      }
    }
  })
})

describe('moveInArray', () => {
  it('moves an entry before another or to the end', () => {
    const list = [{ id: 'x' }, { id: 'y' }, { id: 'z' }]
    expect(moveInArray(list, 'z', 'x').map((e) => e.id)).toEqual([
      'z',
      'x',
      'y',
    ])
    expect(moveInArray(list, 'x').map((e) => e.id)).toEqual(['y', 'z', 'x'])
    expect(moveInArray(list, 'nope')).toBe(list)
  })
})

describe('drop resolution', () => {
  it('places the dragged item before or after the target sibling', () => {
    expect(
      resolveDrop(items, { sourceId: 'b', targetId: 'a', placement: 'before' }),
    ).toEqual({
      id: 'b',
      toGroupId: 'g1',
      toParentId: null,
      beforeId: 'a',
    })
    // After 'a' (last root before 'b'): the next sibling is 'b' itself is the source -> last.
    expect(
      resolveDrop(items, { sourceId: 'b', targetId: 'a', placement: 'after' })
        .beforeId,
    ).toBeNull()
    expect(
      resolveDrop(items, { sourceId: 'c', targetId: 'a', placement: 'after' })
        .beforeId,
    ).toBe('b')
  })

  it('drops onto a group header as the first top-level item', () => {
    expect(
      resolveDropOnGroup(items, { sourceId: 'c', groupId: 'g1' }).beforeId,
    ).toBe('a')
    expect(
      resolveDropOnGroup(items, { sourceId: 'a', groupId: 'g3' }).beforeId,
    ).toBeNull()
  })

  it('indents under the previous sibling and outdents after the parent', () => {
    expect(resolveIndent(items, 'b').toParentId).toBe('a')
    expect(resolveIndent(items, 'a')).toBeNull()
    const out = resolveOutdent(items, 'a2')
    expect(out.toParentId).toBeNull()
    const moved = applyMove(items, out)
    expect(
      moved.filter((i) => !i.parentId && i.groupId === 'g1').map((i) => i.id),
    ).toEqual(['a', 'a2', 'b'])
  })
})
