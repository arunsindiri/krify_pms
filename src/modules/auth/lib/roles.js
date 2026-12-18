// Role-based access, derived from the backend's actual role definitions.
//
// Source of truth: the backend's access catalogue (database/access-catalogue.cjs)
// defines the organisation-scope roles Org Admin, Member, Viewer and Guest (and
// the space/project roles Project Manager, Member, Viewer, Guest). The sign-in
// and /me response carries `organisationRole: { id, name } | null` and
// `permissions: string[]`. The only role that opens the Admin area is
// "Org Admin"; there is no "Super Admin" role in the backend. This list is the
// single place that names it, so a backend rename is a one-line change here.
//
// The frontend decision only chooses navigation and where to land: it is user
// experience, not security. The backend authorizes every request.
export const ADMIN_ROLE_NAMES = Object.freeze(['Org Admin'])

/** The role name to show, as the backend reports it (never invented). */
export function getRoleLabel(me) {
  return me?.organisationRole?.name ?? null
}

export function isAdmin(me) {
  const role = getRoleLabel(me)
  return role !== null && ADMIN_ROLE_NAMES.includes(role)
}

/** Where a signed-in user's own area starts. */
export function getHomePath(me, { adminPath = '/admin', homePath = '/' } = {}) {
  return isAdmin(me) ? adminPath : homePath
}

// A same-app destination: one leading slash, no backslash (browsers read `\` as
// `/`, so `/\host` would mean `//host`) and no whitespace or control characters
// (checked by `hasControlCharacter`).
const SAFE_APP_PATH = /^\/(?![/\\])[^\\\s]*$/
const hasControlCharacter = (text) =>
  Array.from(text).some((char) => char.charCodeAt(0) < 32)

/**
 * Where to send a user after sign-in. A remembered same-app destination is
 * honoured, except the generic "/" (which means "wherever my home is") and
 * Admin paths for a user who is not an admin.
 */
export function resolveLandingPath(
  me,
  from,
  { adminPath = '/admin', homePath = '/' } = {},
) {
  const home = getHomePath(me, { adminPath, homePath })
  const safe =
    typeof from === 'string' &&
    SAFE_APP_PATH.test(from) &&
    !hasControlCharacter(from)
  if (!safe || from === homePath) return home
  const isAdminPath = from === adminPath || from.startsWith(`${adminPath}/`)
  if (isAdminPath && !isAdmin(me)) return home
  return from
}

/**
 * Router location state for an Admin who chose the regular workspace on purpose
 * (the Home link). Without it, arriving at "/" is a landing and sends an Admin
 * to the Admin area; with it, the home page is shown.
 */
export const WORKSPACE_VISIT_STATE = Object.freeze({ workspaceVisit: true })

/** Whether a router location carries WORKSPACE_VISIT_STATE. */
export const isWorkspaceVisit = (location) =>
  location?.state?.workspaceVisit === true
