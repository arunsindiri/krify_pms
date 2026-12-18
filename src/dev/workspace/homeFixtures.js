// DEVELOPMENT-ONLY synthetic data for the Home dashboard preview (Figma 132:624).
// The backend has no dashboard, project, doc or bookmark API, so production
// never shows this; the preview feeds it to the same WorkspaceHome component
// the application will use with real data.
export const HOME_DATA = {
  recent: [
    { id: 'r1', title: 'UI Review – Roascope', kind: 'done', when: '2h ago' },
    {
      id: 'r2',
      title: 'Design Handoff – TuneConnect',
      kind: 'task',
      when: '4h ago',
    },
    {
      id: 'r3',
      title: 'Update Subscription Flow – Subzillo',
      kind: 'review',
      completed: true,
      when: 'Yesterday',
    },
    {
      id: 'r4',
      title: 'Sprint Planning – Chits App',
      kind: 'meeting',
      when: 'Yesterday',
    },
  ],
  docs: [
    { id: 'd1', title: 'BU-1 – Project Guidelines', date: 'Dec 20' },
    { id: 'd2', title: 'Design System – v2.1', date: 'Dec 18' },
    { id: 'd3', title: 'Subzillo – Requirements (v1.0)', date: 'Dec 16' },
  ],
  bookmarks: [
    { id: 'b1', title: 'BU-1 Figma Workspace', icon: 'design' },
    { id: 'b2', title: 'Jira – Issue Tracker', icon: 'tracker' },
    { id: 'b3', title: 'BU-1 – Shared Drive', icon: 'drive' },
    { id: 'b4', title: 'Product Notes', icon: 'notes' },
  ],
  projects: [
    {
      id: 'roadscope',
      name: 'Roadscope Implementation',
      category: 'Product',
      area: 'Fleet Management',
      owner: { name: 'Asha Singh' },
      status: 'on-time',
      progress: 72,
      dueDate: '2026-01-15',
      priority: 'medium',
    },
    {
      id: 'tuneconnect',
      name: 'TuneConnect Platform',
      category: 'Operations',
      area: 'Social Music',
      owner: { name: 'Rohit Kumar' },
      status: 'at-risk',
      progress: 46,
      dueDate: '2026-02-02',
      priority: 'high',
    },
    {
      id: 'subzillo',
      name: 'Subzillo Revamp',
      category: 'Product',
      area: 'Subscription Management',
      owner: { name: 'Neha Patel' },
      status: 'on-time',
      progress: 100,
      dueDate: '2025-12-20',
      priority: 'medium',
    },
    {
      id: 'chits',
      name: 'Chits Mobile App',
      category: 'Product',
      area: 'Finance',
      owner: { name: 'Vikram Shah' },
      status: 'delayed',
      progress: 18,
      dueDate: '2026-03-10',
      priority: 'high',
    },
  ],
  resources: [
    {
      id: 'res1',
      label: 'Development',
      icon: 'development',
      used: 8,
      total: 10,
    },
    { id: 'res2', label: 'Design', icon: 'design', used: 5, total: 7 },
    { id: 'res3', label: 'QA', icon: 'qa', used: 4, total: 6 },
    { id: 'res4', label: 'BA', icon: 'ba', used: 3, total: 5 },
  ],
  health: { total: 12, onTime: 9, atRisk: 3, delayed: 0 },
  workload: [
    { label: 'To Do', value: 18 },
    { label: 'In Progress', value: 12 },
    { label: 'Done', value: 9 },
  ],
}

export const EMPTY_HOME_DATA = {
  recent: [],
  docs: [],
  bookmarks: [],
  projects: [],
  resources: [],
  health: { total: 0, onTime: 0, atRisk: 0, delayed: 0 },
  workload: [],
}
