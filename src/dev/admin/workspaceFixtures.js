import { fail, ifMatchVersion, ok, page } from '@/dev/admin/fixtureHttp'

// Development fixtures for the workspace ("space") endpoints, aligned with the
// backend contract (openapi.json and docs/specifications/workspaces.md):
// visibility of archived spaces, case-insensitive unique names, If-Match
// versioning, archive and restore, deletion only when empty, and the member
// rules (ALREADY_MEMBER, LAST_SPACE_ADMIN, archived = read-only). Synthetic
// data; it never ships.

export const SPACE_ROLE = {
  PM: { id: 'role-space-pm', name: 'Project Manager' },
  MEMBER: { id: 'role-space-member', name: 'Member' },
  VIEWER: { id: 'role-space-viewer', name: 'Viewer' },
  GUEST: { id: 'role-space-guest', name: 'Guest' },
}
export const SPACE_ROLES = [
  {
    ...SPACE_ROLE.PM,
    scopeType: 'space',
    permissions: [
      'space.read',
      'space.update',
      'space.members.manage',
      'space.projects.create',
    ],
  },
  { ...SPACE_ROLE.MEMBER, scopeType: 'space', permissions: ['space.read'] },
  { ...SPACE_ROLE.VIEWER, scopeType: 'space', permissions: ['space.read'] },
  { ...SPACE_ROLE.GUEST, scopeType: 'space', permissions: ['space.read'] },
]

const NOW = '2026-12-11T10:00:00.000Z'
const NAMES = [
  ['Engineering', 'Platform and product engineering', 8],
  ['Design', 'Brand and product design', 4],
  ['Delivery', 'Client delivery and support', 6],
  ['Innovation', null, 0],
  ['Internal Tools', 'Tools the company builds for itself', 3],
  ['HR & Admin', null, 2],
  ['Operations', 'Wound down in 2026', 1, true],
]
const uid = (n) => `user-${String(n).padStart(4, '0')}`

function seedSpaces(count, membersPerSpace) {
  const spaces = []
  const members = []
  for (let i = 0; i < count; i += 1) {
    const [name, description, projectCount, archived] = NAMES[i] ?? [
      `Space ${i + 1}`,
      null,
      0,
      false,
    ]
    const id = `space-${String(i + 1).padStart(4, '0')}`
    spaces.push({
      id,
      name,
      description,
      archivedAt: archived ? NOW : null,
      ownerId: uid((i % 4) + 1),
      sortOrder: i + 1,
      projectCount,
      version: 1,
      createdAt: NOW,
      updatedAt: NOW,
    })
    // a workspace admin first, then members and a viewer
    for (let k = 0; k < membersPerSpace; k += 1) {
      const role =
        k === 0
          ? SPACE_ROLE.PM
          : k === 3
            ? SPACE_ROLE.VIEWER
            : SPACE_ROLE.MEMBER
      members.push({
        id: `sm-${i + 1}-${k + 1}`,
        spaceId: id,
        userId: uid(((i + k) % 60) + 1),
        roleId: role.id,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
      })
    }
  }
  return { spaces, members }
}

/**
 * @returns {(request: { method: string, path: string, params: object, body: object, config: object }) => Promise | undefined}
 *   An adapter fragment: answers the workspace and space-member endpoints, or
 *   returns undefined for any other request.
 */
