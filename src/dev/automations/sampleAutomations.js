// DEVELOPMENT-ONLY sample data for the automations screens (projects with
// their sections and members, and starting rules). There is no backend for
// automations yet; registerSampleAutomations.js hands this set to the module's
// local store under `vite`, so the screens can be run and tested. A production
// build contains none of it (checked by devPreviewExclusion.test). Every
// person, project and rule here is invented. The project names match the
// sample workspace so the screens feel connected.

const SECTIONS = [
  { id: 'sec-todo', name: 'To do' },
  { id: 'sec-progress', name: 'In progress' },
  { id: 'sec-review', name: 'In review' },
  { id: 'sec-qa', name: 'QA' },
  { id: 'sec-done', name: 'Done' },
]

const PEOPLE = {
  priya: { id: 'usr-priya', name: 'Priya Sharma' },
  arjun: { id: 'usr-arjun', name: 'Arjun Rao' },
  meera: { id: 'usr-meera', name: 'Meera Nair' },
  kiran: { id: 'usr-kiran', name: 'Kiran Kumar' },
  sana: { id: 'usr-sana', name: 'Sana Ali' },
  vikram: { id: 'usr-vikram', name: 'Vikram Reddy' },
}

export const SAMPLE_PROJECTS = [
  {
    id: 'roadscope',
    name: 'Roadscope',
    space: 'BU-1',
    sections: SECTIONS,
    members: [PEOPLE.priya, PEOPLE.arjun, PEOPLE.meera, PEOPLE.kiran],
  },
  {
    id: 'tuneconnect',
    name: 'TuneConnect',
    space: 'BU-1',
    sections: SECTIONS.filter((s) => s.id !== 'sec-qa'),
    members: [PEOPLE.sana, PEOPLE.arjun, PEOPLE.vikram],
  },
  {
    id: 'subzillo',
    name: 'Subzillo',
    space: 'BU-1',
    sections: SECTIONS,
    members: [PEOPLE.meera, PEOPLE.kiran, PEOPLE.sana],
  },
  {
    id: 'creative-casting',
    name: 'Creative Casting',
    space: 'BU-1',
    sections: [
      { id: 'sec-backlog', name: 'Backlog' },
      { id: 'sec-design', name: 'Design' },
      { id: 'sec-build', name: 'Build' },
      { id: 'sec-done', name: 'Done' },
    ],
    members: [PEOPLE.vikram, PEOPLE.priya],
  },
  {
    id: 'chits',
    name: 'Chits Mobile App',
    space: 'BU-2',
    sections: SECTIONS,
    members: [PEOPLE.kiran, PEOPLE.sana, PEOPLE.priya, PEOPLE.vikram],
  },
]

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

/**
 * The starting rules, dated relative to `now` so "last ran 2 hours ago" stays
 * believable whenever the sample is (re)created.
 * @param {Date} [now]
 */
export function buildSampleRules(now = new Date()) {
  const at = (ms) => new Date(now.getTime() - ms).toISOString()
  const rule = (id, fields) => ({
    id,
    enabled: true,
    createdBy: 'Sample data',
    runCount: 0,
    lastRunAt: null,
    ...fields,
    updatedAt: fields.createdAt,
  })
  return [
    rule('rule-sample-1', {
      projectId: 'roadscope',
      name: 'Send finished work to review',
      trigger: { type: 'task_moved', config: { sectionId: 'sec-review' } },
      actions: [
        {
          id: 'act-s1a',
          type: 'assign_task',
          config: { memberId: 'usr-meera' },
        },
        { id: 'act-s1b', type: 'set_due_date', config: { daysFromNow: 2 } },
        {
          id: 'act-s1c',
          type: 'add_comment',
          config: {
            text: 'Ready for review. Please check the acceptance criteria.',
          },
        },
      ],
      createdAt: at(21 * DAY),
      runCount: 48,
      lastRunAt: at(2 * HOUR),
    }),
    rule('rule-sample-2', {
      projectId: 'roadscope',
      name: 'Triage new tasks',
      trigger: { type: 'task_created', config: {} },
      actions: [
        {
          id: 'act-s2a',
          type: 'move_to_section',
          config: { sectionId: 'sec-todo' },
        },
        { id: 'act-s2b', type: 'set_priority', config: { priority: 'medium' } },
      ],
      createdAt: at(18 * DAY),
      runCount: 112,
      lastRunAt: at(35 * 60 * 1000),
    }),
    rule('rule-sample-3', {
      projectId: 'tuneconnect',
      name: 'Escalate urgent work',
      trigger: { type: 'priority_changed', config: { priority: 'urgent' } },
      actions: [
        {
          id: 'act-s3a',
          type: 'add_collaborator',
          config: { memberId: 'usr-vikram' },
        },
        { id: 'act-s3b', type: 'set_due_date', config: { daysFromNow: 1 } },
      ],
      createdAt: at(12 * DAY),
      runCount: 9,
      lastRunAt: at(3 * DAY),
    }),
    rule('rule-sample-4', {
      projectId: 'subzillo',
      name: 'Close out completed tasks',
      trigger: { type: 'task_completed', config: {} },
      actions: [
        {
          id: 'act-s4a',
          type: 'move_to_section',
          config: { sectionId: 'sec-done' },
        },
      ],
      createdAt: at(9 * DAY),
      runCount: 76,
      lastRunAt: at(5 * HOUR),
    }),
    rule('rule-sample-5', {
      projectId: 'chits',
      name: 'Deadline reminder',
      enabled: false,
      trigger: { type: 'due_date_approaching', config: { days: 2 } },
      actions: [
        {
          id: 'act-s5a',
          type: 'add_comment',
          config: { text: 'Reminder: this task is due in 2 days.' },
        },
        { id: 'act-s5b', type: 'set_priority', config: { priority: 'high' } },
      ],
      createdAt: at(6 * DAY),
      runCount: 14,
      lastRunAt: at(6 * DAY - 4 * HOUR),
    }),
    rule('rule-sample-6', {
      projectId: 'chits',
      name: 'Hand QA tasks to the tester',
      trigger: { type: 'task_moved', config: { sectionId: 'sec-qa' } },
      actions: [
        {
          id: 'act-s6a',
          type: 'assign_task',
          config: { memberId: 'usr-sana' },
        },
      ],
      createdAt: at(2 * DAY),
    }),
  ]
}
