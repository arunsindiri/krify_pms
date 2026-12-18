// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildOverview, statusKind } from './overview'

const status = {
  id: 'st',
  label: 'Status',
  type: 'status',
  config: {
    options: [
      { value: 'todo', label: 'To Do', color: 'gray' },
      { value: 'doing', label: 'In Progress', color: 'blue' },
      { value: 'done', label: 'Done', color: 'green' },
    ],
  },
}
const fields = [
  { id: 'title', type: 'text' },
  status,
  { id: 'who', type: 'people' },
  { id: 'due', type: 'date' },
]
const people = [
  { value: 'n', label: 'Neha' },
  { value: 'r', label: 'Rohit' },
]
const t = (id, st, who, due, extra = {}) => ({
  id,
  groupId: 'g',
  parentId: null,
  values: { title: id, st, who, due },
  ...extra,
})
const items = [
  t('a', 'todo', undefined, '2026-01-10'),
  t('b', 'doing', 'n', '2026-01-17'),
  t('c', 'doing', 'n', '2026-02-20'),
  t('d', 'done', 'r', '2026-01-05'),
  t('e', 'todo', 'r', null, { details: { completed: true } }),
]
const now = new Date('2026-01-15T10:00:00')

describe('project overview', () => {
  it('sorts status options into done, progress and to do by their label', () => {
    expect(statusKind({ label: 'Done' })).toBe('done')
    expect(statusKind({ label: 'Completed' })).toBe('done')
    expect(statusKind({ label: 'In Progress' })).toBe('progress')
    expect(statusKind({ label: 'Stuck' })).toBe('todo')
    expect(statusKind(undefined)).toBe('todo')
  })

  it('counts unassigned, in progress and completed tasks', () => {
    const o = buildOverview({ items, fields, people, now })
    expect(o).toMatchObject({
      unassigned: 1,
      inProgress: 2,
      completed: 2,
      total: 5,
    })
  })

  it('counts tasks per status and per assignee with percentages', () => {
    const o = buildOverview({ items, fields, people, now })
    expect(o.byStatus.map((s) => [s.label, s.value])).toEqual([
      ['To Do', 2],
      ['In Progress', 2],
      ['Done', 1],
    ])
    expect(o.byAssignee.map((a) => [a.label, a.value, a.percent])).toEqual([
      ['Neha', 2, 50],
      ['Rohit', 2, 50],
    ])
  })

  it('lists open tasks that are overdue or due within the week, and some done ones', () => {
    const o = buildOverview({ items, fields, people, now })
    expect(o.dueGroups.map((g) => [g.id, g.tasks.map((x) => x.id)])).toEqual([
      ['overdue', ['a']],
      ['week', ['b']],
      ['done', ['d', 'e']],
    ])
  })

  it('copes with a project without a status or assignee column', () => {
    const o = buildOverview({ items: [t('x')], fields: [fields[0]] })
    expect(o).toMatchObject({
      unassigned: 1,
      inProgress: 0,
      completed: 0,
      byStatus: [],
      byAssignee: [],
    })
  })

  it('limits overdue tasks to the range and can leave subtasks out', () => {
    const old = t('o', 'todo', 'n', '2025-10-01')
    const sub = t('s', 'todo', 'n', '2026-01-16', { parentId: 'a' })
    const list = [...items, old, sub]
    expect(
      buildOverview({
        items: list,
        fields,
        people,
        now,
        rangeDays: 30,
      }).dueGroups[0].tasks.map((x) => x.id),
    ).toEqual(['a'])
    expect(
      buildOverview({
        items: list,
        fields,
        people,
        now,
        rangeDays: 120,
      }).dueGroups[0].tasks.map((x) => x.id),
    ).toEqual(['o', 'a'])
    const week = (o) =>
      o.dueGroups.find((g) => g.id === 'week').tasks.map((x) => x.id)
    expect(week(buildOverview({ items: list, fields, people, now }))).toEqual([
      's',
      'b',
    ])
    expect(
      week(
        buildOverview({
          items: list,
          fields,
          people,
          now,
          includeSubtasks: false,
        }),
      ),
    ).toEqual(['b'])
  })
})
