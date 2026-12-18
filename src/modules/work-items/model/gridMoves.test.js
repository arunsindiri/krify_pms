// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { applyMove, describeMoveRejection, resolveGridMove } from './gridMoves'
import { groups, items } from './testFixture'

const resolve = (payload, extra = {}) =>
  resolveGridMove({ items, groups, payload, ...extra })

describe('drops on item rows', () => {
  it('reorders a sibling before or after the target', () => {
    expect(resolve({ rowId: 'b', targetId: 'a', placement: 'before' })).toEqual(
      {
        move: { id: 'b', toGroupId: 'g1', toParentId: null, beforeId: 'a' },
      },
    )
    const after = resolve({ rowId: 'a', targetId: 'b', placement: 'after' })
    expect(after.move).toMatchObject({
      id: 'a',
      toParentId: null,
      beforeId: null,
    })
  })

  it('moves to another group and into a parent by dropping on a child row', () => {
    expect(
      resolve({ rowId: 'b', targetId: 'c', placement: 'before' }).move,
    ).toMatchObject({ toGroupId: 'g2' })
    expect(
      resolve({ rowId: 'b', targetId: 'a11', placement: 'after' }).move,
    ).toMatchObject({ toGroupId: 'g1', toParentId: 'a1' })
  })

  it('rejects a drop under itself or its own subtask (cycle)', () => {
    expect(resolve({ rowId: 'a', targetId: 'a1', placement: 'after' })).toEqual(
      { rejected: 'self-parent' },
    )
    expect(
      resolve({ rowId: 'a', targetId: 'a11', placement: 'before' }),
    ).toEqual({ rejected: 'cycle' })
  })

  it('rejects an unknown item and a drop with no target', () => {
    expect(
      resolve({ rowId: 'zz', targetId: 'a', placement: 'before' }),
    ).toEqual({ rejected: 'unknown-item' })
    expect(resolve({ rowId: 'a' })).toEqual({ rejected: 'no-move' })
  })
})

describe('drops on group and empty rows', () => {
  it('moves into a group at the top, including an empty group', () => {
    expect(
      resolve({ rowId: 'c', targetId: 'group:g1', placement: 'after' }).move,
    ).toMatchObject({ toGroupId: 'g1', toParentId: null, beforeId: 'a' })
    expect(
      resolve({ rowId: 'a', targetId: 'empty:g3', placement: 'after' }).move,
    ).toMatchObject({ toGroupId: 'g3', beforeId: null })
    expect(
      resolve({ rowId: 'a', targetId: 'group:g3', placement: 'before' }).move,
    ).toMatchObject({ toGroupId: 'g3' })
  })
})

describe('keyboard intents for items', () => {
  it('moves up and down among siblings and rejects at the ends', () => {
    expect(resolve({ rowId: 'b', intent: 'up' }).move).toMatchObject({
      id: 'b',
      beforeId: 'a',
    })
    expect(resolve({ rowId: 'a', intent: 'down' }).move).toMatchObject({
      id: 'a',
      beforeId: null,
    })
    expect(resolve({ rowId: 'a', intent: 'up' })).toEqual({
      rejected: 'no-move',
    })
    expect(resolve({ rowId: 'b', intent: 'down' })).toEqual({
      rejected: 'no-move',
    })
  })

  it('indents under the previous sibling and outdents after the parent', () => {
    expect(resolve({ rowId: 'b', intent: 'deeper' }).move).toMatchObject({
      toParentId: 'a',
    })
    expect(resolve({ rowId: 'a', intent: 'deeper' })).toEqual({
      rejected: 'no-move',
    })
    expect(resolve({ rowId: 'a1', intent: 'shallower' }).move).toMatchObject({
      toParentId: null,
    })
    expect(resolve({ rowId: 'a', intent: 'shallower' })).toEqual({
      rejected: 'no-move',
    })
  })

  it('moves to the previous or next group', () => {
    expect(
      resolve({ rowId: 'b', intent: 'next-container' }).move,
    ).toMatchObject({ toGroupId: 'g2' })
    expect(
      resolve({ rowId: 'c', intent: 'previous-container' }).move,
    ).toMatchObject({ toGroupId: 'g1' })
    expect(resolve({ rowId: 'b', intent: 'previous-container' })).toEqual({
      rejected: 'no-move',
    })
  })
})

