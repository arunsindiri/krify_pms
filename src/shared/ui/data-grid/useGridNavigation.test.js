// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { GROUP_COLUMN_ID, HEADER_ROW_ID } from './gridLayout'
import { moveTarget, resolvePosition } from './useGridNavigation'

const columns = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
const rows = [
  { id: 'g1', kind: 'group' },
  { id: 'r1' },
  { id: 'e1', kind: 'empty' },
  { id: 'r2' },
]

describe('resolvePosition', () => {
  it('defaults to the first header cell', () => {
    expect(resolvePosition(null, rows, columns)).toEqual({
      rowId: HEADER_ROW_ID,
      rowIndex: -1,
      columnId: 'a',
      colIndex: 0,
    })
  })

  it('keeps an existing row and column, and follows a row that moved', () => {
    const position = { rowId: 'r2', rowIndex: 3, columnId: 'b', colIndex: 1 }
    expect(resolvePosition(position, rows, columns)).toMatchObject({
      rowId: 'r2',
      rowIndex: 3,
      columnId: 'b',
    })
    const reordered = [rows[0], rows[3], rows[1]]
    expect(resolvePosition(position, reordered, columns)).toMatchObject({
      rowId: 'r2',
      rowIndex: 1,
    })
  })

  it('uses the group cell for a group row', () => {
    const position = { rowId: 'g1', rowIndex: 0, columnId: 'c', colIndex: 2 }
    expect(resolvePosition(position, rows, columns)).toMatchObject({
      rowId: 'g1',
      columnId: GROUP_COLUMN_ID,
      colIndex: 2,
    })
  })

  it('falls back to the row that took the place of a removed row, else the last, else the header', () => {
    const removed = { rowId: 'gone', rowIndex: 1, columnId: 'a', colIndex: 0 }
    expect(resolvePosition(removed, rows, columns).rowId).toBe('r1')
    const skipEmpty = { rowId: 'gone', rowIndex: 2, columnId: 'a', colIndex: 0 }
    expect(resolvePosition(skipEmpty, rows, columns).rowId).toBe('r2')
    const past = { rowId: 'gone', rowIndex: 9, columnId: 'a', colIndex: 0 }
    expect(resolvePosition(past, rows, columns).rowId).toBe('r2')
    expect(resolvePosition(removed, [], columns).rowId).toBe(HEADER_ROW_ID)
    expect(
      resolvePosition(removed, [{ id: 'e', kind: 'empty' }], columns).rowId,
    ).toBe(HEADER_ROW_ID)
  })

  it('falls back to the column now at the old index when a column disappears', () => {
    const position = { rowId: 'r1', rowIndex: 1, columnId: 'gone', colIndex: 2 }
    expect(resolvePosition(position, rows, columns).columnId).toBe('c')
    expect(resolvePosition(position, rows, columns.slice(0, 2)).columnId).toBe(
      'b',
    )
    expect(resolvePosition(position, rows, []).columnId).toBeNull()
  })
})

describe('moveTarget', () => {
  const at = (rowIndex, colIndex, columnId = columns[colIndex].id) => ({
    rowId: 'x',
    rowIndex,
    columnId,
    colIndex,
  })
  const move = (key, current, ctrl = false, pageSize = 2) =>
    moveTarget(key, ctrl, current, rows, columns, pageSize)

  it('moves vertically through navigable rows only, from and to the header', () => {
    expect(move('ArrowDown', at(-1, 1))).toEqual({ rowIndex: 0, colIndex: 1 })
    expect(move('ArrowDown', at(1, 1))).toEqual({ rowIndex: 3, colIndex: 1 }) // skips the empty row
    expect(move('ArrowDown', at(3, 1))).toEqual({ rowIndex: 3, colIndex: 1 })
    expect(move('ArrowUp', at(3, 1))).toEqual({ rowIndex: 1, colIndex: 1 })
    expect(move('ArrowUp', at(0, 1))).toEqual({ rowIndex: -1, colIndex: 1 })
    expect(move('ArrowUp', at(-1, 1))).toEqual({ rowIndex: -1, colIndex: 1 })
  })

  it('moves horizontally within bounds and not on a group row', () => {
    expect(move('ArrowRight', at(1, 0))).toEqual({ rowIndex: 1, colIndex: 1 })
    expect(move('ArrowRight', at(1, 2))).toEqual({ rowIndex: 1, colIndex: 2 })
    expect(move('ArrowLeft', at(1, 0))).toEqual({ rowIndex: 1, colIndex: 0 })
    expect(move('ArrowLeft', at(1, 2))).toEqual({ rowIndex: 1, colIndex: 1 })
    const group = at(0, 1, GROUP_COLUMN_ID)
    expect(move('ArrowRight', group)).toBeNull()
    expect(move('ArrowLeft', group)).toBeNull()
  })

  it('handles Home, End and their Ctrl variants', () => {
    expect(move('Home', at(1, 2))).toEqual({ rowIndex: 1, colIndex: 0 })
    expect(move('End', at(1, 0))).toEqual({ rowIndex: 1, colIndex: 2 })
    expect(move('Home', at(1, 2), true)).toEqual({ rowIndex: -1, colIndex: 0 })
    expect(move('End', at(1, 0), true)).toEqual({ rowIndex: 3, colIndex: 2 })
    expect(move('Home', at(0, 1, GROUP_COLUMN_ID))).toBeNull()
    expect(move('End', at(0, 1, GROUP_COLUMN_ID))).toBeNull()
  })

  it('pages by the given number of rows and ignores other keys', () => {
    expect(move('PageDown', at(-1, 0), false, 2)).toEqual({
      rowIndex: 1,
      colIndex: 0,
    })
    expect(move('PageDown', at(0, 0), false, 5)).toEqual({
      rowIndex: 3,
      colIndex: 0,
    })
    expect(move('PageUp', at(3, 0), false, 2)).toEqual({
      rowIndex: 0,
      colIndex: 0,
    })
    expect(move('a', at(1, 0))).toBeNull()
  })

  it('handles a grid with no navigable rows', () => {
    expect(moveTarget('End', true, at(-1, 0), [], columns, 3)).toEqual({
      rowIndex: -1,
      colIndex: 2,
    })
  })
})
