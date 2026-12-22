// What an automation rule can react to (triggers) and do (actions), and the
// pure helpers the screens use to build, describe, validate and filter rules.
// No React, no storage: the same model will serve a real backend later.
//
// A rule:
// {
//   id, projectId, name, enabled,
//   trigger: { type, config },
//   actions: [{ id, type, config }],   // run in order, 1..MAX_ACTIONS
//   createdBy, createdAt, updatedAt,   // ISO timestamps
//   runCount, lastRunAt,               // sample statistics only
// }
//
// Each trigger and action lists the settings (`fields`) it needs. A field's
// `kind` says where its choices come from: the rule's project (`section`,
// `member`), a fixed list (`priority`), or free input (`number`, `text`).
// `group` is the heading the workflow editor lists the option under.

export const MAX_ACTIONS = 5
export const NAME_MAX = 120
export const COMMENT_MAX = 500

export const PRIORITIES = [
  { id: 'urgent', label: 'Urgent' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
]

// Grouped and ordered like Asana's trigger list. Ids never change: saved
// rules refer to them (task_created is shown as "Task is added to this project").
export const TRIGGERS = [
  {
    type: 'task_moved',
    group: 'Task moved',
    label: 'Task is moved to a section',
    fields: [{ key: 'sectionId', kind: 'section', label: 'Section' }],
  },
  {
    type: 'task_created',
    group: 'Task moved',
    label: 'Task is added to this project',
    fields: [],
  },
  {
    type: 'task_assigned',
    group: 'Task field is changed',
    label: 'Task is assigned',
    fields: [],
  },
  {
    type: 'task_type_changed',
    group: 'Task field is changed',
    label: 'Task type is changed',
    fields: [],
  },
  {
    type: 'task_name_changed',
    group: 'Task field is changed',
    label: 'Task name is changed',
    fields: [],
  },
  {
    type: 'task_description_changed',
    group: 'Task field is changed',
    label: 'Task description is changed',
    fields: [],
  },
  {
    type: 'priority_changed',
    group: 'Task field is changed',
    label: 'Priority is set to',
    fields: [{ key: 'priority', kind: 'priority', label: 'Priority' }],
  },
  {
    type: 'due_date_changed',
    group: 'Due date is…',
    label: 'Due date is changed',
    fields: [],
  },
  {
    type: 'due_date_approaching',
    group: 'Due date is…',
    label: 'Due date is approaching',
    fields: [
      { key: 'days', kind: 'number', label: 'Days before', min: 1, max: 30 },
    ],
  },
  {
    type: 'task_overdue',
    group: 'Due date is…',
    label: 'Task is overdue',
    fields: [],
  },
  {
    type: 'start_date_changed',
    group: 'Start date is…',
    label: 'Start date is changed',
    fields: [],
  },
  {
    type: 'start_date_approaching',
    group: 'Start date is…',
    label: 'Start date is approaching',
    fields: [
      { key: 'days', kind: 'number', label: 'Days before', min: 1, max: 30 },
    ],
  },
  {
    type: 'start_date_passed',
    group: 'Start date is…',
    label: 'Start date has passed',
    fields: [],
  },
  {
    type: 'approval_status_changed',
    group: 'Status is changed',
    label: 'Approval status is changed',
    fields: [],
  },
  {
    type: 'task_unblocked',
    group: 'Status is changed',
    label: 'Task is no longer blocked',
    fields: [],
  },
  {
    type: 'task_completion_changed',
    group: 'Status is changed',
    label: 'Task or all subtasks completion status is changed',
    fields: [],
  },
  {
    type: 'task_completed',
    group: 'Status is changed',
    label: 'Task is marked complete',
    fields: [],
  },
  {
    type: 'attachment_added',
    group: 'Added to task',
    label: 'Attachment is added',
    fields: [],
  },
  {
    type: 'comment_added',
    group: 'Added to task',
    label: 'Comment is added',
    fields: [],
  },
  {
    type: 'collaborator_added',
    group: 'Added to task',
    label: 'Collaborator is added',
    fields: [],
  },
]

export const ACTIONS = [
  {
    type: 'assign_task',
    group: 'Update task fields',
    label: 'Assign task',
    fields: [{ key: 'memberId', kind: 'member', label: 'Assignee' }],
  },
  {
    type: 'move_to_section',
    group: 'Move task',
    label: 'Move to section',
    fields: [{ key: 'sectionId', kind: 'section', label: 'Section' }],
  },
  {
    type: 'set_due_date',
    group: 'Update task fields',
    label: 'Set due date',
    fields: [
      {
        key: 'daysFromNow',
        kind: 'number',
        label: 'Days from today',
        min: 0,
        max: 365,
      },
    ],
  },
  {
    type: 'set_priority',
    group: 'Update task fields',
    label: 'Set priority',
    fields: [{ key: 'priority', kind: 'priority', label: 'Priority' }],
  },
  {
    type: 'add_collaborator',
    group: 'Collaborate',
    label: 'Add collaborator',
    fields: [{ key: 'memberId', kind: 'member', label: 'Collaborator' }],
  },
  {
    type: 'add_comment',
    group: 'Collaborate',
    label: 'Add a comment',
    fields: [
      { key: 'text', kind: 'text', label: 'Comment', maxLength: COMMENT_MAX },
    ],
  },
  {
    type: 'mark_complete',
    group: 'Status',
    label: 'Mark task complete',
    fields: [],
  },
]

const TRIGGER_BY_TYPE = new Map(TRIGGERS.map((t) => [t.type, t]))
const ACTION_BY_TYPE = new Map(ACTIONS.map((a) => [a.type, a]))

/** Options grouped by their `group`, in first-seen order: [{ group, items }]. */
export function groupOptions(options) {
  const groups = new Map()
  for (const option of options) {
    if (!groups.has(option.group)) groups.set(option.group, [])
    groups.get(option.group).push(option)
  }
  return [...groups].map(([group, items]) => ({ group, items }))
}

export const triggerDef = (type) => TRIGGER_BY_TYPE.get(type)
export const actionDef = (type) => ACTION_BY_TYPE.get(type)

let localId = 0
/** A unique id for a new record (randomUUID where the platform offers it). */
export function newId(prefix = 'id') {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}_${globalThis.crypto.randomUUID()}`
  }
  localId += 1
  return `${prefix}_${Date.now().toString(36)}${localId}`
}

// Default setting values: the first section/member of the project, the first
// priority, the field's minimum (or 1) for numbers, empty text.
function defaultConfig(def, project) {
  const config = {}
  for (const field of def?.fields ?? []) {
    if (field.kind === 'section')
      config[field.key] = project?.sections[0]?.id ?? ''
    else if (field.kind === 'member')
      config[field.key] = project?.members[0]?.id ?? ''
    else if (field.kind === 'priority') config[field.key] = PRIORITIES[1].id
    else if (field.kind === 'number')
      config[field.key] = Math.max(field.min ?? 1, 1)
    else config[field.key] = ''
  }
  return config
}

export const newTrigger = (type, project) => ({
  type,
  config: defaultConfig(triggerDef(type), project),
})

export const newAction = (type, project) => ({
  id: newId('act'),
  type,
  config: defaultConfig(actionDef(type), project),
})

/** An empty draft for the rule builder. */
export function newDraft(project) {
  return {
    name: '',
    projectId: project?.id ?? '',
    enabled: true,
    trigger: newTrigger('task_created', project),
    actions: [newAction(ACTIONS[0].type, project)],
  }
}

/**
 * Re-points a draft at another project: project-specific settings (sections,
 * members) are reset to that project's defaults; everything else is kept.
 */
export function moveDraftToProject(draft, project) {
  const remap = (step, def) => {
    const config = { ...step.config }
    for (const field of def?.fields ?? []) {
      if (field.kind === 'section')
        config[field.key] = project?.sections[0]?.id ?? ''
      if (field.kind === 'member')
        config[field.key] = project?.members[0]?.id ?? ''
    }
    return { ...step, config }
  }
  return {
    ...draft,
    projectId: project?.id ?? '',
    trigger: remap(draft.trigger, triggerDef(draft.trigger.type)),
    actions: draft.actions.map((a) => remap(a, actionDef(a.type))),
  }
}

function valueLabel(field, value, project) {
  if (field.kind === 'section') {
    return (
      project?.sections.find((s) => s.id === value)?.name ?? 'a missing section'
    )
  }
  if (field.kind === 'member') {
    return (
      project?.members.find((m) => m.id === value)?.name ?? 'a missing member'
    )
  }
  if (field.kind === 'priority') {
    return PRIORITIES.find((p) => p.id === value)?.label ?? value
  }
  return String(value ?? '')
}

const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`

/** One readable line for a trigger, e.g. "Task is moved to In review". */
export function describeTrigger(trigger, project) {
  const def = triggerDef(trigger?.type)
  if (!def) return 'Unknown trigger'
  const c = trigger.config ?? {}
  switch (trigger.type) {
    case 'task_moved':
      return `Task is moved to ${valueLabel(def.fields[0], c.sectionId, project)}`
    case 'due_date_approaching':
      return `Due date is ${plural(c.days, 'day')} away`
    case 'start_date_approaching':
      return `Start date is ${plural(c.days, 'day')} away`
    case 'priority_changed':
      return `Priority is set to ${valueLabel(def.fields[0], c.priority, project)}`
    default:
      return def.label
  }
}

/** One readable line for an action, e.g. "Assign to Priya Sharma". */
export function describeAction(action, project) {
  const def = actionDef(action?.type)
  if (!def) return 'Unknown action'
  const c = action.config ?? {}
  const field = def.fields[0]
  switch (action.type) {
    case 'assign_task':
      return `Assign to ${valueLabel(field, c.memberId, project)}`
    case 'move_to_section':
      return `Move to ${valueLabel(field, c.sectionId, project)}`
    case 'set_due_date':
      return Number(c.daysFromNow) === 0
        ? 'Set due date to today'
        : `Set due date ${plural(c.daysFromNow, 'day')} out`
    case 'set_priority':
      return `Set priority to ${valueLabel(field, c.priority, project)}`
    case 'add_collaborator':
      return `Add ${valueLabel(field, c.memberId, project)} as collaborator`
    case 'add_comment': {
      const text = String(c.text ?? '').trim()
      return text.length > 40
        ? `Comment “${text.slice(0, 40)}…”`
        : `Comment “${text}”`
    }
    default:
      return def.label
  }
}

function fieldError(field, value, project) {
  if (field.kind === 'section') {
    return project?.sections.some((s) => s.id === value)
      ? ''
      : 'Choose a section.'
  }
  if (field.kind === 'member') {
    return project?.members.some((m) => m.id === value)
      ? ''
      : 'Choose a person.'
  }
  if (field.kind === 'priority') {
    return PRIORITIES.some((p) => p.id === value) ? '' : 'Choose a priority.'
  }
  if (field.kind === 'number') {
    const n = Number(value)
    const ok =
      value !== '' &&
      Number.isInteger(n) &&
      n >= (field.min ?? 0) &&
      n <= (field.max ?? Infinity)
    return ok
      ? ''
      : `Enter a whole number from ${field.min ?? 0} to ${field.max}.`
  }
  const text = String(value ?? '').trim()
  if (!text) return `Enter the ${field.label.toLowerCase()}.`
  if (field.maxLength && text.length > field.maxLength) {
    return `Use at most ${field.maxLength} characters.`
  }
  return ''
}

function stepErrors(def, step, project) {
  if (!def) return { type: 'Choose an option.' }
  const errors = {}
  for (const field of def.fields) {
    const message = fieldError(field, step.config?.[field.key], project)
    if (message) errors[field.key] = message
  }
  return errors
}

/**
 * Checks a draft against its project. Returns `{}` when it is valid, otherwise
 * `{ name?, projectId?, trigger?: {field: msg}, actions?: {actionId: {field: msg}}, form? }`.
 */
export function validateRule(draft, project) {
  const errors = {}
  const name = draft.name.trim()
  if (name.length > NAME_MAX)
    errors.name = `Use at most ${NAME_MAX} characters.`
  if (!project) errors.projectId = 'Choose a project.'

  const triggerErrors = stepErrors(
    triggerDef(draft.trigger?.type),
    draft.trigger ?? {},
    project,
  )
  if (Object.keys(triggerErrors).length) errors.trigger = triggerErrors

  if (!draft.actions?.length) {
    errors.form = 'Add at least one action.'
  } else if (draft.actions.length > MAX_ACTIONS) {
    errors.form = `A rule can have at most ${MAX_ACTIONS} actions.`
  }
  const actionErrors = {}
  for (const action of draft.actions ?? []) {
    const e = stepErrors(actionDef(action.type), action, project)
    if (Object.keys(e).length) actionErrors[action.id] = e
  }
  if (Object.keys(actionErrors).length) errors.actions = actionErrors
  return errors
}

export const hasErrors = (errors) => Object.keys(errors).length > 0

/** The saved name: what the user typed, or a summary of the rule. */
export function ruleName(draft, project) {
  const name = draft.name.trim()
  if (name) return name
  const first = describeAction(draft.actions[0], project)
  const more = draft.actions.length > 1 ? ` (+${draft.actions.length - 1})` : ''
  return `${describeTrigger(draft.trigger, project)} → ${first}${more}`
}

/**
 * Filters and sorts rules for the list.
 * @param {object[]} rules
 * @param {{ projectId?: string, status?: 'all'|'enabled'|'paused', search?: string, sort?: 'newest'|'name'|'runs' }} options
 * @param {(projectId: string) => object | undefined} projectOf
 */
export function filterRules(rules, options, projectOf) {
  const {
    projectId = '',
    status = 'all',
    search = '',
    sort = 'newest',
  } = options
  const needle = search.trim().toLowerCase()
  const matches = rules.filter((rule) => {
    if (projectId && rule.projectId !== projectId) return false
    if (status === 'enabled' && !rule.enabled) return false
    if (status === 'paused' && rule.enabled) return false
    if (!needle) return true
    const project = projectOf(rule.projectId)
    const text = [
      rule.name,
      project?.name,
      describeTrigger(rule.trigger, project),
      ...rule.actions.map((a) => describeAction(a, project)),
    ]
      .join(' ')
      .toLowerCase()
    return text.includes(needle)
  })
  const byName = (a, b) => a.name.localeCompare(b.name)
  const compare =
    {
      newest: (a, b) =>
        String(b.createdAt).localeCompare(String(a.createdAt)) || byName(a, b),
      name: byName,
      runs: (a, b) => (b.runCount ?? 0) - (a.runCount ?? 0) || byName(a, b),
    }[sort] ?? byName
  return [...matches].sort(compare)
}

/** Totals for the summary cards. */
export function summarize(rules) {
  return {
    total: rules.length,
    enabled: rules.filter((r) => r.enabled).length,
    runs: rules.reduce((sum, r) => sum + (r.runCount ?? 0), 0),
    projects: new Set(rules.map((r) => r.projectId)).size,
  }
}
