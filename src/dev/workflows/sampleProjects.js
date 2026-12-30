// DEVELOPMENT-ONLY sample projects (with their sections and members) for the
// Workflows screens. registerSampleWorkflows.js hands them to the module's
// local store under `vite`; a production build contains none of it (checked
// by devPreviewExclusion.test). Every person and project here is invented. The
// project names match the sample workspace so the screens feel connected.

const SECTIONS = [
  { id: 'sec-todo', name: 'To do' },
  { id: 'sec-progress', name: 'In progress' },
  { id: 'sec-review', name: 'In review' },
  { id: 'sec-qa', name: 'QA' },
  { id: 'sec-done', name: 'Done' },
]

// Roadscope also sorts its bugs and risks into groups of their own.
const SORTED_SECTIONS = [
  ...SECTIONS,
  { id: 'sec-bugs', name: 'Bugs' },
  { id: 'sec-risks', name: 'Risks' },
]

// How far a task is; separate from its section. Every project has its own.
const STATUSES = [
  { id: 'st-todo', name: 'To do', category: 'not_started' },
  { id: 'st-progress', name: 'In progress', category: 'in_progress' },
  { id: 'st-review', name: 'In review', category: 'in_progress' },
  { id: 'st-qa', name: 'QA', category: 'in_progress' },
  { id: 'st-done', name: 'Done', category: 'completed' },
]
const NO_QA = STATUSES.filter((s) => s.id !== 'st-qa')

// Custom fields of Roadscope. The PMS also has fields with people and with
// formulas; automations do not fill those in.
const FIELDS = [
  {
    id: 'fld-approval',
    name: 'Customer approval',
    type: 'dropdown',
    options: ['Waiting', 'Approved', 'Rejected'],
  },
  { id: 'fld-users', name: 'Affected users', type: 'number' },
  { id: 'fld-customer', name: 'Customer', type: 'text' },
  { id: 'fld-golive', name: 'Go-live day', type: 'date' },
]

const PEOPLE = {
  priya: { id: 'usr-priya', name: 'Priya Sharma' },
  arjun: { id: 'usr-arjun', name: 'Arjun Rao' },
  meera: { id: 'usr-meera', name: 'Meera Nair' },
  kiran: { id: 'usr-kiran', name: 'Kiran Kumar' },
  sana: { id: 'usr-sana', name: 'Sana Ali' },
  vikram: { id: 'usr-vikram', name: 'Vikram Reddy' },
  // has left: a member of no project, but still the owner of tasks
  nikhil: { id: 'usr-nikhil', name: 'Nikhil Das' },
}

export const SAMPLE_PROJECTS = [
  {
    id: 'roadscope',
    ownerId: 'usr-priya',
    name: 'Roadscope',
    space: 'BU-1',
    sections: SORTED_SECTIONS,
    fields: FIELDS,
    statuses: STATUSES,
    members: [PEOPLE.priya, PEOPLE.arjun, PEOPLE.meera, PEOPLE.kiran],
  },
  {
    id: 'tuneconnect',
    ownerId: 'usr-sana',
    name: 'TuneConnect',
    space: 'BU-1',
    sections: SECTIONS.filter((s) => s.id !== 'sec-qa'),
    statuses: NO_QA,
    members: [PEOPLE.sana, PEOPLE.arjun, PEOPLE.vikram],
  },
  {
    id: 'subzillo',
    ownerId: 'usr-meera',
    name: 'Subzillo',
    space: 'BU-1',
    sections: SECTIONS,
    statuses: STATUSES,
    members: [PEOPLE.meera, PEOPLE.kiran, PEOPLE.sana],
  },
  {
    id: 'creative-casting',
    ownerId: 'usr-vikram',
    name: 'Creative Casting',
    space: 'BU-1',
    statuses: NO_QA,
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
    ownerId: 'usr-kiran',
    name: 'Chits Mobile App',
    space: 'BU-2',
    sections: SECTIONS,
    statuses: STATUSES,
    members: [PEOPLE.kiran, PEOPLE.sana, PEOPLE.priya, PEOPLE.vikram],
  },
  // the newest one: test runs of "Project created"
  {
    id: 'fleet-tracker',
    ownerId: 'usr-sana',
    name: 'Fleet Tracker',
    space: 'BU-2',
    sections: SECTIONS.filter((s) => ['sec-todo', 'sec-done'].includes(s.id)),
    statuses: NO_QA,
    members: [PEOPLE.sana, PEOPLE.kiran],
  },
]