describe('configurable rules', () => {
  it('rejects reordering siblings while sorted, but not moves to another parent or group', () => {
    const sorting = { columnId: 'estimate', direction: 'asc' }
    expect(
      resolve({ rowId: 'b', targetId: 'a', placement: 'before' }, { sorting }),
    ).toEqual({ rejected: 'sorted-reorder' })
    expect(
      resolve({ rowId: 'b', intent: 'next-container' }, { sorting }).move,
    ).toBeDefined()
  })

  it('applies maxDepth only when given', () => {
    expect(
      resolve({ rowId: 'b', targetId: 'a11', placement: 'after' }).move,
    ).toBeDefined()
    expect(
      resolve(
        { rowId: 'b', targetId: 'a11', placement: 'after' },
        { maxDepth: 2 },
      ),
    ).toEqual({ rejected: 'max-depth' })
  })

  it('lets the caller veto moves per item', () => {
    expect(
      resolve(
        { rowId: 'b', targetId: 'a', placement: 'before' },
        { canMoveItem: () => false },
      ),
    ).toEqual({ rejected: 'not-allowed' })
    expect(
      resolve(
        { rowId: 'b', targetId: 'a', placement: 'before' },
        { canMoveItem: () => true },
      ).move,
    ).toBeDefined()
  })
})

describe('moving groups', () => {
  it('reorders groups by drop or intent', () => {
    expect(
      resolve({ rowId: 'group:g1', targetId: 'group:g2', placement: 'after' }),
    ).toEqual({ group: { groupId: 'g1', beforeGroupId: 'g3' } })
    expect(
      resolve({ rowId: 'group:g3', targetId: 'group:g1', placement: 'before' }),
    ).toEqual({ group: { groupId: 'g3', beforeGroupId: 'g1' } })
    expect(resolve({ rowId: 'group:g2', intent: 'up' })).toEqual({
      group: { groupId: 'g2', beforeGroupId: 'g1' },
    })
    expect(resolve({ rowId: 'group:g2', intent: 'down' })).toEqual({
      group: { groupId: 'g2', beforeGroupId: null },
    })
  })

  it('does nothing for a group dropped on itself, an item, a missing group, or past the ends', () => {
    expect(
      resolve({ rowId: 'group:g1', targetId: 'group:g1', placement: 'after' }),
    ).toEqual({ rejected: 'no-move' })
    expect(
      resolve({ rowId: 'group:g1', targetId: 'a', placement: 'after' }),
    ).toEqual({ rejected: 'no-move' })
    expect(
      resolve({ rowId: 'group:g1', targetId: 'group:zz', placement: 'after' }),
    ).toEqual({ rejected: 'no-move' })
    expect(resolve({ rowId: 'group:g1', intent: 'up' })).toEqual({
      rejected: 'no-move',
    })
    expect(resolve({ rowId: 'group:g1', intent: 'deeper' })).toEqual({
      rejected: 'no-move',
    })
  })
})

describe('applyMove and messages', () => {
  it('applies a validated move to the flat list', () => {
    const { move } = resolve({ rowId: 'b', intent: 'next-container' })
    const next = applyMove(items, move)
    expect(next.find((i) => i.id === 'b').groupId).toBe('g2')
  })

  it('describes every rejection in user text, with a fallback', () => {
    for (const reason of [
      'cycle',
      'self-parent',
      'max-depth',
      'parent-in-other-group',
      'unknown-item',
      'unknown-parent',
      'sorted-reorder',
      'not-allowed',
      'no-move',
    ]) {
      expect(describeMoveRejection(reason)).toMatch(/\w/)
    }
    expect(describeMoveRejection('whatever')).toBe('That move is not allowed.')
  })
})
