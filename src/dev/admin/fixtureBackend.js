import { fail, ifMatchVersion, ok, page } from '@/dev/admin/fixtureHttp'
import {
  SPACE_ROLES,
  createWorkspaceHandler,
} from '@/dev/admin/workspaceFixtures'

// Development-only stand-in for the backend, so the Admin screens can be
// reviewed while no API is reachable. It is an Axios adapter that answers the
// endpoints in the backend's openapi.json with the same envelopes, filters,
// cursor paging, If-Match versioning and error codes, so the real API layer and
// hooks run unchanged. It invents no endpoints: anything else answers 404.
// Fixtures are synthetic. Lives under src/dev and never ships.

const ids = (prefix, n) => `${prefix}-${String(n).padStart(4, '0')}`
const NOW = '2026-01-15T09:00:00.000Z'

export const ORG_ROLE = {
  ADMIN: { id: 'role-org-admin', name: 'Org Admin' },
  MEMBER: { id: 'role-org-member', name: 'Member' },
  VIEWER: { id: 'role-org-viewer', name: 'Viewer' },
  GUEST: { id: 'role-org-guest', name: 'Guest' },
}

const PERMISSION_CATALOGUE = [
  ['org.users.read', 'See the user directory'],
  ['org.users.invite', 'Invite users'],
  ['org.users.manage', 'Edit any user, deactivate and reactivate users'],
  ['org.members.manage', 'Change organisation roles'],
  ['org.teams.read', 'See teams and their members'],
  [
    'org.teams.manage',
    'Create, edit and delete teams and manage their members',
  ],
  ['org.spaces.create', 'Create spaces'],
  ['org.audit.read', 'Read the audit log'],
  ['space.read', 'See the space'],
  ['space.update', 'Edit the space'],
  ['space.members.manage', 'Manage space members and their roles'],
  ['space.projects.create', 'Create projects in the space'],
  ['space.delete', 'Delete the space (Org Admin only)'],
].map(([code, description], i) => ({
  id: ids('perm', i + 1),
  code,
  description,
}))

const ORG_PERMISSIONS = {
  [ORG_ROLE.ADMIN.id]: PERMISSION_CATALOGUE.map((p) => p.code),
  [ORG_ROLE.MEMBER.id]: ['org.users.read', 'org.teams.read'],
  [ORG_ROLE.VIEWER.id]: ['org.users.read', 'org.teams.read'],
  [ORG_ROLE.GUEST.id]: [],
}

const ROLES = [
  ...Object.values(ORG_ROLE).map((role) => ({
    ...role,
    scopeType: 'organisation',
    permissions: ORG_PERMISSIONS[role.id],
  })),
  ...SPACE_ROLES,
  {
    id: 'role-project-member',
    name: 'Member',
    scopeType: 'project',
    permissions: ['project.read'],
  },
]

const FIRST = [
  'Asha',
  'Ben',
  'Chitra',
  'Dev',
  'Elena',
  'Farid',
  'Gita',
  'Hugo',
  'Isha',
  'Jon',
  'Kavya',
  'Liam',
]
const LAST = ['Rao', 'Nair', 'Khan', 'Mehta', 'Singh', 'Iyer', 'Reddy']
const TITLES = [
  'Engineering Manager',
  'Designer',
  'QA Engineer',
  'Product Manager',
  null,
  'Developer',
]

function seed(userCount) {
  const users = []
  const memberships = []
  for (let i = 1; i <= userCount; i += 1) {
    const first = FIRST[i % FIRST.length]
    const last = LAST[i % LAST.length]
    const status =
      i % 11 === 0 ? 'deactivated' : i % 7 === 0 ? 'invited' : 'active'
    users.push({
      id: ids('user', i),
      email: `${first}.${last}${i}@example.test`.toLowerCase(),
      displayName: `${first} ${last}`,
      status,
      managerId: null,
      jobTitle: TITLES[i % TITLES.length],
      skills: [],
      timezone: 'Asia/Kolkata',
      version: 1,
      createdAt: NOW,
      updatedAt: NOW,
    })
    memberships.push({
      id: ids('om', i),
      userId: ids('user', i),
      roleId:
        i === 1 || i === 2
          ? ORG_ROLE.ADMIN.id
          : i % 9 === 0
            ? ORG_ROLE.VIEWER.id
            : ORG_ROLE.MEMBER.id,
      version: 1,
      createdAt: NOW,
      updatedAt: NOW,
    })
  }
  return { users, memberships }
}

const TEAMS = ['Platform', 'Design', 'Quality', 'Delivery'].map((name, i) => ({
  id: ids('team', i + 1),
  name,
  leadId: null,
  version: 1,
  createdAt: NOW,
  updatedAt: NOW,
}))

