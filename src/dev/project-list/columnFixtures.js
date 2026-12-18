// Development-only fixtures for the dynamic-column preview: projects whose
// records a Connect boards column can link to (a backend would provide them),
// and one example of every column type for visual review (?columns=demo).
// Illustrative data, not a backend contract.

export const LINKS = [
  {
    projectId: 'prj-atlas',
    projectName: 'Atlas',
    records: [
      { id: 'a1', title: 'API gateway' },
      { id: 'a2', title: 'Billing service' },
      { id: 'a3', title: 'Audit log' },
    ],
  },
  {
    projectId: 'prj-orbit',
    projectName: 'Orbit',
    records: [
      { id: 'o1', title: 'Mobile shell' },
      { id: 'o2', title: 'Push notifications' },
    ],
  },
]

const opt = (value, label, color) => ({ value, label, color })

/** One column of every type, with fixed ids so the demo values below line up. */
export const DEMO_FIELDS = [
  {
    id: 'fld_status',
    label: 'Status',
    type: 'status',
    config: {
      options: [
        opt('todo', 'Not started', 'gray'),
        opt('doing', 'In progress', 'blue'),
        opt('stuck', 'Stuck', 'red'),
        opt('done', 'Done', 'green'),
      ],
    },
  },
  {
    id: 'fld_area',
    label: 'Area',
    type: 'dropdown',
    config: {
      multiple: true,
      options: [
        opt('ui', 'UI', 'purple'),
        opt('api', 'API', 'blue'),
        opt('qa', 'QA', 'orange'),
      ],
    },
  },
  { id: 'fld_notes', label: 'Notes', type: 'text', config: {} },
  { id: 'fld_team', label: 'Team', type: 'people', config: { multiple: true } },
  {
    id: 'fld_budget',
    label: 'Budget',
    type: 'number',
    config: { decimals: 2, unit: 'USD' },
  },
  {
    id: 'fld_hours',
    label: 'Hours',
    type: 'number',
    config: { decimals: 1, unit: 'h' },
  },
  {
    id: 'fld_cost',
    label: 'Cost per hour',
    type: 'formula',
    config: { expression: '{fld_budget} / {fld_hours}', decimals: 2 },
  },
  { id: 'fld_timeline', label: 'Timeline', type: 'timeline', config: {} },
  { id: 'fld_done', label: 'Reviewed', type: 'checkbox', config: {} },
  { id: 'fld_files', label: 'Files', type: 'files', config: {} },
  { id: 'fld_spec', label: 'Spec', type: 'document', config: {} },
  {
    id: 'fld_link',
    label: 'Related (Atlas)',
    type: 'connect',
    config: { projectId: 'prj-atlas' },
  },
  {
    id: 'fld_extract',
    label: 'Extracted total',
    type: 'extract',
    config: { sourceFieldId: 'fld_spec', instruction: 'The contract total' },
  },
]

/** Demo values for the first tasks (by item id). */
export const DEMO_VALUES = {
  t1: {
    fld_status: 'doing',
    fld_area: ['ui', 'qa'],
    fld_notes: 'Waiting on brand colors',
    fld_team: ['neha', 'asha'],
    fld_budget: 1200,
    fld_hours: 40,
    fld_timeline: { start: '2026-01-05', end: '2026-01-17' },
    fld_done: false,
    fld_files: [
      { id: 'f1', name: 'logo-concepts.pdf', size: 482113, local: true },
    ],
    fld_spec: { url: 'https://example.test/specs/logo', title: 'Logo spec' },
    fld_link: ['a1'],
  },
  t2: {
    fld_status: 'done',
    fld_area: ['ui'],
    fld_team: ['rohit'],
    fld_budget: 800,
    fld_hours: 16,
    fld_timeline: { start: '2026-01-08', end: '2026-01-18' },
    fld_done: true,
  },
  t5: {
    fld_status: 'stuck',
    fld_area: ['api'],
    fld_team: ['manish', 'priya', 'rohit', 'neha'],
    fld_budget: 3000,
    fld_hours: 60,
    fld_link: ['a2', 'a3'],
  },
}
