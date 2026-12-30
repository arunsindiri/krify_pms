// DEVELOPMENT-ONLY sample workflows for the workflows screens, used when no
// automation server is connected: registerSampleWorkflows.js hands these to
// the module's local store under `vite`. A production build contains none of
// it. They are five of the server's ready-made "new task" workflows (its
// starters/newTasks.js), with invented people and dates.

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const PROJECT = 'roadscope'
const TRIGGER = 'Task created'
const COLUMN = 340 // px between steps, left to right
const ROW = 130 // px between branches

const task = (path) => `{{ $('${TRIGGER}').task.${path} }}`

// Builds a workflow: step(…) adds a node after an output of another node.
function workflow(name, build, triggerConfig = {}) {
  const nodes = []
  const connections = []
  const add = (id, type, label, column, row, config) => {
    nodes.push({
      id,
      type,
      name: label,
      position: { x: column * COLUMN, y: row * ROW },
      config,
    })
    return id
  }
  const trigger = add('trigger', 'trigger.task', TRIGGER, 0, 0, {
    event: 'created',
    projectId: PROJECT,
    taskType: '',
    sectionId: '',
    days: 1,
    ...triggerConfig,
  })
  const step = ([from, output = 'main'], ...node) => {
    const id = add(...node)
    connections.push({ id: `${from}-${output}-${id}`, from, output, to: id })
    return id
  }
  build(step, trigger)
  return { name, active: false, nodes, connections }
}

const isEmpty = (path) => ({
  conditions: [{ left: task(path), op: 'empty', right: '' }],
  combine: 'and',
})

const giveOwner = () =>
  workflow('New task: give it an owner', (step, trigger) => {
    step([trigger], 'empty', 'logic.if', 'No owner?', 1, 0, {
      ...isEmpty('assignee.id'),
    })
    step(['empty', 'true'], 'type', 'logic.switch', 'Which type?', 2, 0, {
      value: task('type'),
      cases: ['Bug', 'Story'],
    })
    const assign = (output, id, label, row, memberId) =>
      step(['type', output], id, 'krify.assign_task', label, 3, row, {
        projectId: PROJECT,
        taskId: task('id'),
        memberId,
      })
    assign('case0', 'bug', 'Bugs to Priya', -1, 'usr-priya')
    assign('case1', 'story', 'Stories to Arjun', 0, 'usr-arjun')
    assign('fallback', 'other', 'The rest to Meera', 1, 'usr-meera')
  })

const setDueDate = () =>
  workflow('New task: set a due date', (step, trigger) => {
    step([trigger], 'empty', 'logic.if', 'No due date?', 1, 0, {
      ...isEmpty('dueDate'),
    })
    step(['empty', 'true'], 'priority', 'logic.switch', 'Priority?', 2, 0, {
      value: task('priority'),
      cases: ['Urgent', 'High', 'Normal'],
    })
    const due = (output, id, row, label, amount) => {
      step(['priority', output], `${id}-date`, 'data.date', label, 3, row, {
        operation: 'add',
        date: 'today',
        amount,
        unit: 'days',
      })
      const name = `Set date: ${id}`
      step([`${id}-date`], `${id}-set`, 'krify.update_task', name, 4, row, {
        taskId: task('id'),
        field: 'dueDate',
        value: `{{ $('${label}').result }}`,
      })
    }
    due('case0', 'urgent', -1.5, 'Urgent: 1 day', 1)
    due('case1', 'high', -0.5, 'High: 3 days', 3)
    due('case2', 'normal', 0.5, 'Normal: 7 days', 7)
    due('fallback', 'other', 1.5, 'The rest: 14 days', 14)
  })

const addSubtasks = () =>
  workflow(
    'New story: add standard subtasks',
    (step, trigger) => {
      let previous = trigger
      ;['Design', 'Build', 'Test'].forEach((label, i) => {
        previous = step(
          [previous],
          label.toLowerCase(),
          'krify.create_subtask',
          `Add “${label}”`,
          i + 1,
          0,
          { taskId: task('id'), name: `${label}: ${task('name')}` },
        )
      })
    },
    { taskType: 'Story' },
  )

const addChecklist = () =>
  workflow('New task: add a standard checklist', (step, trigger) => {
    step([trigger], 'type', 'logic.switch', 'Which type?', 1, 0, {
      value: task('type'),
      cases: ['Bug', 'Story'],
    })
    const checklist = (output, id, row, name, steps) =>
      step(['type', output], id, 'krify.add_checklist', name, 2, row, {
        taskId: task('id'),
        name,
        steps: steps.join('\n'),
      })
    checklist('case0', 'bug', -1, 'Bug checklist', [
      'Repeat the problem',
      'Find the cause',
      'Fix it',
      'Test the fix',
    ])
    checklist('case1', 'story', 0, 'Story checklist', [
      'Requirements are clear',
      'Design is approved',
      'Code is reviewed',
      'Testing is done',
    ])
    checklist('fallback', 'other', 1, 'Task checklist', [
      'Work is done',
      'Someone else checked it',
    ])
  })

const sortIntoGroup = () =>
  workflow('New task: put it in the right group', (step, trigger) => {
    step([trigger], 'type', 'logic.switch', 'Which type?', 1, 0, {
      value: task('type'),
      cases: ['Bug', 'Risk'],
    })
    const move = (output, id, row, label, sectionId) =>
      step(['type', output], id, 'krify.move_task', label, 2, row, {
        taskId: task('id'),
        projectId: PROJECT,
        sectionId,
      })
    move('case0', 'bug', -0.5, 'Move to Bugs', 'sec-bugs')
    move('case1', 'risk', 0.5, 'Move to Risks', 'sec-risks')
  })

/**
 * The starting workflows, dated relative to `now`.
 * @param {Date} [now]
 */
export function buildSampleWorkflows(now = new Date()) {
  const at = (ms) => new Date(now.getTime() - ms).toISOString()
  const saved = (id, active, createdBy, created, updated, content) => ({
    id,
    ...content,
    active,
    createdBy,
    createdAt: at(created),
    updatedAt: at(updated),
  })
  return [
    saved('wf-owner', true, 'Priya Sharma', 12 * DAY, 3 * HOUR, giveOwner()),
    saved('wf-due', true, 'Arjun Rao', 20 * DAY, 2 * DAY, setDueDate()),
    saved('wf-sub', false, 'Meera Nair', 6 * DAY, 26 * HOUR, addSubtasks()),
    saved('wf-check', false, 'Kiran Kumar', 30 * DAY, 9 * DAY, addChecklist()),
    saved('wf-group', false, 'Priya Sharma', 8 * DAY, 4 * DAY, sortIntoGroup()),
  ]
}