export function createWorkspaceHandler({
  scenario,
  workspaceCount = 7,
  membersPerSpace = 4,
}) {
  const { spaces, members } =
    scenario === 'empty'
      ? { spaces: [], members: [] }
      : seedSpaces(workspaceCount, membersPerSpace)
  let nextId = 1000

  const dto = (space) => ({
    id: space.id,
    name: space.name,
    description: space.description,
    status: space.archivedAt ? 'archived' : 'active',
    archivedAt: space.archivedAt,
    ownerId: space.ownerId,
    sortOrder: space.sortOrder,
    memberCount: members.filter((m) => m.spaceId === space.id).length,
    projectCount: space.projectCount,
    version: space.version,
    createdAt: space.createdAt,
    updatedAt: space.updatedAt,
  })
  const touch = (space) => {
    space.version += 1
    space.updatedAt = NOW
  }
  const nameTaken = (name, exceptId) =>
    spaces.some(
      (s) => s.id !== exceptId && s.name.toLowerCase() === name.toLowerCase(),
    )
  const adminCount = (spaceId) =>
    members.filter(
      (m) => m.spaceId === spaceId && m.roleId === SPACE_ROLE.PM.id,
    ).length

  return ({ method, path, params, body, config }) => {
    if (method === 'get' && path === '/v1/workspaces') {
      if (scenario === 'forbidden')
        return fail(config, 403, 'FORBIDDEN', 'Not allowed')
      let list = [...spaces]
      const eq = params['filter[status][eq]']
      const inn = params['filter[status][in]']
      const wanted = eq ? [eq] : inn ? String(inn).split(',') : ['active']
      list = list.filter((s) =>
        wanted.includes(s.archivedAt ? 'archived' : 'active'),
      )
      const q = String(params['filter[name][contains]'] ?? '').toLowerCase()
      if (q) list = list.filter((s) => s.name.toLowerCase().includes(q))
      list.sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
      )
      const limit = Math.min(Number(params.limit) || 50, 200)
      const offset = params.cursor ? Number(atob(params.cursor)) : 0
      return ok(
        config,
        page(
          list.slice(offset, offset + limit).map(dto),
          offset,
          limit,
          list.length,
        ),
      )
    }

    if (method === 'post' && path === '/v1/workspaces') {
      const name = String(body.name ?? '').trim()
      if (!name || name.length > 255) {
        return fail(
          config,
          400,
          'VALIDATION_ERROR',
          'Request validation failed',
        )
      }
      if (nameTaken(name)) {
        return fail(
          config,
          409,
          'WORKSPACE_NAME_TAKEN',
          'A workspace with this name already exists',
        )
      }
      nextId += 1
      const space = {
        id: `space-${nextId}`,
        name,
        description: body.description?.trim() || null,
        archivedAt: null,
        ownerId: uid(1),
        sortOrder: Math.max(0, ...spaces.map((s) => s.sortOrder)) + 1,
        projectCount: 0,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
      }
      spaces.push(space)
      // the creator becomes the workspace admin
      members.push({
        id: `sm-${nextId}`,
        spaceId: space.id,
        userId: uid(1),
        roleId: SPACE_ROLE.PM.id,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
      })
      return ok(config, { data: dto(space) }, 201)
    }

    const one = path.match(
      /^\/v1\/workspaces\/([^/]+)(?:\/(archive|restore))?$/,
    )
    if (one) {
      const space = spaces.find((s) => s.id === decodeURIComponent(one[1]))
      if (!space)
        return fail(config, 404, 'WORKSPACE_NOT_FOUND', 'Workspace not found')
      const action = one[2]
      if (method === 'get' && !action)
        return ok(config, { data: dto(space) }, 200, {
          etag: `"${space.version}"`,
        })
      if (method === 'post' && action) {
        const archive = action === 'archive'
        if (Boolean(space.archivedAt) !== archive) {
          space.archivedAt = archive ? NOW : null
          touch(space)
        }
        return ok(config, { data: dto(space) })
      }
      if (method === 'patch' && !action) {
        const version = ifMatchVersion(config)
        if (!version)
          return fail(config, 428, 'PRECONDITION_REQUIRED', 'If-Match required')
        if (version !== space.version)
          return fail(config, 409, 'VERSION_CONFLICT', 'Changed', {
            currentVersion: space.version,
          })
        if (space.archivedAt)
          return fail(config, 409, 'WORKSPACE_ARCHIVED', 'Archived')
        if (body.name !== undefined) {
          const name = String(body.name).trim()
          if (!name)
            return fail(
              config,
              400,
              'VALIDATION_ERROR',
              'Request validation failed',
            )
          if (nameTaken(name, space.id))
            return fail(config, 409, 'WORKSPACE_NAME_TAKEN', 'Name taken')
          space.name = name
        }
        if (body.description !== undefined)
          space.description = body.description?.trim() || null
        if (body.sortOrder !== undefined) space.sortOrder = body.sortOrder
        touch(space)
        return ok(config, { data: dto(space) }, 200, {
          etag: `"${space.version}"`,
        })
      }
      if (method === 'delete' && !action) {
        if (space.projectCount > 0) {
          return fail(config, 409, 'WORKSPACE_NOT_EMPTY', 'Not empty', {
            projectCount: space.projectCount,
          })
        }
        spaces.splice(spaces.indexOf(space), 1)
        return ok(config, undefined, 204)
      }
    }

    if (method === 'get' && path === '/v1/space-members') {
      const spaceId = params['filter[spaceId][eq]']
      if (!spaceId)
        return fail(
          config,
          400,
          'VALIDATION_ERROR',
          'filter[spaceId][eq] is required',
        )
      if (!spaces.some((s) => s.id === spaceId))
        return fail(config, 404, 'WORKSPACE_NOT_FOUND', 'Workspace not found')
      const userId = params['filter[userId][eq]']
      const items = members.filter(
        (m) => m.spaceId === spaceId && (!userId || m.userId === userId),
      )
      const limit = Math.min(Number(params.limit) || 50, 200)
      const offset = params.cursor ? Number(atob(params.cursor)) : 0
      return ok(
        config,
        page(items.slice(offset, offset + limit), offset, limit, items.length),
      )
    }
    if (method === 'post' && path === '/v1/space-members') {
      const space = spaces.find((s) => s.id === body.spaceId)
      if (!space)
        return fail(config, 404, 'WORKSPACE_NOT_FOUND', 'Workspace not found')
      if (space.archivedAt)
        return fail(config, 409, 'WORKSPACE_ARCHIVED', 'Archived')
      if (!SPACE_ROLES.some((r) => r.id === body.roleId))
        return fail(config, 422, 'ROLE_SCOPE_MISMATCH', 'Role')
      if (
        members.some((m) => m.spaceId === space.id && m.userId === body.userId)
      ) {
        return fail(config, 409, 'ALREADY_MEMBER', 'Already a member')
      }
      nextId += 1
      const member = {
        id: `sm-${nextId}`,
        spaceId: space.id,
        userId: body.userId,
        roleId: body.roleId,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
      }
      members.push(member)
      return ok(config, { data: member }, 201)
    }
    const memberMatch = path.match(/^\/v1\/space-members\/([^/]+)$/)
    if (memberMatch && (method === 'patch' || method === 'delete')) {
      const member = members.find(
        (m) => m.id === decodeURIComponent(memberMatch[1]),
      )
      if (!member) return fail(config, 404, 'NOT_FOUND', 'Not found')
      const space = spaces.find((s) => s.id === member.spaceId)
      if (space?.archivedAt)
        return fail(config, 409, 'WORKSPACE_ARCHIVED', 'Archived')
      const lastAdmin =
        member.roleId === SPACE_ROLE.PM.id && adminCount(member.spaceId) <= 1
      if (method === 'delete') {
        if (lastAdmin)
          return fail(config, 422, 'LAST_SPACE_ADMIN', 'Last admin')
        members.splice(members.indexOf(member), 1)
        return ok(config, undefined, 204)
      }
      const version = ifMatchVersion(config)
      if (!version)
        return fail(config, 428, 'PRECONDITION_REQUIRED', 'If-Match required')
      if (version !== member.version)
        return fail(config, 409, 'VERSION_CONFLICT', 'Changed')
      if (!SPACE_ROLES.some((r) => r.id === body.roleId))
        return fail(config, 422, 'ROLE_SCOPE_MISMATCH', 'Role')
      if (lastAdmin && body.roleId !== SPACE_ROLE.PM.id)
        return fail(config, 422, 'LAST_SPACE_ADMIN', 'Last admin')
      Object.assign(member, {
        roleId: body.roleId,
        version: member.version + 1,
        updatedAt: NOW,
      })
      return ok(config, { data: member })
    }
    return undefined
  }
}
