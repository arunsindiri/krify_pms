// The node types a workflow is built from, in the spirit of n8n: triggers
// start a workflow, the other nodes act on Krify, decide where the data goes,
// send messages or transform data. Pure data and functions, no React.
//
// A node type:
// - `type`: stable id saved in workflows (never rename one)
// - `group`: where the node picker lists it (see GROUPS)
// - `label`, `description`: shown in the picker and as the node's default name
// - `trigger`: true for nodes that start a workflow (they have no input)
// - `fields`: its settings, rendered by the settings panel. Field kinds:
//   text (one line), textarea, code, number, select (`options`), project,
//   section / member (of the project chosen in `projectField`), conditions
//   (IF / Filter rules), pairs (name = value rows), cases (Switch values).
//   `expression: true` lets the field use data from earlier nodes through
//   {{ $('Node name').path }}. `visible(config)` hides a field that does not
//   apply. `required` fields must be filled before the workflow can be
//   activated.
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
  { id: 'logic', label: 'Flow logic', hint: 'Branch, wait, loop and merge' },
  {
    id: 'communication',
    label: 'Communication',
    hint: 'Email, Slack and notifications',
  },
  {
    id: 'data',
    label: 'Data & integrations',
    hint: 'Call APIs and change data',
  },
]

export const PRIORITIES = [
  { id: 'urgent', name: 'Urgent' },
  { id: 'high', name: 'High' },
  { id: 'medium', name: 'Medium' },
  { id: 'low', name: 'Low' },
]