// The tasks to choose from, the same as the automation backend's sample.
const task = (id, projectId, section, name, priority, assignee, completed) => {
  const project = SAMPLE_PROJECTS.find((p) => p.id === projectId)
  return {
    id,
    name,
    priority,
    section,
    completed: Boolean(completed),
    assignee,
    project: { id: project.id, name: project.name },
  }
}
export const SAMPLE_TASKS = [
  task(
    'TSK-1030',
    'creative-casting',
    'Done',
    'Design the casting page',
    'Normal',
    PEOPLE.vikram,
    true,
  ),
  task(
    'TSK-1031',
    'creative-casting',
    'Done',
    'Launch the casting page',
    'Normal',
    PEOPLE.priya,
    true,
  ),
  task(
    'TSK-1032',
    'roadscope',
    'To do',
    'Daily summary',
    'Normal',
    PEOPLE.priya,
  ),
  task(
    'TSK-1033',
    'roadscope',
    'To do',
    'Weekly report',
    'Normal',
    PEOPLE.priya,
  ),
  task(
    'TSK-1028',
    'roadscope',
    'In progress',
    'Photo upload fails',
    'Normal',
    PEOPLE.priya,
  ),
  task(
    'TSK-1029',
    'roadscope',
    'In review',
    'New home screen',
    'Normal',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1022',
    'roadscope',
    'To do',
    'Run tests on every change',
    'Normal',
    PEOPLE.kiran,
  ),
  task(
    'TSK-1023',
    'roadscope',
    'In progress',
    'Write the import',
    'Normal',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1024',
    'roadscope',
    'To do',
    'Test the import',
    'Normal',
    PEOPLE.kiran,
  ),
  task(
    'TSK-1025',
    'roadscope',
    'To do',
    'Import is live',
    'Normal',
    PEOPLE.priya,
  ),
  task(
    'TSK-1027',
    'roadscope',
    'To do',
    'Design is approved',
    'Normal',
    PEOPLE.meera,
  ),
  task(
    'TSK-1021',
    'roadscope',
    'In progress',
    'Route planner is slow',
    'Urgent',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1019',
    'roadscope',
    'In progress',
    'Fix the crash on start',
    'High',
    PEOPLE.priya,
  ),
  task(
    'TSK-1020',
    'roadscope',
    'In progress',
    'Show the route length',
    'Normal',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1012',
    'roadscope',
    'To do',
    'Offline maps',
    'Normal',
    PEOPLE.meera,
  ),
  task(
    'TSK-1013',
    'roadscope',
    'In progress',
    'Design the download screen',
    'Normal',
    PEOPLE.meera,
  ),
  task(
    'TSK-1014',
    'roadscope',
    'To do',
    'Build the download',
    'Normal',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1015',
    'roadscope',
    'In progress',
    'Trip sharing',
    'Normal',
    PEOPLE.priya,
  ),
  task(
    'TSK-1016',
    'roadscope',
    'Done',
    'Design the share button',
    'Normal',
    PEOPLE.priya,
    true,
  ),
  task(
    'TSK-1017',
    'roadscope',
    'Done',
    'Build the share link',
    'Normal',
    PEOPLE.arjun,
    true,
  ),
  task(
    'TSK-1018',
    'roadscope',
    'In progress',
    'Add dark mode',
    'Normal',
    PEOPLE.kiran,
  ),
  task(
    'TSK-1008',
    'roadscope',
    'QA',
    'Check the offline map',
    'Normal',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1009',
    'roadscope',
    'To do',
    'Update the privacy page',
    'Normal',
    null,
  ),
  task(
    'TSK-1010',
    'roadscope',
    'In progress',
    'Clean up old photos',
    'Normal',
    PEOPLE.nikhil,
  ),
  task(
    'TSK-1011',
    'roadscope',
    'To do',
    'Fix the map pins',
    'Normal',
    PEOPLE.nikhil,
  ),
  task(
    'TSK-1007',
    'roadscope',
    'To do',
    'Map is blank on old phones',
    'High',
    null,
  ),
  task(
    'TSK-1006',
    'roadscope',
    'To do',
    'Save favourite places',
    'Normal',
    null,
  ),
  task(
    'TSK-1001',
    'roadscope',
    'In progress',
    'Fix login bug',
    'High',
    PEOPLE.priya,
  ),
  task(
    'TSK-1005',
    'tuneconnect',
    'In progress',
    'Playlist sharing',
    'Urgent',
    PEOPLE.sana,
  ),
  task(
    'TSK-1003',
    'roadscope',
    'In review',
    'Review map screen',
    'Low',
    PEOPLE.meera,
  ),
  task(
    'TSK-1002',
    'roadscope',
    'To do',
    'Write release notes',
    'Normal',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1004',
    'roadscope',
    'Done',
    'Set up CI',
    'Normal',
    PEOPLE.kiran,
    true,
  ),
]
