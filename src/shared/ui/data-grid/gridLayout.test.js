// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_COLUMN_WIDTH,
  buildRenderPlan,
  defaultRowLabel,
  fullColumnOrder,
  moveColumnOrder,
  nextSorting,
  resolveColumns,
  sanitizeColumns,
  sanitizeRows,
} from './gridLayout'

const col = (id, extra = {}) => ({ id, header: id.toUpperCase(), ...extra })

describe('sanitizeColumns / sanitizeRows', () => {
  it('keeps valid, unique ids in order', () => {
    const { columns, problems } = sanitizeColumns([col('a'), col('b')])
    expect(columns.map((c) => c.id)).toEqual(['a', 'b'])
    expect(problems).toEqual([])
  })

  it('drops invalid and duplicate ids and reports each', () => {
    const { columns, problems } = sanitizeColumns([
      col('a'),
      col('a', { header: 'dup' }),
      { header: 'no id' },
      { id: '' },
      { id: 7 },
      null,
    ])
    expect(columns).toHaveLength(1)
    expect(columns[0].header).toBe('A')
    expect(problems).toHaveLength(5)
    expect(problems[0]).toMatch(/Duplicate column id "a"/)
  })

  it('applies the same rules to rows and tolerates missing input', () => {
    const { rows, problems } = sanitizeRows([
      { id: 'r1' },
      { id: 'r1' },
      {},
      { id: 'r2' },
    ])
    expect(rows.map((r) => r.id)).toEqual(['r1', 'r2'])
    expect(problems).toHaveLength(2)
    expect(sanitizeRows(undefined).rows).toEqual([])
    expect(sanitizeColumns(undefined).columns).toEqual([])
  })
})

describe('resolveColumns', () => {
  const columns = [
    col('a'),
    col('b', { width: 200 }),
    col('c', { minWidth: 100 }),
  ]

  it('uses definition order, default and own widths without state', () => {
    const { columns: result, totalWidth } = resolveColumns(columns)
    expect(result.map((c) => c.id)).toEqual(['a', 'b', 'c'])
    expect(result.map((c) => c.width)).toEqual([
      DEFAULT_COLUMN_WIDTH,
      200,
      DEFAULT_COLUMN_WIDTH,
    ])
    expect(totalWidth).toBe(DEFAULT_COLUMN_WIDTH * 2 + 200)
  })

  it('applies order, hiding and sizing, clamped to the minimum width', () => {
    const { columns: result } = resolveColumns(columns, {
      order: ['c', 'a', 'b'],
      visibility: { a: false },
      sizing: { c: 10, b: 320 },
    })
    expect(result.map((c) => c.id)).toEqual(['c', 'b'])
    expect(result.map((c) => c.width)).toEqual([100, 320])
  })

  it('pins columns first with cumulative offsets', () => {
    const { columns: result } = resolveColumns(columns, { pinned: ['c', 'b'] })
    expect(result.map((c) => [c.id, c.pinned, c.left])).toEqual([
      ['b', true, 0],
      ['c', true, 200],
      ['a', false, 200 + DEFAULT_COLUMN_WIDTH],
    ])
  })

  it('handles added and removed columns without state migration', () => {
    const state = {
      order: ['b', 'gone', 'a'],
      pinned: ['gone'],
      visibility: { gone: false },
    }
    const { columns: result } = resolveColumns(columns, state)
    // ids missing from the state follow the ordered ones; unknown ids are ignored
    expect(result.map((c) => c.id)).toEqual(['b', 'a', 'c'])
  })

  it('ignores duplicate ids in the order and returns nothing for no columns', () => {
    expect(
      resolveColumns(columns, { order: ['a', 'a'] }).columns.map((c) => c.id),
    ).toEqual(['a', 'b', 'c'])
    expect(resolveColumns([], {})).toEqual({ columns: [], totalWidth: 0 })
  })
})