// Condition operators of IF and Filter. `unary` ones need no value to compare.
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
  { id: 'completed', name: 'Task completed' },
  { id: 'assigned', name: 'Task assigned' },
  { id: 'comment', name: 'Comment added' },
  { id: 'due_soon', name: 'Due date approaching' },
  { id: 'overdue', name: 'Task overdue' },
]
const PROJECT_EVENTS = [
  { id: 'created', name: 'Project created' },
  { id: 'updated', name: 'Project updated' },
  { id: 'member_added', name: 'Member added' },
  { id: 'archived', name: 'Project archived' },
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
  { id: 'due_today', name: 'Due today' },
  { id: 'due_week', name: 'Due this week' },
  { id: 'all', name: 'All tasks' },
]
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => ({
  id: m,
  name: m,
}))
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
  { path: `${prefix}.priority`, label: 'Priority', example: 'High' },
  { path: `${prefix}.section`, label: 'Section', example: 'In progress' },
  { path: `${prefix}.completed`, label: 'Completed', example: 'false' },
  { path: `${prefix}.dueDate`, label: 'Due date', example: '2027-01-15' },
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
    path: `${prefix}.url`,
    label: 'Task link',
    example: 'https://pms.example.com/tasks/TSK-1042',
  },
]
const projectData = [
  { path: 'project.id', label: 'Project ID', example: 'roadscope' },
  { path: 'project.name', label: 'Project name', example: 'Roadscope' },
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
const projectName = (ctx, id) =>
  ctx?.projects?.find((p) => p.id === id)?.name ?? ''
const sectionName = (ctx, projectId, id) =>
  ctx?.projects
    ?.find((p) => p.id === projectId)
    ?.sections?.find((s) => s.id === id)?.name ?? ''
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

const taskIdField = {
  key: 'taskId',
  label: 'Task',
  kind: 'task',
  required: true,
  // filled in with the task of the step before, when there is one
  prefill: 'task.id',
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
        key: 'sectionId',
        label: 'Section',
        kind: 'section',
        projectField: 'projectId',
        anyLabel: 'Any section',
        visible: (c) => c.event === 'moved',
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
    data: () => [
      { path: 'event', label: 'Event', example: 'overdue' },
      ...taskData(),
      ...projectData,
      ...userData,
    ],
    describe: (c, ctx) => {
      const where = projectName(ctx, c.projectId) || 'any project'
      if (c.event === 'moved') {
        const to = sectionName(ctx, c.projectId, c.sectionId)
        return `Task moved${to ? ` to ${to}` : ''} in ${where}`
      }
      if (c.event === 'due_soon')
        return `Due in ${c.days || 1} day${Number(c.days) === 1 || !c.days ? '' : 's'} · ${where}`
      return `${nameOf(TASK_EVENTS, c.event) || 'Task event'} · ${where}`
    },
  },
  {
    type: 'trigger.project',
    group: 'trigger',
    trigger: true,
    label: 'Project event',
    description: 'Runs when a project is created, changed or archived.',
    fields: [
      {
        key: 'event',
        label: 'Event',
        kind: 'select',
        options: PROJECT_EVENTS,
        default: 'created',
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'event', label: 'Event', example: 'created' },
      ...projectData,
      { path: 'project.owner', label: 'Project owner', example: 'Meera Nair' },
      ...userData,
    ],
    describe: (c) => nameOf(PROJECT_EVENTS, c.event) || 'Project event',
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
    type: 'trigger.webhook',
    group: 'trigger',
    trigger: true,
    label: 'Webhook',
    description: 'Runs when another app sends a request to its URL.',
    fields: [
      {
        key: 'method',
        label: 'HTTP method',
        kind: 'select',
        options: HTTP_METHODS,
        default: 'POST',
      },
      {
        key: 'path',
        label: 'Path',
        kind: 'text',
        required: true,
        pattern: /^[\w-]+(\/[\w-]+)*$/,
        patternMessage: 'Use letters, numbers, - and _ (and / between parts).',
        placeholder: 'new-bug',
      },
      {
        key: 'auth',
        label: 'Authentication',
        kind: 'select',
        options: [
          { id: 'none', name: 'None' },
          { id: 'header', name: 'Header token' },
          { id: 'basic', name: 'Basic auth' },
        ],
        default: 'header',
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'body', label: 'Body', example: '{ … }' },
      { path: 'body.title', label: 'Body › title', example: 'Login fails' },
      { path: 'headers', label: 'Headers', example: '{ … }' },
      { path: 'query', label: 'Query', example: '{ … }' },
    ],
    describe: (c) => `${c.method || 'POST'} /webhook/${c.path || '…'}`,
  },

  // ── Krify PMS ─────────────────────────────────────────────────────────
  {
    type: 'krify.create_task',
    group: 'krify',
    label: 'Create task',
    description: 'Adds a new task to a project.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      {
        key: 'sectionId',
        label: 'Section',
        kind: 'section',
        projectField: 'projectId',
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
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c, ctx) =>
      `Assign to ${memberName(ctx, c.projectId, c.memberId) || '…'}`,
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
    type: 'krify.add_comment',
    group: 'krify',
    label: 'Add comment',
    description: 'Posts a comment on a task.',
    fields: [
      taskIdField,
      {
        key: 'text',
        label: 'Comment',
        kind: 'textarea',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'comment.id', label: 'Comment ID', example: 'CMT-88' },
      { path: 'comment.text', label: 'Comment', example: 'Looks good' },
    ],
    describe: (c) =>
      c.text ? `“${shorten(readable(c.text), 34)}”` : 'Write a comment',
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
    type: 'krify.get_task',
    group: 'krify',
    label: 'Get task',
    description: 'Reads a task and all of its fields.',
    fields: [taskIdField],
    outputs: () => ONE,
    data: () => taskData(),
    describe: (c) =>
      c.taskId ? shorten(readable(c.taskId), 40) : 'Choose a task',
  },
  {
    type: 'krify.find_tasks',
    group: 'krify',
    label: 'Find tasks',
    description: 'Lists the tasks of a project that match a filter.',
    fields: [
      { key: 'projectId', label: 'Project', kind: 'project', required: true },
      {
        key: 'filter',
        label: 'Which tasks',
        kind: 'select',
        options: TASK_FILTERS,
        default: 'open',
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
    type: 'logic.filter',
    group: 'logic',
    label: 'Filter',
    description: 'Keeps only the items that match. The rest stop here.',
    fields: [
      {
        key: 'conditions',
        label: 'Keep items where',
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
    outputs: () => [{ id: 'main', label: 'Kept' }],
    passThrough: true,
    describe: conditionSummary,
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
  {
    type: 'logic.merge',
    group: 'logic',
    label: 'Merge',
    description: 'Brings branches back together.',
    fields: [
      {
        key: 'mode',
        label: 'Mode',
        kind: 'select',
        options: [
          { id: 'append', name: 'Go on with each input as it arrives' },
          { id: 'wait', name: 'Wait for every input' },
        ],
        default: 'append',
      },
    ],
    outputs: () => ONE,
    passThrough: true,
    describe: (c) =>
      c.mode === 'wait' ? 'Waits for every input' : 'Combines the inputs',
  },
  {
    type: 'logic.stop',
    group: 'logic',
    label: 'Stop and error',
    description: 'Ends the run and marks it failed.',
    fields: [
      {
        key: 'message',
        label: 'Error message',
        kind: 'text',
        expression: true,
        required: true,
      },
    ],
    outputs: () => [],
    describe: (c) =>
      c.message ? shorten(readable(c.message), 40) : 'Write a message',
  },

  // ── Communication ─────────────────────────────────────────────────────
  {
    type: 'comm.email',
    group: 'communication',
    label: 'Send email',
    description: 'Sends an email.',
    fields: [
      {
        key: 'to',
        label: 'To',
        kind: 'text',
        expression: true,
        required: true,
        placeholder: 'name@example.com',
      },
      {
        key: 'subject',
        label: 'Subject',
        kind: 'text',
        expression: true,
        required: true,
      },
      {
        key: 'body',
        label: 'Message',
        kind: 'textarea',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'messageId', label: 'Message ID', example: 'msg_81f2' },
    ],
    describe: (c) => (c.to ? `To ${shorten(readable(c.to), 36)}` : 'Send to…'),
  },
  {
    type: 'comm.slack',
    group: 'communication',
    label: 'Slack message',
    description: 'Posts a message to a Slack channel.',
    fields: [
      {
        key: 'channel',
        label: 'Channel',
        kind: 'text',
        required: true,
        placeholder: '#project-alerts',
      },
      {
        key: 'text',
        label: 'Message',
        kind: 'textarea',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [{ path: 'ts', label: 'Message time', example: '1736931' }],
    describe: (c) => (c.channel ? `Post to ${c.channel}` : 'Choose a channel'),
  },
  {
    type: 'comm.notify',
    group: 'communication',
    label: 'In-app notification',
    description: 'Shows a notification in Krify PMS.',
    fields: [
      {
        key: 'to',
        label: 'Notify',
        kind: 'text',
        expression: true,
        required: true,
        placeholder: 'Email of the person',
      },
      {
        key: 'message',
        label: 'Message',
        kind: 'textarea',
        expression: true,
        required: true,
      },
    ],
    outputs: () => ONE,
    data: () => [],
    describe: (c) =>
      c.to ? `Notify ${shorten(readable(c.to), 34)}` : 'Notify…',
  },

  // ── Data & integrations ───────────────────────────────────────────────
  {
    type: 'data.http',
    group: 'data',
    label: 'HTTP request',
    description: 'Calls any web API.',
    fields: [
      {
        key: 'method',
        label: 'Method',
        kind: 'select',
        options: HTTP_METHODS,
        default: 'GET',
      },
      {
        key: 'url',
        label: 'URL',
        kind: 'text',
        expression: true,
        required: true,
        placeholder: 'https://api.example.com/items',
        pattern: /^(https?:\/\/|\{\{)/,
        patternMessage: 'Start the URL with https:// (or use data).',
      },
      { key: 'headers', label: 'Headers', kind: 'pairs' },
      {
        key: 'body',
        label: 'Body (JSON)',
        kind: 'code',
        expression: true,
        visible: (c) => (c.method ?? 'GET') !== 'GET',
      },
    ],
    outputs: () => ONE,
    data: () => [
      { path: 'statusCode', label: 'Status code', example: '200' },
      { path: 'body', label: 'Response body', example: '{ … }' },
      { path: 'headers', label: 'Response headers', example: '{ … }' },
    ],
    describe: (c) =>
      `${c.method || 'GET'} ${c.url ? shorten(readable(c.url).replace(/^https?:\/\//, ''), 30) : '…'}`,
  },
  {
    type: 'data.set',
    group: 'data',
    label: 'Edit fields',
    description: 'Adds or changes fields of the data.',
    fields: [{ key: 'fields', label: 'Fields', kind: 'pairs', required: true }],
    outputs: () => ONE,
    data: (c) =>
      (c.fields ?? [])
        .filter((f) => f.key)
        .map((f) => ({
          path: f.key,
          label: f.key,
          example: readable(f.value) || '…',
        })),
    describe: (c) => {
      const keys = (c.fields ?? []).map((f) => f.key).filter(Boolean)
      return keys.length ? `Set ${shorten(keys.join(', '), 36)}` : 'Add fields'
    },
  },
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
        kind: 'text',
        expression: true,
        required: true,
        placeholder: 'today, or data from an earlier step',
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
  {
    type: 'data.code',
    group: 'data',
    label: 'Code',
    description: 'Runs your own JavaScript on the data.',
    fields: [
      {
        key: 'code',
        label: 'JavaScript',
        kind: 'code',
        required: true,
        default:
          '// `items` is the list from the step before.\n// Return the items for the next step.\nreturn items.map((item) => ({ ...item }))',
      },
    ],
    outputs: () => ONE,
    data: () => [{ path: 'json', label: 'Returned data', example: '{ … }' }],
    describe: () => 'JavaScript',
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
    else if (field.kind === 'pairs')
      config[field.key] = field.required ? [{ key: '', value: '' }] : []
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
