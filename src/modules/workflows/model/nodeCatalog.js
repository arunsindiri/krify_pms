// The node types a workflow is built from, in the spirit of n8n: triggers
// start a workflow, the other nodes act on Krify, decide where the data goes
// or work out dates. Pure data and functions, no React.
//
// A node type:
// - `type`: stable id saved in workflows (never rename one)
// - `group`: where the node picker lists it (see GROUPS)
// - `label`, `description`: shown in the picker and as the node's default name
// - `trigger`: true for nodes that start a workflow (they have no input)
// - `fields`: its settings, rendered by the settings panel. Field kinds:
//   text (one line), textarea, number, select (`options`), project,
//   section / member (of the project chosen in `projectField`), conditions
//   (IF rules), cases (Switch values).
//   `expression: true` lets the field use data from earlier nodes through
//   {{ $('Node name').path }}. `visible(config)` hides a field that does not
//   apply. `required` fields must be filled before the workflow can be
//   activated.
//   date saves "today", a day ("2027-01-15") or data that is a date.
//   `offersData: 'project.id'` lets a project or section also be the one of
//   an earlier step whose data has that path (a project made just now).
// - `outputs(config)`: the node's outputs ([] for a node that ends the flow).
// - `data(config)`: the fields the node outputs, for the data picker of the
//   nodes after it: [{ path, label, example }].
// - `describe(config, ctx)`: the short line under the node's name.
//
// Nothing runs yet: there is no backend. The catalogue describes what each
// node will do once the workflow engine exists.

export const GROUPS = [
  { id: 'trigger', label: 'Triggers', hint: 'Start the workflow' },
  { id: 'krify', label: 'Krify PMS', hint: 'Work with tasks and projects' },
  { id: 'logic', label: 'Flow logic', hint: 'Branch, wait and loop' },
  {
    id: 'data',
    label: 'Data',
    hint: 'Work out dates',
  },
]

// The names are the ones of the PMS. "Normal" was called Medium here before,
// so saved workflows still hold that id.
export const PRIORITIES = [
  { id: 'urgent', name: 'Urgent' },
  { id: 'high', name: 'High' },
  { id: 'medium', name: 'Normal' },
  { id: 'low', name: 'Low' },
]

// Condition operators of IF. `unary` ones need no value to compare.
export const OPERATORS = [
  { id: 'equals', name: 'is equal to' },
  { id: 'not_equals', name: 'is not equal to' },
  { id: 'contains', name: 'contains' },
  { id: 'not_contains', name: 'does not contain' },
  { id: 'starts_with', name: 'starts with' },
  { id: 'gt', name: 'is greater than' },
  { id: 'lt', name: 'is less than' },
  { id: 'empty', name: 'is empty', unary: true },
  { id: 'not_empty', name: 'is not empty', unary: true },
]
export const operatorDef = (id) => OPERATORS.find((o) => o.id === id)

const TASK_EVENTS = [
  { id: 'created', name: 'Task created' },
  { id: 'updated', name: 'Task updated' },
  { id: 'moved', name: 'Task moved to a section' },
  { id: 'status_changed', name: 'Status changed' },
  { id: 'completed', name: 'Task completed' },
  { id: 'reopened', name: 'Task reopened' },
  { id: 'priority_changed', name: 'Priority changed' },
  { id: 'assigned', name: 'Task assigned' },
  { id: 'checklist_ticked', name: 'Checklist step ticked' },
  { id: 'dates_changed', name: 'Dates changed' },
  { id: 'dependency_changed', name: 'Dependency changed' },
  { id: 'field_changed', name: 'Custom field changed' },
  { id: 'start_today', name: 'Start date reached' },
  { id: 'due_soon', name: 'Due date approaching' },
  { id: 'due_today', name: 'Due date reached' },
  { id: 'overdue', name: 'Task overdue' },
]
// The item types of a Krify project.
const TASK_TYPES = [
  'Task',
  'Bug',
  'Story',
  'Milestone',
  'Risk',
  'Change Request',
].map((name) => ({ id: name, name }))
const TASK_LEVELS = [
  { id: '', name: 'Tasks and subtasks' },
  { id: 'main', name: 'Main tasks only' },
  { id: 'subtask', name: 'Subtasks only' },
]
const TASK_FIELDS = [
  { id: 'name', name: 'Name' },
  { id: 'description', name: 'Description' },
  { id: 'priority', name: 'Priority' },
  { id: 'dueDate', name: 'Due date' },
  { id: 'startDate', name: 'Start date' },
]
const TASK_FILTERS = [
  { id: 'open', name: 'Open tasks' },
  { id: 'completed', name: 'Completed tasks' },
  { id: 'overdue', name: 'Overdue tasks' },
  { id: 'start_today', name: 'Starting today' },
  { id: 'due_today', name: 'Due today' },
  { id: 'due_week', name: 'Due this week' },
  { id: 'unassigned', name: 'Tasks with no owner' },
  { id: 'owner_left', name: 'Tasks of people who left' },
  { id: 'no_progress', name: 'Tasks with no progress' },
  { id: 'blocked', name: 'Blocked tasks' },
  { id: 'overdue_milestones', name: 'Overdue milestones' },
  { id: 'all', name: 'All tasks' },
]
const LINKED_TASKS = [
  { id: 'ready', name: 'Tasks that can start now' },
  { id: 'waiting', name: 'All tasks that wait for it' },
  { id: 'conflict', name: 'Tasks with clashing dates' },
]
// Chosen instead of a member: whoever owns the project when the step runs.
export const PROJECT_OWNER = { id: 'project-owner', name: 'Project owner' }
const TIME_UNITS = [
  { id: 'minutes', name: 'Minutes' },
  { id: 'hours', name: 'Hours' },
  { id: 'days', name: 'Days' },
]
const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
].map((d) => ({ id: d.toLowerCase(), name: d }))

