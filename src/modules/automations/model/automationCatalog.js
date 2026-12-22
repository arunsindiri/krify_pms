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
// `member`), the workspace (`project`), a fixed list (`priority`, or `choice`
// with its own `options` and `default`), or free input (`number`, `text`).
// A `choice` with no saved value counts as its `default`, so a rule saved
// before the field existed keeps working.
// `group` is the heading the workflow editor lists the option under.

export const MAX_ACTIONS = 5
export const NAME_MAX = 120
export const COMMENT_MAX = 500
export const TEXT_MAX = 2000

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

// Grouped, named and ordered like Asana's action list. Ids never change: saved
// rules refer to them, so older ids keep their meaning under the new names
// (mark_complete now also marks incomplete; add_collaborator also removes).
export const ACTIONS = [
  {
    type: 'move_to_section',
    group: 'Move task',
    label: 'Move to a section…',
    fields: [{ key: 'sectionId', kind: 'section', label: 'Section' }],
  },
  {
    type: 'add_to_project',
    group: 'Move task',
    label: 'Move or add to project…',
    fields: [
      {
        key: 'mode',
        kind: 'choice',
        label: 'Move or add',
        options: [
          { id: 'add', name: 'Add to project (keep it here too)' },
          { id: 'move', name: 'Move to project' },
        ],
        default: 'add',
      },
      { key: 'projectId', kind: 'project', label: 'Project' },
    ],
  },
  {
    type: 'remove_from_project',
    group: 'Move task',
    label: 'Remove task from the project',
    fields: [],
  },
  {
    type: 'draft_ai_update',
    group: 'Change status',
    label: 'Draft an update with AI…',
    fields: [
      {
        key: 'instructions',
        kind: 'text',
        label: 'Instructions',
        maxLength: TEXT_MAX,
        placeholder: 'What should the update cover?',
      },
    ],
  },
  {
    type: 'mark_complete',
    group: 'Change status',
    label: 'Change completion status to…',
    fields: [
      {
        key: 'status',
        kind: 'choice',
        label: 'Completion status',
        options: [
          { id: 'complete', name: 'Complete' },
          { id: 'incomplete', name: 'Incomplete' },
        ],
        default: 'complete',
      },
    ],
  },
  {
    type: 'assign_task',
    group: 'Change task field to…',
    label: 'Change assignee to…',
    fields: [{ key: 'memberId', kind: 'member', label: 'Assignee' }],
  },
  {
    type: 'set_due_date',
    group: 'Change task field to…',
    label: 'Change due date to…',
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
    type: 'set_task_name',
    group: 'Change task field to…',
    label: 'Set task name to',
    fields: [
      {
        key: 'text',
        kind: 'text',
        label: 'Task name',
        maxLength: NAME_MAX,
        placeholder: 'New task name',
        rows: 1,
      },
    ],
  },
  {
    type: 'set_task_description',
    group: 'Change task field to…',
    label: 'Set task description to',
    fields: [
      {
        key: 'text',
        kind: 'text',
        label: 'Description',
        maxLength: TEXT_MAX,
        placeholder: 'New task description',
      },
    ],
  },
  {
    type: 'set_priority',
    group: 'Change task field to…',
    label: 'Change priority to…',
    fields: [{ key: 'priority', kind: 'priority', label: 'Priority' }],
  },
  {
    type: 'create_task',
    group: 'Create new',
    label: 'Create a task…',
    fields: [
      {
        key: 'name',
        kind: 'text',
        label: 'Task name',
        maxLength: NAME_MAX,
        placeholder: 'Name of the new task',
        rows: 1,
      },
      { key: 'sectionId', kind: 'section', label: 'Section' },
    ],
  },
  {
    type: 'create_subtasks',
    group: 'Create new',
    label: 'Create subtasks…',
    fields: [
      {
        key: 'names',
        kind: 'text',
        label: 'Subtasks',
        maxLength: TEXT_MAX,
        placeholder: 'One subtask per line',
      },
    ],
  },
  {
    type: 'create_approval',
    group: 'Create new',
    label: 'Create approvals…',
    fields: [
      {
        key: 'name',
        kind: 'text',
        label: 'Approval name',
        maxLength: NAME_MAX,
        placeholder: 'What needs approving?',
        rows: 1,
      },
      { key: 'memberId', kind: 'member', label: 'Approver' },
    ],
  },
  {
    type: 'convert_to_project',
    group: 'Convert task to…',
    label: 'Convert task to project',
    fields: [],
  },
  {
    type: 'set_task_type',
    group: 'Convert task to…',
    label: 'Set task type to',
    fields: [
      {
        key: 'taskType',
        kind: 'choice',
        label: 'Task type',
        options: [
          { id: 'task', name: 'Task' },
          { id: 'milestone', name: 'Milestone' },
          { id: 'approval', name: 'Approval' },
        ],
        default: 'milestone',
      },
    ],
  },
  {
    type: 'add_comment',
    group: 'Add to task',
    label: 'Add comment',
    fields: [
      {
        key: 'text',
        kind: 'text',
        label: 'Comment',
        maxLength: COMMENT_MAX,
        placeholder: 'Write the comment to post',
      },
    ],
  },
  {
    type: 'add_collaborator',
    group: 'Add to task',
    label: 'Add or remove collaborators',
    fields: [
      {
        key: 'mode',
        kind: 'choice',
        label: 'Add or remove',
        options: [
          { id: 'add', name: 'Add' },
          { id: 'remove', name: 'Remove' },
        ],
        default: 'add',
      },
      { key: 'memberId', kind: 'member', label: 'Collaborator' },
    ],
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
    else if (field.kind === 'choice')
      config[field.key] = field.default ?? field.options[0].id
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
    actions: [newAction('assign_task', project)],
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

function valueLabel(field, value, project, projects) {
  if (field.kind === 'choice') {
    const id = value ?? field.default
    return field.options.find((o) => o.id === id)?.name ?? id
  }
  if (field.kind === 'project') {
    return projects?.find((p) => p.id === value)?.name ?? 'another project'
  }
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

const quote = (value, max = 40) => {
  const text = String(value ?? '').trim()
  return text.length > max ? `“${text.slice(0, max)}…”` : `“${text}”`
}

/**
 * One readable line for an action, e.g. "Assign to Priya Sharma".
 * `projects` (all of them) names the target of "Move or add to project".
 */
export function describeAction(action, project, projects) {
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
    case 'add_collaborator': {
      const who = valueLabel(def.fields[1], c.memberId, project)
      return c.mode === 'remove'
        ? `Remove ${who} as collaborator`
        : `Add ${who} as collaborator`
    }
    case 'add_comment':
      return `Comment ${quote(c.text)}`
    case 'add_to_project': {
      const where = valueLabel(def.fields[1], c.projectId, project, projects)
      return c.mode === 'move' ? `Move to ${where}` : `Add to ${where}`
    }
    case 'remove_from_project':
      return 'Remove from this project'
    case 'draft_ai_update':
      return 'Draft an update with AI'
    case 'mark_complete':
      return c.status === 'incomplete'
        ? 'Mark task incomplete'
        : 'Mark task complete'
    case 'set_task_name':
      return `Rename to ${quote(c.text)}`
    case 'set_task_description':
      return 'Set the description'
    case 'create_task':
      return `Create task ${quote(c.name)}`
    case 'create_subtasks': {
      const n = String(c.names ?? '')
        .split('\n')
        .filter((line) => line.trim()).length
      return n ? `Create ${plural(n, 'subtask')}` : 'Create subtasks'
    }
    case 'create_approval':
      return `Ask ${valueLabel(def.fields[1], c.memberId, project)} to approve ${quote(c.name)}`
    case 'set_task_type':
      return `Set task type to ${valueLabel(field, c.taskType, project)}`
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
  if (field.kind === 'choice') {
    return field.options.some((o) => o.id === (value ?? field.default))
      ? ''
      : 'Choose an option.'
  }
  if (field.kind === 'project') {
    return value && value !== project?.id ? '' : 'Choose another project.'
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
export function ruleName(draft, project, projects) {
  const name = draft.name.trim()
  if (name) return name
  const first = describeAction(draft.actions[0], project, projects)
  const more = draft.actions.length > 1 ? ` (+${draft.actions.length - 1})` : ''
  return `${describeTrigger(draft.trigger, project)} → ${first}${more}`
}

/**
 * Filters and sorts rules for the list.
 * @param {object[]} rules
 * Each sort has a natural order (newest first for dates, A–Z for names, most
 * runs first); `reverse` flips it, as a second click on a column header does.
 * @param {{ projectId?: string, status?: 'all'|'enabled'|'paused', search?: string, sort?: 'modified'|'newest'|'activity'|'name'|'runs', reverse?: boolean }} options
 * @param {(projectId: string) => object | undefined} projectOf
 */
export function filterRules(rules, options, projectOf) {
  const {
    projectId = '',
    status = 'all',
    search = '',
    sort = 'newest',
    reverse = false,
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
      modified: (a, b) =>
        String(b.updatedAt ?? b.createdAt).localeCompare(
          String(a.updatedAt ?? a.createdAt),
        ) || byName(a, b),
      // Most recent run first; rules that never ran come last.
      activity: (a, b) =>
        String(b.lastRunAt ?? '').localeCompare(String(a.lastRunAt ?? '')) ||
        byName(a, b),
      name: byName,
      runs: (a, b) => (b.runCount ?? 0) - (a.runCount ?? 0) || byName(a, b),
    }[sort] ?? byName
  const sorted = [...matches].sort(compare)
  return reverse ? sorted.reverse() : sorted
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