const PREVIEW_ME = {
  user: {
    id: 'preview-admin',
    email: 'preview.admin@example.test',
    displayName: 'Preview Admin',
    status: 'active',
    version: 1,
  },
  organisation: {
    id: 'preview-org',
    name: 'Preview Organisation',
    code: 'PREVIEW',
    timezone: 'UTC',
    locale: 'en',
    currency: 'USD',
  },
  organisationRole: { id: ORG_ROLE.ADMIN.id, name: ORG_ROLE.ADMIN.name },
}

/**
 * @param {{ scenario?: 'default'|'empty'|'error'|'forbidden'|'slow', userCount?: number, workspaceCount?: number, membersPerSpace?: number, permissions?: string[] }} [options]
 *   Scenarios: empty (no members), error (every request fails with 500),
 *   forbidden (member and team reads answer 403), slow (1.5 s latency).
 *   `permissions` is what `GET /me` reports for the previewed user (default:
 *   the whole catalogue); it is how the screens learn what they may do.
 */
export function createFixtureBackend({
  scenario = 'default',
  userCount = 62,
  workspaceCount = 7,
  membersPerSpace = 4,
  permissions = PERMISSION_CATALOGUE.map((p) => p.code),
} = {}) {
  const { users, memberships } =
    scenario === 'empty' ? { users: [], memberships: [] } : seed(userCount)
  const delay = scenario === 'slow' ? 1500 : 60
  const workspaces = createWorkspaceHandler({
    scenario,
    workspaceCount,
    membersPerSpace,
  })

  const adminCount = () =>
    memberships.filter(
      (m) =>
        m.roleId === ORG_ROLE.ADMIN.id &&
        users.find((u) => u.id === m.userId)?.status === 'active',
    ).length

  const projectPermissions = [
    'project.read',
    'project.update',
    'project.delete',
    'project.members.manage',
  ]
  const projects =
    scenario === 'empty'
      ? []
      : [
          {
            id: 'proj-0001',
            spaceId: 'space-0001',
            code: 'CP',
            name: 'Customer Portal',
            description: 'Main customer portal.',
            methodology: 'general',
            status: 'active',
            health: 'on_track',
            visibility: 'workspace',
            category: 'project',
            priority: 'high',
            ownerId: users[0]?.id ?? 'user-0001',
            startDate: '2026-01-10',
            dueDate: '2026-06-30',
            archivedAt: null,
            version: 1,
            progress: 40,
            itemCount: 10,
            completedItemCount: 4,
            memberCount: 2,
            createdAt: NOW,
            updatedAt: NOW,
          },
        ]
  const projectMembers = users[0]
    ? [
        {
          id: 'pm-0001',
          projectId: 'proj-0001',
          userId: users[0].id,
          roleId: 'role-project-member',
          version: 1,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ]
    : []

  async function handle(config) {
    const method = (config.method ?? 'get').toLowerCase()
    const path = String(config.url ?? '').split('?')[0]
    const params = config.params ?? {}
    const body =
      typeof config.data === 'string'
        ? JSON.parse(config.data)
        : (config.data ?? {})

    // The session answer stays available so the screens render and show their
    // own error state (every data request below fails).
    if (method === 'get' && path === '/v1/me') {
      return ok(config, { data: { ...PREVIEW_ME, permissions } })
    }
    if (scenario === 'error')
      return fail(config, 500, 'INTERNAL', 'Preview failure')

    const handled = workspaces({ method, path, params, body, config })
    if (handled) return handled

    if (method === 'get' && path === '/v1/projects') {
      if (scenario === 'forbidden')
        return fail(config, 403, 'FORBIDDEN', 'Forbidden')
      let list = projects.slice()
      const eqSpace = params['filter[spaceId][eq]']
      if (eqSpace) list = list.filter((p) => p.spaceId === eqSpace)
      const eqStatus = params['filter[status][eq]']
      const inStatus = params['filter[status][in]']
      if (eqStatus) list = list.filter((p) => p.status === eqStatus)
      else if (inStatus) {
        const set = new Set(String(inStatus).split(','))
        list = list.filter((p) => set.has(p.status))
      } else {
        list = list.filter((p) => p.status !== 'archived')
      }
      const q = (params['filter[search][contains]'] ?? '').toLowerCase()
      if (q) {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.code.toLowerCase().includes(q),
        )
      }
      return ok(config, page(list, params.cursor, params.limit))
    }

    if (method === 'post' && path === '/v1/projects') {
      if (!permissions.includes('space.projects.create'))
        return fail(config, 403, 'FORBIDDEN', 'Forbidden')
      const created = {
        id: ids('proj', projects.length + 1),
        spaceId: body.spaceId,
        code: `PRJ${projects.length + 1}`,
        name: body.name,
        description: body.description ?? null,
        methodology: 'general',
        status: 'active',
        health: 'not_set',
        visibility: 'workspace',
        category: null,
        priority: null,
        ownerId: PREVIEW_ME.user.id,
        startDate: null,
        dueDate: null,
        archivedAt: null,
        version: 1,
        progress: 0,
        itemCount: 0,
        completedItemCount: 0,
        memberCount: 1,
        createdAt: NOW,
        updatedAt: NOW,
      }
      projects.push(created)
      return ok(config, { data: created }, 201)
    }

    const projActionMatch = path.match(
      /^\/v1\/projects\/([^/]+)\/(archive|restore)$/,
    )
    if (method === 'post' && projActionMatch) {
      const proj = projects.find(
        (p) => p.id === decodeURIComponent(projActionMatch[1]),
      )
      if (!proj) return fail(config, 404, 'PROJECT_NOT_FOUND', 'Not found')
      const archived = projActionMatch[2] === 'archive'
      Object.assign(proj, {
        status: archived ? 'archived' : 'active',
        archivedAt: archived ? NOW : null,
        version: proj.version + 1,
        updatedAt: NOW,
      })
      return ok(config, { data: proj })
    }

    const projMatch = path.match(/^\/v1\/projects\/([^/]+)$/)
    if (projMatch) {
      const key = decodeURIComponent(projMatch[1])
      const proj = projects.find(
        (p) => p.id === key || p.code.toLowerCase() === key.toLowerCase(),
      )
      if (!proj) return fail(config, 404, 'PROJECT_NOT_FOUND', 'Not found')
      if (method === 'get') {
        return ok(config, {
          data: {
            ...proj,
            defaults: {
              statusId: 'st-1',
              priorityId: 'pr-1',
              itemTypeId: 'it-1',
            },
            statuses: [
              {
                id: 'st-1',
                name: 'To Do',
                category: 'not_started',
                color: '#64748b',
                sortOrder: 1,
                showOnBoard: true,
                isDefault: true,
              },
              {
                id: 'st-2',
                name: 'Done',
                category: 'completed',
                color: '#16a34a',
                sortOrder: 2,
                showOnBoard: true,
                isDefault: false,
              },
            ],
            priorities: [
              {
                id: 'pr-1',
                name: 'Normal',
                rank: 2,
                color: '#2563eb',
                isDefault: true,
              },
            ],
            itemTypes: [
              {
                id: 'it-1',
                name: 'Task',
                category: 'task',
                icon: null,
                color: null,
                isDefault: true,
              },
            ],
            groups: [],
            permissions: projectPermissions,
          },
        })
      }
      if (method === 'patch') {
        const version = ifMatchVersion(config)
        if (!version)
          return fail(config, 428, 'PRECONDITION_REQUIRED', 'If-Match')
        if (version !== proj.version)
          return fail(config, 409, 'VERSION_CONFLICT', 'Changed')
        Object.assign(proj, body, { version: proj.version + 1, updatedAt: NOW })
        return ok(config, { data: proj })
      }
      if (method === 'delete') {
        const idx = projects.indexOf(proj)
        if (idx >= 0) projects.splice(idx, 1)
        return ok(config, {}, 204)
      }
    }

    if (method === 'get' && path === '/v1/project-members') {
      const pid = params['filter[projectId][eq]']
      const list = pid
        ? projectMembers.filter((m) => m.projectId === pid)
        : projectMembers
      return ok(config, page(list, params.cursor, params.limit))
    }

    if (method === 'get' && path === '/v1/users') {
      if (scenario === 'forbidden')
        return fail(config, 403, 'FORBIDDEN', 'Not allowed')
      let list = [...users]
      const q = String(params.q ?? '').toLowerCase()
      if (q)
        list = list.filter((u) =>
          `${u.displayName} ${u.email}`.toLowerCase().includes(q),
        )
      const status = params['filter[status][eq]']
      if (status) list = list.filter((u) => u.status === status)
      const ids = params['filter[id][in]']
      if (ids) {
        const wanted = new Set(String(ids).split(','))
        list = list.filter((u) => wanted.has(u.id))
      }
      list.sort(
        (a, b) =>
          a.displayName.localeCompare(b.displayName) ||
          a.id.localeCompare(b.id),
      )
      const limit = Math.min(Number(params.limit) || 50, 200)
      const offset = params.cursor ? Number(atob(params.cursor)) : 0
      let items = list.slice(offset, offset + limit)
      if (params.fields === 'id') items = items.map((u) => ({ id: u.id }))
      return ok(config, page(items, offset, limit, list.length))
    }
    if (method === 'get' && path === '/v1/organisation-members') {
      const wanted = params['filter[userId][in]']
      const set = wanted ? new Set(String(wanted).split(',')) : null
      const items = memberships.filter((m) => !set || set.has(m.userId))
      return ok(config, page(items, 0, 200, items.length))
    }
    if (method === 'get' && path === '/v1/permissions') {
      return ok(
        config,
        page(PERMISSION_CATALOGUE, 0, 200, PERMISSION_CATALOGUE.length),
      )
    }
    const oneUser = path.match(/^\/v1\/users\/([^/]+)$/)
    if (method === 'get' && oneUser) {
      if (scenario === 'forbidden')
        return fail(config, 403, 'FORBIDDEN', 'Not allowed')
      const found = users.find((u) => u.id === decodeURIComponent(oneUser[1]))
      return found
        ? ok(config, { data: found })
        : fail(config, 404, 'NOT_FOUND', 'Not found')
    }
    if (method === 'get' && path === '/v1/roles')
      return ok(config, page(ROLES, 0, 200, ROLES.length))
    if (method === 'get' && path === '/v1/teams') {
      if (scenario === 'forbidden')
        return fail(config, 403, 'FORBIDDEN', 'Not allowed')
      const items = scenario === 'empty' ? [] : TEAMS
      return ok(config, page(items, 0, 200, items.length))
    }

    if (method === 'post' && path === '/v1/users/invitations') {
      const email = String(body.email ?? '')
        .trim()
        .toLowerCase()
      if (!email)
        return fail(
          config,
          400,
          'VALIDATION_ERROR',
          'Request validation failed',
        )
      if (users.some((u) => u.email === email))
        return fail(config, 409, 'USER_EXISTS', 'Exists')
      if (email.endsWith('@blocked.test'))
        return fail(config, 422, 'EMAIL_DOMAIN_NOT_ALLOWED', 'Domain')
      const roleId = body.roleId ?? ORG_ROLE.MEMBER.id
      const role = ROLES.find((r) => r.id === roleId)
      if (!role || role.scopeType !== 'organisation')
        return fail(config, 422, 'ROLE_SCOPE_MISMATCH', 'Role')
      const n = users.length + 1
      const user = {
        id: ids('user', n + 1000),
        email,
        displayName: body.displayName || email.split('@')[0],
        status: 'invited',
        managerId: null,
        jobTitle: null,
        skills: [],
        timezone: 'UTC',
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
      }
      users.push(user)
      memberships.push({
        id: ids('om', n + 1000),
        userId: user.id,
        roleId,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
      })
      return ok(config, { data: user }, 201)
    }

    const userMatch = path.match(/^\/v1\/users\/([^/]+)$/)
    if (method === 'patch' && userMatch) {
      const user = users.find((u) => u.id === decodeURIComponent(userMatch[1]))
      if (!user) return fail(config, 404, 'NOT_FOUND', 'Not found')
      const version = ifMatchVersion(config)
      if (!version)
        return fail(config, 428, 'PRECONDITION_REQUIRED', 'If-Match required')
      if (version !== user.version)
        return fail(config, 409, 'VERSION_CONFLICT', 'Changed')
      if (body.status === 'deactivated') {
        const m = memberships.find((x) => x.userId === user.id)
        if (m?.roleId === ORG_ROLE.ADMIN.id && adminCount() <= 1) {
          return fail(config, 422, 'LAST_ORG_ADMIN', 'Last admin')
        }
      }
      Object.assign(user, body, { version: user.version + 1, updatedAt: NOW })
      return ok(config, { data: user }, 200, { etag: `"${user.version}"` })
    }

    const omMatch = path.match(/^\/v1\/organisation-members\/([^/]+)$/)
    if (method === 'patch' && omMatch) {
      const member = memberships.find(
        (m) => m.id === decodeURIComponent(omMatch[1]),
      )
      if (!member) return fail(config, 404, 'NOT_FOUND', 'Not found')
      const version = ifMatchVersion(config)
      if (!version)
        return fail(config, 428, 'PRECONDITION_REQUIRED', 'If-Match required')
      if (version !== member.version)
        return fail(config, 409, 'VERSION_CONFLICT', 'Changed')
      const role = ROLES.find((r) => r.id === body.roleId)
      if (!role || role.scopeType !== 'organisation')
        return fail(config, 422, 'ROLE_SCOPE_MISMATCH', 'Role')
      if (
        member.roleId === ORG_ROLE.ADMIN.id &&
        role.id !== ORG_ROLE.ADMIN.id &&
        adminCount() <= 1
      ) {
        return fail(config, 422, 'LAST_ORG_ADMIN', 'Last admin')
      }
      Object.assign(member, {
        roleId: role.id,
        version: member.version + 1,
        updatedAt: NOW,
      })
      return ok(config, { data: member })
    }

    return fail(config, 404, 'NOT_FOUND', 'Not part of the contract')
  }

  return (config) =>
    new Promise((resolve, reject) => {
      setTimeout(() => handle(config).then(resolve, reject), delay)
    })
}