// The data a task carries, as triggers and task nodes output it.
const taskData = (prefix = 'task') => [
  { path: `${prefix}.id`, label: 'Task ID', example: 'TSK-1042' },
  { path: `${prefix}.name`, label: 'Task name', example: 'Fix login bug' },
  {
    path: `${prefix}.description`,
    label: 'Description',
    example: 'Users can’t sign in with Google',
  },
  { path: `${prefix}.type`, label: 'Type', example: 'Bug' },
  { path: `${prefix}.priority`, label: 'Priority', example: 'High' },
  { path: `${prefix}.section`, label: 'Section', example: 'Bugs' },
  { path: `${prefix}.status`, label: 'Status', example: 'In progress' },
  { path: `${prefix}.completed`, label: 'Completed', example: 'false' },
  { path: `${prefix}.dueDate`, label: 'Due date', example: '2027-01-15' },
  {
    path: `${prefix}.startDate`,
    label: 'Planned start',
    example: '2027-01-12',
  },
  {
    path: `${prefix}.assignee.name`,
    label: 'Assignee name',
    example: 'Priya Sharma',
  },
  {
    path: `${prefix}.assignee.email`,
    label: 'Assignee email',
    example: 'priya@example.com',
  },
  {
    path: `${prefix}.assignees`,
    label: 'All assignees (list)',
    example: '["Priya Sharma","Kiran Kumar"]',
  },
  {
    path: `${prefix}.url`,
    label: 'Task link',
    example: 'https://pms.example.com/tasks/TSK-1042',
  },
]
// More about the task of the "task.…" data: its tags, checklists and parent.
const taskDetails = [
  { path: 'task.blocked', label: 'Blocked by a task', example: 'false' },
  {
    path: 'task.blockedBy',
    label: 'Tasks it waits for (list)',
    example: '["Write the import"]',
  },
  {
    path: 'task.dateConflict',
    label: 'Dates clash with a task before it',
    example: 'false',
  },
  { path: 'task.tags', label: 'Tags (list)', example: '["No progress"]' },
  {
    path: 'task.checklist.stepCount',
    label: 'Checklist steps',
    example: '4',
  },
  {
    path: 'task.checklist.openSteps',
    label: 'Checklist steps still open',
    example: '0',
  },
  { path: 'task.parent.id', label: 'Parent task ID', example: 'TSK-1040' },
  {
    path: 'task.parent.name',
    label: 'Parent task name',
    example: 'Offline maps',
  },
  {
    path: 'task.parent.section',
    label: 'Parent task section',
    example: 'To do',
  },
  { path: 'task.parent.status', label: 'Parent task status', example: 'To do' },
  {
    path: 'task.parent.completed',
    label: 'Parent task completed',
    example: 'false',
  },
  {
    path: 'task.parent.openSubtasks',
    label: 'Parent’s subtasks still open',
    example: '0',
  },
]
// A custom field of a task and its value.
const fieldData = [
  { path: 'field.value', label: 'Field value', example: '250' },
  { path: 'field.name', label: 'Field name', example: 'Affected users' },
]
const projectData = [
  { path: 'project.id', label: 'Project ID', example: 'roadscope' },
  { path: 'project.name', label: 'Project name', example: 'Roadscope' },
]
// More about the project of the "project.…" data.
const projectDetails = [
  { path: 'project.workspace', label: 'Workspace', example: 'BU-1' },
  {
    path: 'project.owner.name',
    label: 'Project owner',
    example: 'Priya Sharma',
  },
  { path: 'project.status', label: 'Project status', example: 'Active' },
]
const userData = [
  { path: 'user.name', label: 'Changed by', example: 'Arjun Rao' },
  {
    path: 'user.email',
    label: 'Changed by (email)',
    example: 'arjun@example.com',
  },
]

const ONE = [{ id: 'main', label: '' }]
const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? ''
const projectName = (ctx, id) => {
  const step = /\$\('([^']*)'\)/.exec(id ?? '')?.[1]
  if (step) return `the project of “${step}”`
  return ctx?.projects?.find((p) => p.id === id)?.name ?? ''
}
const sectionName = (ctx, projectId, id) =>
  ctx?.projects
    ?.find((p) => p.id === projectId)
    ?.sections?.find((s) => s.id === id)?.name ?? ''
const statusName = (ctx, projectId, id) =>
  ctx?.projects
    ?.find((p) => p.id === projectId)
    ?.statuses?.find((s) => s.id === id)?.name ?? ''
const fieldName = (ctx, projectId, id) =>
  ctx?.projects
    ?.find((p) => p.id === projectId)
    ?.fields?.find((f) => f.id === id)?.name ?? ''
const memberName = (ctx, projectId, id) =>
  ctx?.projects
    ?.find((p) => p.id === projectId)
    ?.members?.find((m) => m.id === id)?.name ?? ''
