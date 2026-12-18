// DEVELOPMENT-ONLY synthetic tasks, columns and people for a project's Project
// List (Figma 139:48). Shared by the real /projects route's sample source and
// the /__preview/project-list page; production never ships src/dev.
import { DEMO_FIELDS, DEMO_VALUES } from '@/dev/project-list/columnFixtures'
import { SEED_DETAILS, SEED_SUBTASKS } from '@/dev/project-list/taskFixtures'

// The seed tasks are dated around mid January, so the Overview measures from then.
export const SAMPLE_NOW = new Date('2026-01-16T09:00:00')

export const PEOPLE = [
  ['neha', 'Neha Patel'],
  ['rohit', 'Rohit Kumar'],
  ['asha', 'Asha Singh'],
  ['vikram', 'Vikram Shah'],
  ['manish', 'Manish Jain'],
  ['priya', 'Priya Desai'],
].map(([value, label]) => ({ value, label }))

const PRIORITIES = [
  { value: 'urgent', label: 'Urgent', color: 'red' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'medium', label: 'Medium', color: 'yellow' },
  { value: 'low', label: 'Low', color: 'green' },
]

const STATUS_OPTIONS = [
  { value: 'todo', label: 'To Do', color: 'gray' },
  { value: 'doing', label: 'In Progress', color: 'blue' },
  { value: 'review', label: 'In Review', color: 'purple' },
  { value: 'blocked', label: 'Blocked', color: 'red' },
  { value: 'done', label: 'Done', color: 'green' },
]
// The seed tasks' statuses (the Board groups by this column, which the List
// keeps hidden until it is switched on from Options).
const STATUS_BY_TASK = {
  t1: 'doing',
  t1a: 'todo',
  t2: 'review',
  t2a: 'done',
  t2b: 'doing',
  t2c: 'todo',
  t3: 'todo',
  t4: 'blocked',
  t5: 'done',
  t6: 'doing',
  t7: 'todo',
  t8: 'review',
  t9: 'doing',
}

const BASE_FIELDS = [
  { id: 'title', label: 'Name', type: 'text', width: 430 },
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'people',
    config: { multiple: false },
    width: 240,
  },
  {
    id: 'dueDate',
    label: 'Due date',
    type: 'date',
    display: 'short-date',
    width: 200,
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'priority',
    config: { options: PRIORITIES },
    width: 180,
  },
  {
    id: 'status',
    label: 'Status',
    type: 'status',
    config: { options: STATUS_OPTIONS },
    width: 160,
  },
]

// With ?columns=demo the demo columns bring their own Status column, so the
// plain one is left out (a project can have more than one, the Board uses the first).
export const fieldsFor = (demo) =>
  demo
    ? [...BASE_FIELDS.filter((f) => f.id !== 'status'), ...DEMO_FIELDS]
    : BASE_FIELDS

const task = (
  id,
  groupId,
  title,
  assignee,
  dueDate,
  priority,
  parentId = null,
) => ({
  id,
  groupId,
  parentId,
  values: { title, assignee, dueDate, priority },
})
export const withDetails = (item) => ({
  ...item,
  values: { ...item.values, status: STATUS_BY_TASK[item.id] },
  ...(SEED_DETAILS[item.id] && { details: SEED_DETAILS[item.id] }),
})

export const SEED_GROUPS = [
  { id: 'g-uiux', name: 'UI/UX' },
  { id: 'g-dev', name: 'Development' },
  { id: 'g-qa', name: 'QA' },
]
export const SEED_ITEMS = [
  task('t1', 'g-uiux', 'Logo Design', 'neha', '2026-01-17', 'urgent'),
  task('t1a', 'g-uiux', 'Logo concepts', 'neha', '2026-01-15', 'high', 't1'),
  task('t2', 'g-uiux', 'User Module Design', 'rohit', '2026-01-18', 'high'),
  ...SEED_SUBTASKS.map(([id, title, who]) =>
    task(id, 'g-uiux', title, who, '2026-01-19', 'medium', 't2'),
  ),
  task('t3', 'g-uiux', 'Admin Design', 'asha', '2026-01-20', 'medium'),
  task('t4', 'g-uiux', 'Wireframe Review', 'vikram', '2026-01-24', 'medium'),
  task(
    't5',
    'g-dev',
    'Setup Project Structure',
    'manish',
    '2026-01-16',
    'high',
  ),
  task(
    't6',
    'g-dev',
    'Implement Authentication',
    'priya',
    '2026-01-21',
    'medium',
  ),
  task('t7', 'g-dev', 'Integrate APIs', 'rohit', '2026-01-28', 'low'),
  task('t8', 'g-qa', 'Regression Testing', 'neha', '2026-02-02', 'medium'),
  task('t9', 'g-qa', 'Release Checklist', 'vikram', '2026-02-05', 'high'),
]

export function seedItems(demo) {
  return SEED_ITEMS.map(withDetails).map((item) =>
    demo && DEMO_VALUES[item.id]
      ? { ...item, values: { ...item.values, ...DEMO_VALUES[item.id] } }
      : item,
  )
}
