// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  buildCalendar,
  colorOf,
  entryOf,
  isOverdue,
  layoutWeek,
  movedDates,
} from '@/modules/work-items/model/calendar'
import { weekOf } from '@/shared/lib/date/days'

const fields = [
  { id: 'title', type: 'text' },
  { id: 'due', type: 'date' },
  {
    id: 'status',
    type: 'status',
    config: {
      options: [
        { value: 'todo', label: 'To Do', color: 'gray' },
        { value: 'done', label: 'Done', color: 'green' },
      ],
    },
  },
]
const task = (id, due, extra = {}) => ({
  id,
  groupId: 'g1',
  parentId: null,
  values: { title: id, due, status: 'todo' },
  ...extra,
})
const options = { sectionId: '', showCompleted: true, showSubtasks: false }
const ctx = { fields }
const build = (items, over = {}) =>
  buildCalendar({ items, fields, options: { ...options, ...over }, ctx })

describe('calendar model', () => {
  it('schedules by due date and by start date for a range', () => {
    const range = task('r', '2026-01-20', {
      details: { startDate: '2026-01-18' },
    })
    expect(entryOf(range, fields[1])).toMatchObject({
      start: '2026-01-18',
      end: '2026-01-20',
    })
    expect(entryOf(task('s', '2026-01-20'), fields[1])).toMatchObject({
      start: '2026-01-20',
      end: '2026-01-20',
    })
    expect(entryOf(task('n', null), fields[1])).toBeNull()
    // start after due is not a range
    const bad = task('b', '2026-01-10', {
      details: { startDate: '2026-01-15' },
    })
    expect(entryOf(bad, fields[1]).start).toBe('2026-01-10')
  })

  it('splits scheduled from unscheduled and hides subtasks unless asked', () => {
    const items = [
      task('a', '2026-01-20'),
      task('b', null),
      task('c', '2026-01-21', { parentId: 'a' }),
    ]
    const out = build(items)
    expect(out.scheduled.map((e) => e.item.id)).toEqual(['a'])
    expect(out.unscheduled.map((i) => i.id)).toEqual(['b'])
    expect(build(items, { showSubtasks: true }).scheduled).toHaveLength(2)
  })

  it('hides completed tasks, filters by section and applies the shared List filter', () => {
    const done = task('d', '2026-01-20', { details: { completed: true } })
    const other = task('o', '2026-01-20', { groupId: 'g2' })
    expect(build([done]).scheduled).toHaveLength(1)
    expect(build([done], { showCompleted: false }).scheduled).toHaveLength(0)
    expect(
      build([task('a', '2026-01-20'), other], {
        sectionId: 'g2',
      }).scheduled.map((e) => e.item.id),
    ).toEqual(['o'])
    const filtered = buildCalendar({
      items: [
        task('a', '2026-01-20'),
        {
          ...task('x', '2026-01-20'),
          values: { title: 'x', due: '2026-01-20', status: 'done' },
        },
      ],
      fields,
      view: { filter: { equals: { status: 'done' } } },
      options,
      ctx,
    })
    expect(filtered.scheduled.map((e) => e.item.id)).toEqual(['x'])
  })

  it('marks overdue only when past due and not completed', () => {
    const entry = entryOf(task('a', '2026-01-10'), fields[1])
    expect(isOverdue(entry, '2026-01-11')).toBe(true)
    expect(isOverdue(entry, '2026-01-10')).toBe(false)
    const done = entryOf(
      task('d', '2026-01-10', { details: { completed: true } }),
      fields[1],
    )
    expect(isOverdue(done, '2026-01-20')).toBe(false)
  })

  it('lays multi-day bars into lanes and clips them to the week', () => {
    const days = weekOf('2026-01-14') // Jan 11 - 17
    const e = (id, start, end) => ({ item: task(id, end), start, end })
    const { bars, laneCount } = layoutWeek(days, [
      e('long', '2026-01-09', '2026-01-13'),
      e('a', '2026-01-12', '2026-01-12'),
      e('b', '2026-01-14', '2026-01-20'),
      e('out', '2026-02-01', '2026-02-02'),
    ])
    expect(bars.map((b) => b.entry.item.id)).toEqual(['long', 'a', 'b'])
    expect(bars[0]).toMatchObject({
      startCol: 0,
      endCol: 2,
      continuesBefore: true,
      continuesAfter: false,
    })
    expect(bars[1].lane).toBe(1) // overlaps the long bar
    expect(bars[2]).toMatchObject({
      startCol: 3,
      endCol: 6,
      continuesAfter: true,
      lane: 0,
    })
    expect(laneCount).toBe(2)
  })

  it('moves the whole span when dragged, keeping its length', () => {
    const range = entryOf(
      task('r', '2026-01-20', { details: { startDate: '2026-01-18' } }),
      fields[1],
    )
    expect(movedDates(range, '2026-01-19', '2026-01-26')).toEqual({
      due: '2026-01-27',
      startDate: '2026-01-25',
    })
    const single = entryOf(task('s', '2026-01-20'), fields[1])
    expect(movedDates(single, '2026-01-20', '2026-01-18')).toEqual({
      due: '2026-01-18',
    })
    expect(movedDates(null, null, '2026-01-18')).toEqual({ due: '2026-01-18' })
  })

  it('colors by status option, section or none', () => {
    const groups = [{ id: 'g1' }, { id: 'g2' }]
    expect(colorOf(task('a', null), 'status', { fields, groups })).toBe('gray')
    expect(
      colorOf({ ...task('a', null), values: { status: 'done' } }, 'status', {
        fields,
        groups,
      }),
    ).toBe('green')
    expect(
      colorOf(task('a', null, { groupId: 'g2' }), 'section', {
        fields,
        groups,
      }),
    ).toBe('purple')
    expect(colorOf(task('a', null), 'none', { fields, groups })).toBe('blue')
  })
})