const shorten = (text, max = 40) => {
  const flat = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}
// "{{ $('Task overdue').task.priority }}" reads as "Task overdue › priority".
export const readable = (text) =>
  String(text ?? '').replace(
    /\{\{\s*\$\('([^']*)'\)\.?([\w.[\]]*)\s*\}\}/g,
    (_m, node, path) =>
      `[${node}${path ? ` › ${path.split('.').at(-1)}` : ''}]`,
  )

// A project from the list, or the one an earlier step is about.
const anyProjectField = {
  key: 'projectId',
  label: 'Project',
  kind: 'project',
  offersData: 'project.id',
  required: true,
}

const taskIdField = {
  key: 'taskId',
  label: 'Task',
  kind: 'task',
  required: true,
  // filled in with the task of the step before, when there is one
  prefill: 'task.id',
}

const tagField = {
  key: 'tag',
  label: 'Tag',
  kind: 'text',
  expression: true,
  required: true,
  placeholder: 'No progress',
}

// The day that Set due date and Set planned start count from.
const COUNT_FROM = [
  { id: 'today', name: 'Today' },
  { id: 'startDate', name: 'The planned start' },
  { id: 'dueDate', name: 'The due date it has now' },
]
const dateFields = (days) => [
  {
    key: 'days',
    label: 'Days to add',
    kind: 'number',
    min: 0,
    max: 365,
    default: days,
  },
  {
    key: 'from',
    label: 'Count from',
    kind: 'select',
    options: COUNT_FROM,
    default: 'today',
  },
]
const dayText = ({ days, from }) => {
  const n = Number(days) || 0
  const start = { startDate: 'planned start', dueDate: 'due date' }[from]
  if (!n) return start ? `same as the ${start}` : 'today'
  const count = `${n} day${n === 1 ? '' : 's'}`
  return start ? `${count} after the ${start}` : `${count} from today`
}

const conditionSummary = (config) => {
  const first = config.conditions?.[0]
  if (!first?.left) return 'Set a condition'
  const op = operatorDef(first.op)
  const text = `${readable(first.left)} ${op?.name ?? ''}${op?.unary ? '' : ` ${readable(first.right)}`}`
  const more = (config.conditions?.length ?? 0) - 1
  return `${shorten(text, 46)}${more > 0 ? ` +${more}` : ''}`
}

export const NODE_TYPES = [
  // ── Triggers ──────────────────────────────────────────────────────────
  {
    type: 'trigger.manual',
    group: 'trigger',
    trigger: true,
    label: 'Manual trigger',
    description: 'Runs when you click “Run now”. Good for testing.',
    fields: [],
    outputs: () => ONE,
    data: () => [{ path: 'startedBy', label: 'Started by', example: 'You' }],
    describe: () => 'When you click “Run now”',
  },
  {
    type: 'trigger.task',
    group: 'trigger',
    trigger: true,
    label: 'Task event',
    description: 'Runs when a task is created, changed, moved or completed.',
    fields: [
      {
        key: 'event',
        label: 'Event',
        kind: 'select',
        options: TASK_EVENTS,
        default: 'created',
      },
      {
        key: 'projectId',
        label: 'Project',
        kind: 'project',
        anyLabel: 'Any project',
      },
      {
        key: 'taskType',
        label: 'Task type',
        kind: 'select',
        options: [{ id: '', name: 'Any type' }, ...TASK_TYPES],
        default: '',
      },
      {
        key: 'level',
        label: 'Which tasks',
        kind: 'select',
        options: TASK_LEVELS,
        default: '',
      },
      {
        key: 'sectionId',
        label: 'Section',
        kind: 'section',
        projectField: 'projectId',
        anyLabel: 'Any section',
        visible: (c) => c.event === 'moved',
      },
      {
        key: 'statusId',
        label: 'New status',
        kind: 'status',
        projectField: 'projectId',
        anyLabel: 'Any status',
        visible: (c) => c.event === 'status_changed',
      },
      {
        key: 'priority',
        label: 'New priority',
        kind: 'select',
        options: [{ id: '', name: 'Any priority' }, ...PRIORITIES],
        default: '',
        visible: (c) => c.event === 'priority_changed',
      },
      {
        key: 'fieldId',
        label: 'Which field',
        kind: 'field',
        projectField: 'projectId',
        anyLabel: 'Any field',
        visible: (c) => c.event === 'field_changed',
      },
      {
        key: 'days',
        label: 'Days before the due date',
        kind: 'number',
        min: 1,
        max: 30,
        default: 1,
        visible: (c) => c.event === 'due_soon',
      },
    ],
    outputs: () => ONE,
    data: (c) => [
      ...(c.event === 'field_changed'
        ? [
            ...fieldData,
            {
              path: 'field.oldValue',
              label: 'Field value before',
              example: '20',
            },
          ]
        : []),
      { path: 'event', label: 'Event', example: 'overdue' },
      ...taskData(),
      ...taskDetails,
      ...projectData,
      ...userData,
    ],
    describe: (c, ctx) => {
      const where = projectName(ctx, c.projectId) || 'any project'
      const what = c.level === 'subtask' ? 'Subtask' : 'Task'
      if (c.event === 'moved') {
        const to = sectionName(ctx, c.projectId, c.sectionId)
        return `${what} moved${to ? ` to ${to}` : ''} in ${where}`
      }
      if (c.event === 'status_changed') {
        const to = statusName(ctx, c.projectId, c.statusId)
        return `Status changed${to ? ` to ${to}` : ''} in ${where}`
      }
      if (c.event === 'priority_changed') {
        const to = nameOf(PRIORITIES, c.priority)
        return `Priority changed${to ? ` to ${to}` : ''} in ${where}`
      }
      if (c.event === 'field_changed')
        return `${fieldName(ctx, c.projectId, c.fieldId) || 'Any field'} changed in ${where}`
      if (c.event === 'due_soon')
        return `Due in ${c.days || 1} day${Number(c.days) === 1 || !c.days ? '' : 's'} · ${where}`
      const type = c.taskType ? ` · ${c.taskType}` : ''
      const event = nameOf(TASK_EVENTS, c.event) || 'Task event'
      return `${event.replace(/^Task(?= )/, what)}${type} · ${where}`
    },
  },
  {
    type: 'trigger.schedule',
    group: 'trigger',
    trigger: true,
    label: 'Schedule',
    description: 'Runs every few minutes, hours, days or weeks.',
    fields: [
      {
        key: 'every',
        label: 'Run every',
        kind: 'select',
        options: [
          { id: 'minutes', name: 'Few minutes' },
          { id: 'hours', name: 'Few hours' },
          { id: 'days', name: 'Day' },
          { id: 'weeks', name: 'Week' },
        ],
        default: 'days',
      },
      {
        key: 'interval',
        label: 'Interval',
        kind: 'number',
        min: 1,
        max: 59,
        default: 15,
        required: true,
        visible: (c) => c.every === 'minutes' || c.every === 'hours',
      },
      {
        key: 'weekday',
        label: 'On',
        kind: 'select',
        options: WEEKDAYS,
        default: 'monday',
        visible: (c) => c.every === 'weeks',
      },
      {
        key: 'time',
        label: 'At (24-hour time)',
        kind: 'text',
        placeholder: '09:00',
        default: '09:00',
        required: true,
        pattern: /^([01]?\d|2[0-3]):[0-5]\d$/,
        patternMessage: 'Use a time like 09:00 or 17:30.',
        visible: (c) => c.every === 'days' || c.every === 'weeks',
      },
    ],
    outputs: () => ONE,
    data: () => [
      {
        path: 'timestamp',
        label: 'Run time',
        example: '2027-01-15T09:00:00Z',
      },
      { path: 'date', label: 'Date', example: '2027-01-15' },
      { path: 'weekday', label: 'Weekday', example: 'Friday' },
    ],
    describe: (c) => {
      if (c.every === 'minutes') return `Every ${c.interval || '?'} minutes`
      if (c.every === 'hours') return `Every ${c.interval || '?'} hours`
      if (c.every === 'weeks')
        return `Every ${nameOf(WEEKDAYS, c.weekday)} at ${c.time || '?'}`
      return `Every day at ${c.time || '?'}`
    },
  },

  {
    type: 'trigger.project',
    group: 'trigger',
    trigger: true,
    label: 'Project created',
    description: 'Runs when a project is created.',
    fields: [],
    outputs: () => ONE,
    data: () => [...projectData, ...projectDetails, ...userData],
    describe: () => 'When a project is created',
  },

  // ── Krify PMS ─────────────────────────────────────────────────────────
  {
    type: 'krify.create_task',
    group: 'krify',
    label: 'Create task',
    description: 'Adds a new task to a project.',
    fields: [
      anyProjectField,
      {
        key: 'sectionId',
        label: 'Section',
        kind: 'section',
        projectField: 'projectId',
        offersData: 'section.id',
        anyLabel: 'First section',
      },
      {
        key: 'name',
        label: 'Task name',
        kind: 'text',
        expression: true,
        required: true,
      },
      {
        key: 'description',
        label: 'Description',
        kind: 'textarea',
        expression: true,
      },
      {
        key: 'assigneeId',
        label: 'Assignee',
        kind: 'member',
        projectField: 'projectId',
        offersOwner: true,
        anyLabel: 'No assignee',
      },
      {
        key: 'priority',
        label: 'Priority',
        kind: 'select',
        options: [{ id: '', name: 'No priority' }, ...PRIORITIES],
        default: '',
      },
      {
        key: 'dueDate',
        label: 'Due date',
        kind: 'text',
        expression: true,
        placeholder: '2027-01-15, or data from an earlier step',
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c, ctx) =>
      `${c.name ? `“${shorten(readable(c.name), 26)}”` : 'New task'} in ${projectName(ctx, c.projectId) || '…'}`,
  },
  {
    type: 'krify.update_task',
    group: 'krify',
    label: 'Update task',
    description: 'Changes a field of a task.',
    fields: [
      taskIdField,
      {
        key: 'field',
        label: 'Field to change',
        kind: 'select',
        options: TASK_FIELDS,
        default: 'name',
      },
      {
        key: 'value',
        label: 'New value',
        kind: 'text',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) =>
      `Set ${nameOf(TASK_FIELDS, c.field).toLowerCase() || 'field'}${c.value ? ` to “${shorten(readable(c.value), 24)}”` : ''}`,
  },
  {
    type: 'krify.set_due_date',
    group: 'krify',
    label: 'Set due date',
    description: 'Sets the due date some days from now.',
    fields: [taskIdField, ...dateFields(3)],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) => `Due: ${dayText(c)}`,
  },
  {
    type: 'krify.set_start_date',
    group: 'krify',
    label: 'Set planned start',
    description: 'Sets the day the work begins.',
    fields: [taskIdField, ...dateFields(0)],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) => `Start: ${dayText(c)}`,
  },
  {
    type: 'krify.move_task',
    group: 'krify',
    label: 'Move task',
    description: 'Moves a task to a section.',
    fields: [
      taskIdField,
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      {
        key: 'sectionId',
        label: 'Section',
        kind: 'section',
        projectField: 'projectId',
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c, ctx) =>
      `Move to ${sectionName(ctx, c.projectId, c.sectionId) || '…'}`,
  },
  {
    type: 'krify.assign_task',
    group: 'krify',
    label: 'Assign task',
    description: 'Gives a task to a project member.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      // only the tasks of the chosen project are offered
      { ...taskIdField, searchIn: 'projectId' },
      {
        key: 'memberId',
        label: 'Assignee',
        kind: 'member',
        projectField: 'projectId',
        offersOwner: true,
        required: true,
      },
      {
        key: 'reason',
        label: 'Reason',
        kind: 'text',
        expression: true,
        placeholder: 'Why the owner changes',
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c, ctx) =>
      c.memberId === PROJECT_OWNER.id
        ? 'Assign to the project owner'
        : `Assign to ${memberName(ctx, c.projectId, c.memberId) || '…'}`,
  },
  {
    type: 'krify.add_assignee',
    group: 'krify',
    label: 'Add assignee',
    description: 'Adds a person to a task. The others stay.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      { ...taskIdField, searchIn: 'projectId' },
      {
        key: 'memberId',
        label: 'Person',
        kind: 'member',
        projectField: 'projectId',
        offersOwner: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c, ctx) =>
      c.memberId === PROJECT_OWNER.id
        ? 'Add the project owner'
        : `Add ${memberName(ctx, c.projectId, c.memberId) || '…'}`,
  },
  {
    type: 'krify.transfer_ownership',
    group: 'krify',
    label: 'Transfer ownership',
    description: 'Gives a task to another owner, with a reason.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      { ...taskIdField, searchIn: 'projectId' },
      {
        key: 'memberId',
        label: 'New owner',
        kind: 'member',
        projectField: 'projectId',
        offersOwner: true,
        required: true,
      },
      {
        key: 'reason',
        label: 'Reason',
        kind: 'text',
        expression: true,
        required: true,
        placeholder: 'Why the owner changes',
      },
    ],
    outputs: () => ONE,
    data: () => [
      ...taskData(),
      {
        path: 'previousOwner',
        label: 'Owner before',
        example: 'Arjun Rao',
      },
      { path: 'reason', label: 'Reason', example: 'Ready for review' },
    ],
    describe: (c, ctx) =>
      c.memberId === PROJECT_OWNER.id
        ? 'Hand over to the project owner'
        : `Hand over to ${memberName(ctx, c.projectId, c.memberId) || '…'}`,
  },
  {
    type: 'krify.change_status',
    group: 'krify',
    label: 'Change status',
    description: 'Gives a task another status.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      { ...taskIdField, searchIn: 'projectId' },
      {
        key: 'statusId',
        label: 'Status',
        kind: 'status',
        projectField: 'projectId',
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c, ctx) =>
      `Set status to ${statusName(ctx, c.projectId, c.statusId) || '…'}`,
  },
  {
    type: 'krify.complete_parent',
    group: 'krify',
    label: 'Complete parent task',
    description: 'Completes the parent when all of its subtasks are done.',
    fields: [{ ...taskIdField, label: 'Subtask' }],
    outputs: () => ONE,
    data: () => [
      {
        path: 'parentCompleted',
        label: 'Parent completed now',
        example: 'true',
      },
      ...taskData('parent'),
    ],
    describe: () => 'When all subtasks are done',
  },
  {
    type: 'krify.complete_task',
    group: 'krify',
    label: 'Complete task',
    description: 'Marks a task complete or incomplete.',
    fields: [
      taskIdField,
      {
        key: 'status',
        label: 'Mark as',
        kind: 'select',
        options: [
          { id: 'complete', name: 'Complete' },
          { id: 'incomplete', name: 'Incomplete' },
        ],
        default: 'complete',
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) =>
      c.status === 'incomplete' ? 'Mark incomplete' : 'Mark complete',
  },
  {
    type: 'krify.create_subtask',
    group: 'krify',
    label: 'Create subtask',
    description: 'Adds a subtask under a task.',
    fields: [
      { ...taskIdField, label: 'Parent task' },
      {
        key: 'name',
        label: 'Subtask name',
        kind: 'text',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => taskData('subtask'),
    describe: (c) =>
      c.name ? `“${shorten(readable(c.name), 32)}”` : 'New subtask',
  },
  {
    type: 'krify.add_checklist',
    group: 'krify',
    label: 'Add checklist',
    description: 'Adds a checklist with its steps to a task.',
    fields: [
      taskIdField,
      {
        key: 'name',
        label: 'Checklist name',
        kind: 'text',
        expression: true,
        required: true,
      },
      {
        key: 'steps',
        label: 'Steps (one per line)',
        kind: 'textarea',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'checklist.id', label: 'Checklist ID', example: 'CHK-12' },
      { path: 'checklist.name', label: 'Checklist name', example: 'Bug steps' },
      { path: 'checklist.stepCount', label: 'Number of steps', example: '4' },
    ],
    describe: (c) =>
      c.name ? `“${shorten(readable(c.name), 32)}”` : 'New checklist',
  },
  {
    type: 'krify.add_tag',
    group: 'krify',
    label: 'Add tag',
    description: 'Puts a tag on a task.',
    fields: [taskIdField, tagField],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) =>
      c.tag ? `Add “${shorten(readable(c.tag), 28)}”` : 'Write a tag',
  },
  {
    type: 'krify.remove_tag',
    group: 'krify',
    label: 'Remove tag',
    description: 'Takes a tag off a task, if it is there.',
    fields: [taskIdField, tagField],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) =>
      c.tag ? `Remove “${shorten(readable(c.tag), 28)}”` : 'Write a tag',
  },
  {
    type: 'krify.get_task',
    group: 'krify',
    label: 'Get task',
    description: 'Reads a task and all of its fields.',
    fields: [taskIdField],
    outputs: () => ONE,
    data: () => [...taskData(), ...taskDetails],
    describe: (c) =>
      c.taskId ? shorten(readable(c.taskId), 40) : 'Choose a task',
  },
  {
    type: 'krify.find_tasks',
    group: 'krify',
    label: 'Find tasks',
    description: 'Lists the tasks of a project that match a filter.',
    fields: [
      anyProjectField,
      {
        key: 'filter',
        label: 'Which tasks',
        kind: 'select',
        options: TASK_FILTERS,
        default: 'open',
      },
      {
        key: 'days',
        label: 'For at least (days)',
        kind: 'number',
        min: 0,
        max: 365,
        default: 2,
        visible: (c) =>
          ['unassigned', 'no_progress', 'blocked'].includes(c.filter),
      },
      {
        key: 'limit',
        label: 'At most',
        kind: 'number',
        min: 1,
        max: 500,
        default: 50,
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'count', label: 'Number of tasks', example: '7' },
      { path: 'tasks', label: 'Tasks (list)', example: '[ … ]' },
      { path: 'tasks[0].id', label: 'First task ID', example: 'TSK-1042' },
      { path: 'tasks[0].name', label: 'First task name', example: 'Fix bug' },
    ],
    describe: (c, ctx) =>
      `${nameOf(TASK_FILTERS, c.filter)} in ${projectName(ctx, c.projectId) || '…'}`,
  },

  {
    type: 'krify.find_linked',
    group: 'krify',
    label: 'Find dependent tasks',
    description: 'Lists the tasks that depend on a task.',
    fields: [
      taskIdField,
      {
        key: 'which',
        label: 'Which tasks',
        kind: 'select',
        options: LINKED_TASKS,
        default: 'ready',
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'count', label: 'Number of tasks', example: '1' },
      { path: 'tasks', label: 'Tasks (list)', example: '[ … ]' },
      { path: 'tasks[0].id', label: 'First task ID', example: 'TSK-1042' },
      { path: 'tasks[0].name', label: 'First task name', example: 'Test it' },
    ],
    describe: (c) => nameOf(LINKED_TASKS, c.which),
  },
  {
    type: 'krify.preview_dates',
    group: 'krify',
    label: 'Preview new dates',
    description: 'Works out new dates for dependent tasks. Changes nothing.',
    fields: [taskIdField],
    outputs: () => ONE,
    data: () => [
      { path: 'count', label: 'Tasks to move', example: '2' },
      {
        path: 'summary',
        label: 'New dates as text',
        example: '“Test the import”: 2027-01-20 to 2027-01-21',
      },
      { path: 'changes', label: 'New dates (list)', example: '[ … ]' },
    ],
    describe: () => 'Tasks after this one',
  },
  {
    type: 'krify.apply_dates',
    group: 'krify',
    label: 'Change dates',
    description: 'Saves the new dates of a preview, all or none.',
    fields: [
      {
        key: 'changes',
        label: 'New dates',
        kind: 'text',
        expression: true,
        required: true,
        prefill: 'changes',
        placeholder: '“New dates (list)” of Preview new dates',
      },
      {
        key: 'reason',
        label: 'Reason',
        kind: 'text',
        expression: true,
        placeholder: 'Why the dates change',
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'count', label: 'Tasks moved', example: '2' },
      { path: 'tasks', label: 'Tasks (list)', example: '[ … ]' },
    ],
    describe: (c) =>
      c.changes ? 'Save the previewed dates' : 'Choose the dates',
  },

  {
    type: 'krify.set_field',
    group: 'krify',
    label: 'Set custom field',
    description: 'Fills in a custom field of a task.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      { ...taskIdField, searchIn: 'projectId' },
      {
        key: 'fieldId',
        label: 'Field',
        kind: 'field',
        projectField: 'projectId',
        required: true,
      },
      {
        key: 'value',
        label: 'Value',
        kind: 'fieldValue',
        projectField: 'projectId',
        fieldKey: 'fieldId',
        required: true,
      },
      {
        key: 'when',
        label: 'When',
        kind: 'select',
        options: [
          { id: 'always', name: 'Always' },
          { id: 'empty', name: 'Only when the field is empty' },
        ],
        default: 'always',
      },
    ],
    outputs: () => ONE,
    data: () => [...fieldData, ...taskData()],
    describe: (c, ctx) => {
      const name = fieldName(ctx, c.projectId, c.fieldId) || 'field'
      const value = c.value ? ` to “${shorten(readable(c.value), 24)}”` : ''
      return `Set ${name}${value}${c.when === 'empty' ? ' if empty' : ''}`
    },
  },
  {
    type: 'krify.get_field',
    group: 'krify',
    label: 'Get custom field',
    description: 'Reads a custom field of a task.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      { ...taskIdField, searchIn: 'projectId' },
      {
        key: 'fieldId',
        label: 'Field',
        kind: 'field',
        projectField: 'projectId',
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [...fieldData, ...taskData()],
    describe: (c, ctx) =>
      `Read ${fieldName(ctx, c.projectId, c.fieldId) || 'a field'}`,
  },

  {
    type: 'krify.create_section',
    group: 'krify',
    label: 'Create section',
    description: 'Adds a new section to a project.',
    fields: [
      { ...anyProjectField, prefill: 'project.id' },
      {
        key: 'name',
        label: 'Section name',
        kind: 'text',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'section.id', label: 'Section ID', example: 'sec-12' },
      { path: 'section.name', label: 'Section name', example: 'Onboarding' },
      ...projectData,
    ],
    describe: (c, ctx) =>
      `${c.name ? `“${shorten(readable(c.name), 26)}”` : 'New section'} in ${projectName(ctx, c.projectId) || '…'}`,
  },
  {
    type: 'krify.get_project',
    group: 'krify',
    label: 'Get project',
    description: 'Reads the progress, task counts and next milestones.',
    fields: [{ ...anyProjectField, prefill: 'project.id' }],
    outputs: () => ONE,
    data: () => [
      { path: 'project.progress', label: 'Progress (%)', example: '40' },
      { path: 'counts.open', label: 'Open tasks', example: '12' },
      { path: 'counts.completed', label: 'Completed tasks', example: '8' },
      { path: 'counts.overdue', label: 'Overdue tasks', example: '2' },
      { path: 'counts.blocked', label: 'Blocked tasks', example: '1' },
      {
        path: 'nextMilestones',
        label: 'Next milestones as text',
        example: '“Beta release” on 2027-01-20',
      },
      ...projectData,
      ...projectDetails,
    ],
    describe: (c, ctx) =>
      `Read ${projectName(ctx, c.projectId) || 'a project'}`,
  },
  {
    type: 'http.webhook',
    group: 'krify',
    label: 'Send webhook',
    description: 'Sends data to another system, such as a chat app.',
    fields: [
      {
        key: 'url',
        label: 'Address',
        kind: 'text',
        required: true,
        placeholder: 'https://…',
        pattern: /^https:\/\/[^\s/]+\S*$/i,
        patternMessage: 'The address must start with https://',
      },
      {
        key: 'send',
        label: 'What to send',
        kind: 'select',
        options: [
          { id: 'text', name: 'A message' },
          { id: 'data', name: 'All data of the step before' },
        ],
        default: 'text',
      },
      {
        key: 'text',
        label: 'Message',
        kind: 'textarea',
        expression: true,
        required: true,
        visible: (c) => c.send !== 'data',
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'status', label: 'Answer code', example: '200' },
      { path: 'answer', label: 'Answer', example: 'ok' },
    ],
    describe: (c) => {
      const host = /^https:\/\/([^\s/]+)/i.exec(c.url ?? '')?.[1]
      return host ? `Send to ${shorten(host, 34)}` : 'Write the address'
    },
  },

  // ── Flow logic ────────────────────────────────────────────────────────
  {
    type: 'logic.if',
    group: 'logic',
    label: 'IF',
    description: 'Splits the flow in two: true and false.',
    fields: [
      {
        key: 'conditions',
        label: 'Conditions',
        kind: 'conditions',
        required: true,
      },
      {
        key: 'combine',
        label: 'Match',
        kind: 'select',
        options: [
          { id: 'and', name: 'All conditions (AND)' },
          { id: 'or', name: 'Any condition (OR)' },
        ],
        default: 'and',
        visible: (c) => (c.conditions?.length ?? 0) > 1,
      },
    ],
    outputs: () => [
      { id: 'true', label: 'true' },
      { id: 'false', label: 'false' },
    ],
    passThrough: true,
    describe: conditionSummary,
  },
  {
    type: 'logic.switch',
    group: 'logic',
    label: 'Switch',
    description: 'Sends each item down the path whose value matches.',
    fields: [
      {
        key: 'value',
        label: 'Value to check',
        kind: 'text',
        expression: true,
        required: true,
      },
      { key: 'cases', label: 'Paths', kind: 'cases', required: true },
    ],
    outputs: (c) => [
      ...(c.cases ?? []).map((v, i) => ({
        id: `case${i}`,
        label: v || `Path ${i + 1}`,
      })),
      { id: 'fallback', label: 'Otherwise' },
    ],
    passThrough: true,
    describe: (c) =>
      c.value ? `By ${shorten(readable(c.value), 36)}` : 'Choose a value',
  },
  {
    type: 'logic.wait',
    group: 'logic',
    label: 'Wait',
    description: 'Pauses the workflow, then goes on.',
    fields: [
      {
        key: 'amount',
        label: 'Wait for',
        kind: 'number',
        min: 1,
        max: 999,
        default: 1,
        required: true,
      },
      {
        key: 'unit',
        label: 'Unit',
        kind: 'select',
        options: TIME_UNITS,
        default: 'hours',
      },
    ],
    outputs: () => ONE,
    passThrough: true,
    describe: (c) => {
      const unit = (nameOf(TIME_UNITS, c.unit) || 'Hours').toLowerCase()
      return `Wait ${c.amount || '?'} ${Number(c.amount) === 1 ? unit.slice(0, -1) : unit}`
    },
  },
  {
    type: 'logic.approval',
    group: 'logic',
    label: 'Ask for approval',
    description: 'Pauses until a person clicks Approve or Reject.',
    fields: [
      {
        key: 'question',
        label: 'Question',
        kind: 'textarea',
        expression: true,
        required: true,
      },
    ],
    outputs: () => [
      { id: 'approved', label: 'Approved' },
      { id: 'rejected', label: 'Rejected' },
    ],
    data: () => [
      { path: 'approved', label: 'Approved', example: 'true' },
      { path: 'decidedBy', label: 'Answered by', example: 'usr-priya' },
    ],
    describe: (c) =>
      c.question ? shorten(readable(c.question), 46) : 'Write a question',
  },
  {
    type: 'logic.loop',
    group: 'logic',
    label: 'Loop over items',
    description: 'Handles a list one item (or batch) at a time.',
    fields: [
      {
        key: 'batchSize',
        label: 'Batch size',
        kind: 'number',
        min: 1,
        max: 500,
        default: 1,
        required: true,
      },
    ],
    outputs: () => [
      { id: 'loop', label: 'Each item' },
      { id: 'done', label: 'Done' },
    ],
    passThrough: true,
    describe: (c) =>
      Number(c.batchSize) > 1
        ? `${c.batchSize} items at a time`
        : 'One item at a time',
  },

  // ── Data ───────────────────────────────────────────────
  {
    type: 'data.date',
    group: 'data',
    label: 'Date & time',
    description: 'Adds to, subtracts from or formats a date.',
    fields: [
      {
        key: 'operation',
        label: 'Operation',
        kind: 'select',
        options: [
          { id: 'add', name: 'Add time' },
          { id: 'subtract', name: 'Subtract time' },
          { id: 'format', name: 'Format a date' },
        ],
        default: 'add',
      },
      {
        key: 'date',
        label: 'Date',
        kind: 'date',
        required: true,
        default: 'today',
      },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'number',
        min: 0,
        default: 1,
        visible: (c) => c.operation !== 'format',
      },
      {
        key: 'unit',
        label: 'Unit',
        kind: 'select',
        options: [...TIME_UNITS, { id: 'weeks', name: 'Weeks' }],
        default: 'days',
        visible: (c) => c.operation !== 'format',
      },
      {
        key: 'format',
        label: 'Format',
        kind: 'select',
        options: [
          { id: 'YYYY-MM-DD', name: '2027-01-15' },
          { id: 'D MMM YYYY', name: '15 Jan 2027' },
          { id: 'dddd', name: 'Friday' },
        ],
        default: 'YYYY-MM-DD',
        visible: (c) => c.operation === 'format',
      },
    ],
    outputs: () => ONE,
    data: () => [{ path: 'result', label: 'Result', example: '2027-01-18' }],
    describe: (c) => {
      if (c.operation === 'format') return `Format as ${c.format || '…'}`
      const sign = c.operation === 'subtract' ? '−' : '+'
      return `${sign} ${c.amount ?? 1} ${c.unit || 'days'}`
    },
  },
]

const BY_TYPE = new Map(NODE_TYPES.map((t) => [t.type, t]))
/** The definition of a node type, or undefined for an unknown one. */
export const nodeType = (type) => BY_TYPE.get(type)

/** Node types of a group, in catalogue order. */
export const typesOf = (groupId) =>
  NODE_TYPES.filter((t) => t.group === groupId)

/** The settings a field shows for a node's current config. */
export const visibleFields = (def, config) =>
  (def?.fields ?? []).filter((f) => !f.visible || f.visible(config ?? {}))

/** A new node's settings: every field's default. */
export function defaultConfig(def) {
  const config = {}
  for (const field of def?.fields ?? []) {
    if (field.default !== undefined) config[field.key] = field.default
    else if (field.kind === 'conditions')
      config[field.key] = [{ left: '', op: 'equals', right: '' }]
    else if (field.kind === 'cases') config[field.key] = ['', '']
    else config[field.key] = ''
  }
  return config
}

/** The outputs of a node ([] for an unknown type). */
export const outputsOf = (node) =>
  nodeType(node.type)?.outputs(node.config ?? {}) ?? []

/** The short line under a node's name. */
export function describeNode(node, ctx) {
  const def = nodeType(node.type)
  if (!def) return 'Unknown node'
  return def.describe(node.config ?? {}, ctx)
}

/** The fields a node outputs, for the data picker. */
export const dataOf = (node) =>
  nodeType(node.type)?.data?.(node.config ?? {}) ?? []
