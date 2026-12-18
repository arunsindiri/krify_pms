import { ADMIN_PERMISSIONS } from '@/modules/admin'

// Development-only. The Admin preview's query-string options, read once for
// both the preview shell and the screens:
//   ?scenario=default|empty|error|forbidden|slow
//   ?permissions=full (default) | read | none
//   ?samples=off shows what production shows (the "backend API needed" state)
const P = ADMIN_PERMISSIONS
const PERMISSION_SETS = {
  full: Object.values(P),
  read: [P.USERS_READ, P.TEAMS_READ, P.SPACE_READ],
  none: [],
}

export function readPreviewScenario(params) {
  const scenario = params.get('scenario') ?? 'default'
  const set = params.get('permissions') ?? 'full'
  return {
    key: `${scenario}:${set}`,
    scenario,
    permissions: PERMISSION_SETS[set] ?? PERMISSION_SETS.full,
    samples: params.get('samples') !== 'off',
  }
}

// Sample projects for the sidebar tree, keyed by the fixture spaces. The
// backend has no project API, so production never shows projects.
const SAMPLE_PROJECTS = {
  'space-0001': [
    'Billing Revamp',
    'Mobile App',
    'A very long project name that has to be truncated in the sidebar',
  ],
  'space-0002': ['Brand Refresh'],
}
export const projectsOf = (spaceId) =>
  (SAMPLE_PROJECTS[spaceId] ?? []).map((name, index) => ({
    id: `${spaceId}-p${index}`,
    name,
  }))
