import { useMutation, useQueryClient } from '@tanstack/react-query'

// Query keys of the Admin screens, in one place so a write can name every list
// it makes stale.
export const ADMIN_KEYS = Object.freeze({
  all: ['admin'],
  users: (filters) => ['admin', 'users', filters],
  usersRoot: ['admin', 'users'],
  memberships: (ids) => ['admin', 'organisation-members', ids],
  membershipsRoot: ['admin', 'organisation-members'],
  roles: ['admin', 'roles'],
  teamsRoot: ['admin', 'teams'],
  teams: (filters) => ['admin', 'teams', 'list', filters],
  team: (id) => ['admin', 'teams', 'one', id],
  teamMembersRoot: ['admin', 'team-members'],
  teamMembers: (teamId, page) => ['admin', 'team-members', teamId, page],
  user: (id) => ['admin', 'user', id],
  permissions: ['admin', 'permissions'],
  workspaces: (filters) => ['admin', 'workspaces', 'list', filters],
  workspacesRoot: ['admin', 'workspaces'],
  workspace: (id) => ['admin', 'workspaces', 'one', id],
  spaceMembers: (spaceId, page) => ['admin', 'space-members', spaceId, page],
  spaceMembersRoot: ['admin', 'space-members'],
  projectMembers: (projectId, page) => [
    'admin',
    'project-members',
    projectId,
    page,
  ],
  projectMembersRoot: ['admin', 'project-members'],
  projects: (filters) => ['admin', 'projects', 'list', filters],
  projectsRoot: ['admin', 'projects'],
  project: (id) => ['admin', 'projects', 'one', id],
  projectGroups: (projectId) => ['admin', 'projects', 'groups', projectId],
  projectStatuses: (projectId) => ['admin', 'projects', 'statuses', projectId],
  userCount: (status) => ['admin', 'users', 'count', status],
})

// Writes are never retried (shared QueryClient default). After a write, and
// also after a version conflict, the affected lists are refetched so the next
// attempt uses the current version.
export function useAdminMutation(mutationFn, roots) {
  const queryClient = useQueryClient()
  const refresh = () =>
    Promise.all(
      roots.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
  return useMutation({ mutationFn, onSuccess: refresh, onError: refresh })
}
