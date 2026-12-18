import { useMemo } from 'react'
import { useCurrentUser } from '@/modules/auth'

// Permission codes used by the Admin screens (organisation scope, from the
// backend access catalogue). The UI hides or disables actions it knows the
// user may not perform; the backend remains the authority and still answers
// 403, which the screens also handle.
export const ADMIN_PERMISSIONS = Object.freeze({
  USERS_READ: 'org.users.read',
  USERS_INVITE: 'org.users.invite',
  USERS_MANAGE: 'org.users.manage',
  MEMBERS_MANAGE: 'org.members.manage',
  TEAMS_READ: 'org.teams.read',
  TEAMS_MANAGE: 'org.teams.manage',
  SPACES_CREATE: 'org.spaces.create',
  SPACE_READ: 'space.read',
  SPACE_UPDATE: 'space.update',
  SPACE_DELETE: 'space.delete',
  SPACE_MEMBERS_MANAGE: 'space.members.manage',
  SPACE_PROJECTS_CREATE: 'space.projects.create',
  PROJECT_READ: 'project.read',
  PROJECT_UPDATE: 'project.update',
  PROJECT_DELETE: 'project.delete',
  PROJECT_MEMBERS_MANAGE: 'project.members.manage',
})

/**
 * The signed-in user's organisation permissions, from the session (`/me`) only.
 * There is no way to override them from outside: the development preview gets
 * its permissions from its fixture backend's `/me` answer instead.
 *
 * @returns {{ can: (code: string) => boolean }}
 */
export function useAdminPermissions() {
  const { me } = useCurrentUser()
  const codes = me?.permissions
  return useMemo(() => {
    const set = new Set(codes ?? [])
    return { can: (code) => set.has(code) }
  }, [codes])
}
