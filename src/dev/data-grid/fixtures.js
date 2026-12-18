// Deterministic synthetic work-item fixtures for the development previews and
// benchmarks. PROVISIONAL UI-side shape (see
// src/modules/work-items/model/workItem.js), not a backend contract.

export const STATUS_OPTIONS = [
  { value: 'todo', label: 'To do', variant: 'neutral' },
  { value: 'progress', label: 'In progress', variant: 'brand' },
  { value: 'review', label: 'In review', variant: 'warning' },
  { value: 'done', label: 'Done', variant: 'success' },
]
export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', variant: 'neutral' },
  { value: 'medium', label: 'Medium', variant: 'brand' },
  { value: 'high', label: 'High', variant: 'warning' },
  { value: 'urgent', label: 'Urgent', variant: 'danger' },
]
export const PEOPLE_OPTIONS = [
  'Asha Rao',
  'Ben Carter',
  'Chen Wei',
  'Dana Ortiz',
  'Eli Novak',
  'Farah Khan',
  'Gus Lindqvist',
  'Hana Sato',
  'Ivo Petrov',
  'Jo Martin',
  'Kofi Mensah',
  'Lena Fischer',
].map((label, index) => ({ value: `u-${index + 1}`, label }))
const TAGS = ['ui', 'api', 'bug', 'infra', 'docs', 'ux', 'perf', 'qa']
const CHOICES = ['Alpha', 'Beta', 'Gamma', 'Delta'].map((label) => ({
  value: label.toLowerCase(),
  label,
}))

const BASE_FIELDS = [
  { id: 'title', label: 'Task', type: 'text', width: 320 },
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: STATUS_OPTIONS,
    width: 140,
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    options: PRIORITY_OPTIONS,
    width: 120,
  },
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'person',
    options: PEOPLE_OPTIONS,
    width: 170,
  },
  { id: 'dueDate', label: 'Due date', type: 'date', width: 140 },
  { id: 'done', label: 'Done', type: 'checkbox', width: 80 },
  { id: 'estimate', label: 'Estimate (h)', type: 'number', width: 120 },
  { id: 'tags', label: 'Tags', type: 'tags', width: 200 },
]
const CUSTOM_TYPES = ['text', 'number', 'checkbox', 'date', 'select', 'tags']

export const SCENARIOS = {
  small: { itemCount: 100, columnCount: 8 },
  medium: { itemCount: 1000, columnCount: 15 },
  large: { itemCount: 5000, columnCount: 25 },
  stress: { itemCount: 10000, columnCount: 40 },
}

// mulberry32: small deterministic PRNG.
export function createRandom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = (random, list) => list[Math.floor(random() * list.length)]
const isoDate = (offset) =>
  new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10)

export function generateFields(columnCount) {
  const fields = BASE_FIELDS.slice(0, columnCount)
  for (let n = 0; fields.length < columnCount; n += 1) {
    const type = CUSTOM_TYPES[n % CUSTOM_TYPES.length]
    fields.push({
      id: `cf${n + 1}`,
      label: `Custom ${n + 1}`,
      type,
      width: type === 'checkbox' ? 100 : 150,
      ...(type === 'select' ? { options: CHOICES } : {}),
    })
  }
  return fields
}

function valueFor(field, random) {
  switch (field.type) {
    case 'text':
      return `Note ${Math.floor(random() * 1000)}`
    case 'number':
      return Math.floor(random() * 100)
    case 'checkbox':
      return random() > 0.5
    case 'date':
      return isoDate(Math.floor(random() * 365))
    case 'select':
    case 'person':
      return pick(random, field.options).value
    default:
      return [pick(random, TAGS)]
  }
}

/**
 * Groups grow with size; the last group is always empty so the empty state is
 * exercised; about 60% of items are tasks, the rest subtasks and nested
 * subtasks (up to 4 levels).
 * @returns {{ groups, items, fields }}
 */
export function generateWorkItems({ itemCount, columnCount, seed = 20260101 }) {
  const random = createRandom(seed)
  const fields = generateFields(columnCount)
  const groupCount = Math.max(3, Math.round(Math.sqrt(itemCount) / 2))
  const groups = Array.from({ length: groupCount }, (_, i) => ({
    id: `g-${i + 1}`,
    name: `Group ${i + 1}`,
  }))
  const fillable = groups.slice(0, -1)
  const eligibleParents = new Map(fillable.map((g) => [g.id, []]))
  const depthById = new Map()
  const items = []

  for (let n = 1; n <= itemCount; n += 1) {
    const group = pick(random, fillable)
    const parents = eligibleParents.get(group.id)
    let parentId = null
    if (parents.length > 0 && random() < 0.4) parentId = pick(random, parents)
    const depth = parentId ? depthById.get(parentId) + 1 : 0
    const id = `wi-${n}`
    depthById.set(id, depth)
    if (depth < 3) parents.push(id)
    const values = {}
    for (const field of fields) {
      values[field.id] =
        field.id === 'title'
          ? `${parentId ? 'Subtask' : 'Task'} ${n}`
          : valueFor(field, random)
    }
    items.push({ id, groupId: group.id, parentId, values })
  }
  return { groups, items, fields }
}
