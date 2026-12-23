// DEVELOPMENT-ONLY sample workflows for the workflows screens. There is no
// backend for workflows yet; registerSampleWorkflows.js hands these to the
// module's local store under `vite`, so the editor can be shown and tested.
// A production build contains none of it. Every person, project and message
// here is invented; the projects are the automations sample projects.

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const node = (id, type, name, x, y, config) => ({
  id,
  type,
  name,
  position: { x, y },
  config,
})
const link = (from, to, output = 'main') => ({
  id: `${from}-${output}-${to}`,
  from,
  output,
  to,
})

/**
 * The starting workflows, dated relative to `now`.
 * @param {Date} [now]
 */
export function buildSampleWorkflows(now = new Date()) {
  const at = (ms) => new Date(now.getTime() - ms).toISOString()
  return [
    {
      id: 'wf-overdue-alert',
      name: 'Overdue high-priority alert',
      active: true,
      createdBy: 'Priya Sharma',
      createdAt: at(12 * DAY),
      updatedAt: at(3 * HOUR),
      nodes: [
        node('ov-trigger', 'trigger.task', 'Task overdue', 0, 0, {
          event: 'overdue',
          projectId: 'roadscope',
          sectionId: '',
          days: 1,
        }),
        node('ov-if', 'logic.if', 'High priority?', 340, -4, {
          conditions: [
            {
              left: "{{ $('Task overdue').task.priority }}",
              op: 'equals',
              right: 'High',
            },
          ],
          combine: 'and',
        }),
        node('ov-slack', 'comm.slack', 'Alert the team', 680, -100, {
          channel: '#roadscope-alerts',
          text: "🚨 {{ $('Task overdue').task.name }} is overdue. Assigned to {{ $('Task overdue').task.assignee.name }}.",
        }),
        node('ov-comment', 'krify.add_comment', 'Comment on task', 1020, -100, {
          taskId: "{{ $('Task overdue').task.id }}",
          text: 'This high-priority task is overdue. Please update it today.',
        }),
        node('ov-email', 'comm.email', 'Remind assignee', 680, 100, {
          to: "{{ $('Task overdue').task.assignee.email }}",
          subject: "Reminder: {{ $('Task overdue').task.name }} is overdue",
          body: "Hi {{ $('Task overdue').task.assignee.name }},\n\nThis task is past its due date: {{ $('Task overdue').task.url }}",
        }),
      ],
      connections: [
        link('ov-trigger', 'ov-if'),
        link('ov-if', 'ov-slack', 'true'),
        link('ov-slack', 'ov-comment'),
        link('ov-if', 'ov-email', 'false'),
      ],
    },
    {
      id: 'wf-daily-digest',
      name: 'Daily due-today digest',
      active: true,
      createdBy: 'Arjun Rao',
      createdAt: at(20 * DAY),
      updatedAt: at(2 * DAY),
      nodes: [
        node('dg-schedule', 'trigger.schedule', 'Every morning', 0, 0, {
          every: 'days',
          interval: 15,
          weekday: 'monday',
          time: '09:00',
        }),
        node('dg-find', 'krify.find_tasks', 'Tasks due today', 340, 0, {
          projectId: 'tuneconnect',
          filter: 'due_today',
          limit: 50,
        }),
        node('dg-if', 'logic.if', 'Any tasks?', 680, -4, {
          conditions: [
            { left: "{{ $('Tasks due today').count }}", op: 'gt', right: '0' },
          ],
          combine: 'and',
        }),
        node('dg-email', 'comm.email', 'Email the team', 1020, -60, {
          to: 'team-tuneconnect@example.com',
          subject: "{{ $('Tasks due today').count }} tasks due today",
          body: 'Good morning! Some TuneConnect tasks are due today. Open Krify PMS to see them.',
        }),
      ],
      connections: [
        link('dg-schedule', 'dg-find'),
        link('dg-find', 'dg-if'),
        link('dg-if', 'dg-email', 'true'),
      ],
    },
    {
      id: 'wf-support-bug',
      name: 'Bug report from support form',
      active: false,
      createdBy: 'Meera Nair',
      createdAt: at(6 * DAY),
      updatedAt: at(26 * HOUR),
      nodes: [
        node('sb-hook', 'trigger.webhook', 'Support form', 0, 0, {
          method: 'POST',
          path: 'support-bug',
          auth: 'header',
        }),
        node('sb-switch', 'logic.switch', 'By severity', 340, -18, {
          value: "{{ $('Support form').body.severity }}",
          cases: ['critical', 'high'],
        }),
        node('sb-urgent', 'krify.create_task', 'Create urgent bug', 680, -160, {
          projectId: 'subzillo',
          sectionId: 'sec-todo',
          name: "🐞 {{ $('Support form').body.title }}",
          description: "{{ $('Support form').body.details }}",
          assigneeId: 'usr-meera',
          priority: 'urgent',
          dueDate: '',
        }),
        node('sb-page', 'comm.slack', 'Page on-call', 1020, -160, {
          channel: '#subzillo-oncall',
          text: "Critical bug: {{ $('Create urgent bug').task.name }} {{ $('Create urgent bug').task.url }}",
        }),
        node('sb-bug', 'krify.create_task', 'Create bug', 680, 0, {
          projectId: 'subzillo',
          sectionId: 'sec-todo',
          name: "{{ $('Support form').body.title }}",
          description: "{{ $('Support form').body.details }}",
          assigneeId: '',
          priority: 'high',
          dueDate: '',
        }),
        node('sb-thanks', 'comm.email', 'Thank the reporter', 680, 160, {
          to: "{{ $('Support form').body.email }}",
          subject: 'We got your report',
          body: "Thanks! Our team will look at “{{ $('Support form').body.title }}” soon.",
        }),
      ],
      connections: [
        link('sb-hook', 'sb-switch'),
        link('sb-switch', 'sb-urgent', 'case0'),
        link('sb-urgent', 'sb-page'),
        link('sb-switch', 'sb-bug', 'case1'),
        link('sb-switch', 'sb-thanks', 'fallback'),
      ],
    },
    {
      id: 'wf-project-kickoff',
      name: 'New project kick-off',
      active: false,
      createdBy: 'Kiran Kumar',
      createdAt: at(30 * DAY),
      updatedAt: at(9 * DAY),
      nodes: [
        node('pk-trigger', 'trigger.project', 'Project created', 0, 0, {
          event: 'created',
        }),
        node('pk-task', 'krify.create_task', 'Kick-off task', 340, 0, {
          projectId: 'chits',
          sectionId: 'sec-todo',
          name: "Kick-off: {{ $('Project created').project.name }}",
          description: '',
          assigneeId: '',
          priority: 'medium',
          dueDate: '',
        }),
        node('pk-wait', 'logic.wait', 'Wait a day', 680, 0, {
          amount: 1,
          unit: 'days',
        }),
        node('pk-notify', 'comm.notify', 'Nudge the owner', 1020, 0, {
          to: "{{ $('Project created').project.owner }}",
          message:
            "Have you planned the first sprint of {{ $('Project created').project.name }}?",
        }),
      ],
      connections: [
        link('pk-trigger', 'pk-task'),
        link('pk-task', 'pk-wait'),
        link('pk-wait', 'pk-notify'),
      ],
    },
  ]
}
