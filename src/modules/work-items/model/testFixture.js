// Small shared fixture for the work-items tests (not production code).
export const fields = [
  { id: 'title', label: 'Title', type: 'text' },
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'todo', label: 'To do', variant: 'neutral' },
      { value: 'done', label: 'Done', variant: 'success' },
    ],
  },
  {
    id: 'who',
    label: 'Who',
    type: 'person',
    options: [
      { value: 'u1', label: 'Ada' },
      { value: 'u2', label: 'Grace' },
    ],
  },
  { id: 'estimate', label: 'Estimate', type: 'number' },
  { id: 'done', label: 'Done', type: 'checkbox' },
  { id: 'tags', label: 'Tags', type: 'tags' },
  { id: 'due', label: 'Due', type: 'date' },
]

export const groups = [
  { id: 'g1', name: 'Alpha' },
  { id: 'g2', name: 'Beta' },
  { id: 'g3', name: 'Empty' },
]

const item = (id, groupId, parentId, title, extra = {}) => ({
  id,
  groupId,
  parentId,
  values: {
    title,
    status: 'todo',
    who: 'u1',
    estimate: 1,
    done: false,
    tags: ['x'],
    due: '2026-01-01',
    ...extra,
  },
})

export const items = [
  item('a', 'g1', null, 'Alpha task', { estimate: 5, status: 'done' }),
  item('a1', 'g1', 'a', 'Alpha sub', { estimate: 2 }),
  item('a11', 'g1', 'a1', 'Alpha nested', { estimate: 9 }),
  item('b', 'g1', null, 'Bravo task', { estimate: 3, who: 'u2' }),
  item('c', 'g2', null, 'Charlie task', { tags: ['y', 'z'] }),
]
