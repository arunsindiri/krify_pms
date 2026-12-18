// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { getSelectionState, toggleSelection } from './selection'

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

describe('selection', () => {
  it('selecting a parent selects its subtree; partial state is reported', () => {
    let selected = toggleSelection(items, {}, 'a')
    expect(Object.keys(selected).sort()).toEqual(['a', 'a1', 'a11', 'a2'])
    expect(getSelectionState(items, selected, 'a')).toBe('all')
    selected = toggleSelection(items, selected, 'a2')
    expect(getSelectionState(items, selected, 'a')).toBe('some')
    expect(getSelectionState(items, selected, 'b')).toBe('none')
    selected = toggleSelection(items, selected, 'a')
    expect(Object.keys(selected)).toEqual([])
  })
})
