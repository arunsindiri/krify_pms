// DEVELOPMENT-ONLY task details for the Project List preview: a task with a
// description, subtasks, comments and activity, like the Figma Task Details
// design (node 155:6636). Synthetic; the backend has no task API.
export const CURRENT_USER_ID = 'rohit'

const at = (day, time) => `2026-01-${day}T${time}:00.000Z`

export const SEED_SUBTASKS = [
  ['t2a', 'Create wireframes for User module', 'neha'],
  ['t2b', 'Design high-fidelity UI screens', 'asha'],
  ['t2c', 'Review and get design approval', 'rohit'],
]

export const SEED_DETAILS = {
  t2: {
    description:
      'Design the UI/UX for the User module, including user management, roles, permissions and profile settings.',
    startDate: '2026-01-16',
    estimateMinutes: 960,
    collaborators: ['asha'],
    tags: ['#uiux', '#user-module'],
    checklists: [
      {
        id: 'cl-1',
        title: 'Implementation Checklist',
        items: [
          { id: 'ci-1', text: 'Create information architecture', done: true },
          { id: 'ci-2', text: 'Conformation from client', done: true },
          { id: 'ci-3', text: 'Wireframes design', done: false },
        ],
      },
    ],
    attachments: [
      {
        id: 'att-1',
        name: 'Requirement Document.pdf',
        size: 2516582,
        mimeType: 'application/pdf',
        addedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        local: true,
      },
    ],
    comments: [
      {
        id: 'c1',
        authorId: 'vikram',
        text: 'Wireframes look good. @Rohit Kumar can you check the roles screen?',
        mentions: ['rohit'],
        createdAt: at('16', '11:20'),
        replies: [
          {
            id: 'c1r1',
            authorId: 'rohit',
            text: 'On it, will review today.',
            mentions: [],
            createdAt: at('16', '11:45'),
          },
        ],
      },
    ],
    activity: [
      {
        id: 'a1',
        actorId: 'asha',
        text: 'created this task',
        createdAt: at('16', '10:24'),
      },
      {
        id: 'a2',
        actorId: 'neha',
        text: 'changed Priority to High',
        createdAt: at('17', '16:32'),
      },
    ],
  },
  t2a: { completed: true },
}