describe('nextSorting', () => {
  it('cycles ascending, descending, none, and restarts on another column', () => {
    const asc = nextSorting(null, 'a')
    expect(asc).toEqual({ columnId: 'a', direction: 'asc' })
    const desc = nextSorting(asc, 'a')
    expect(desc).toEqual({ columnId: 'a', direction: 'desc' })
    expect(nextSorting(desc, 'a')).toBeNull()
    expect(nextSorting(desc, 'b')).toEqual({ columnId: 'b', direction: 'asc' })
  })
})

describe('defaultRowLabel', () => {
  const column = { accessor: (data) => data.name }
  it('uses the first column text, then the row id', () => {
    expect(defaultRowLabel({ id: 'r', data: { name: 'Ada' } }, column)).toBe(
      'Ada',
    )
    expect(defaultRowLabel({ id: 'r', data: { name: '' } }, column)).toBe('r')
    expect(defaultRowLabel({ id: 'r', data: {} }, undefined)).toBe('r')
  })

  it('uses a group label and never reads empty or data-less rows', () => {
    expect(
      defaultRowLabel(
        { id: 'g', kind: 'group', data: { label: 'Group 1' } },
        column,
      ),
    ).toBe('Group 1')
    expect(
      defaultRowLabel({ id: 'g', kind: 'group', data: null }, column),
    ).toBe('g')
    expect(
      defaultRowLabel({ id: 'e', kind: 'empty', data: null }, column),
    ).toBe('e')
  })
})

describe('buildRenderPlan', () => {
  it('mounts everything with no spacers when all indexes are given', () => {
    expect(buildRenderPlan([0, 1, 2], 3, 40)).toEqual([
      { type: 'row', index: 0 },
      { type: 'row', index: 1 },
      { type: 'row', index: 2 },
    ])
  })

  it('adds a leading and a trailing spacer for a window', () => {
    expect(buildRenderPlan([5, 6], 10, 40)).toEqual([
      { type: 'spacer', key: 'gap-0', height: 200 },
      { type: 'row', index: 5 },
      { type: 'row', index: 6 },
      { type: 'spacer', key: 'gap-7', height: 120 },
    ])
  })

  it('keeps a retained off-screen row at its true position', () => {
    const plan = buildRenderPlan([0, 1, 9], 10, 20)
    expect(plan).toEqual([
      { type: 'row', index: 0 },
      { type: 'row', index: 1 },
      { type: 'spacer', key: 'gap-2', height: 140 },
      { type: 'row', index: 9 },
    ])
    const total = plan.reduce(
      (sum, e) => sum + (e.type === 'spacer' ? e.height : 20),
      0,
    )
    expect(total).toBe(200)
  })

  it('is one spacer for an empty window and nothing for no rows', () => {
    expect(buildRenderPlan([], 4, 10)).toEqual([
      { type: 'spacer', key: 'gap-0', height: 40 },
    ])
    expect(buildRenderPlan([], 0, 10)).toEqual([])
  })
})

describe('fullColumnOrder / moveColumnOrder', () => {
  const cols = [col('a'), col('b'), col('c')]

  it('lists every column, ordered ones first, ignoring unknown and duplicate ids', () => {
    expect(fullColumnOrder(cols, { order: ['c', 'x', 'c'] })).toEqual([
      'c',
      'a',
      'b',
    ])
    expect(fullColumnOrder(cols)).toEqual(['a', 'b', 'c'])
  })

  it('moves a column before or after another and returns the same array when nothing changes', () => {
    const order = ['a', 'b', 'c']
    expect(moveColumnOrder(order, 'a', 'c', 'after')).toEqual(['b', 'c', 'a'])
    expect(moveColumnOrder(order, 'c', 'a', 'before')).toEqual(['c', 'a', 'b'])
    expect(moveColumnOrder(order, 'a', 'a', 'after')).toBe(order)
    expect(moveColumnOrder(order, 'a', 'zz', 'after')).toBe(order)
    expect(moveColumnOrder(order, 'zz', 'a', 'after')).toBe(order)
  })
})
