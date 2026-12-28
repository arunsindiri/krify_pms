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
    'Medium',
    PEOPLE.arjun,
  ),
  task(
    'TSK-1004',
    'roadscope',
    'Done',
    'Set up CI',
    'Medium',
    PEOPLE.kiran,
    true,
  ),
]
