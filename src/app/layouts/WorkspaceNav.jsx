import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  buildWorkspaceTree,
  findActiveId,
  revealIds,
  revealWorkspaceIds,
} from '@/app/layouts/workspaceTree'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
  useCreateProject,
  useSidebarProjects,
  useSidebarSpaces,
} from '@/modules/admin'
import { isAdmin as isAdminUser, useCurrentUser } from '@/modules/auth'
import { CreateProjectDialog, useWorkspaceSource } from '@/modules/workspace'
import { normalizeApiError } from '@/shared/lib/api/apiError'
import { usePersistedState } from '@/shared/lib/storage/usePersistedState'
import NavTree from '@/shared/ui/nav-tree/NavTree'

const DEFAULT_OPEN = Object.freeze({ spaces: true })

/**
 * The secondary sidebar's navigation tree for the signed-in user: it gets the
 * spaces from the Spaces API (one page, more on request), builds the nodes
 * (see workspaceTree), and keeps which nodes are open per user so a refresh
 * restores them. A direct visit to a space opens its parents.
 *
 * @param {object} props
 * @param {boolean} props.inAdmin Whether the Admin area is current.
 * @param {string} [props.adminPath] Where the Admin area is mounted.
 * @param {(spaceId: string) => { id: string, name: string, to?: string }[] | undefined} [props.projectsOf] Real projects (development previews only).
 * @param {(project: object) => string | void} [props.onCreateProject] Enables Add project and the Create Project dialog (development previews only). A returned string is shown as the reason nothing was created.
 */
function WorkspaceNav({
  inAdmin,
  adminPath = ROUTE_PATHS.ADMIN,
  projectsOf,
  onCreateProject,
}) {
  const { me } = useCurrentUser()
  const { can } = useAdminPermissions()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const list = useSidebarSpaces()
  const sidebarProjects = useSidebarProjects()
  const createProjectMutation = useCreateProject()
  // The workspace data source (sample data under `vite`, null in production)
  // supplies the Spaces and Projects of the workspace area. The Admin area always
  // shows the real Spaces API; the two are never mixed.
  const source = useWorkspaceSource()
  const supplied = source.useSpaces()
  const sourced = !inAdmin && supplied ? supplied : null
  const [creating, setCreating] = useState(null) // { space } | null
  const [createError, setCreateError] = useState('')
  const [expanded, setExpanded] = usePersistedState(
    me ? `krify.nav.open.${me.user.id}` : null,
    DEFAULT_OPEN,
  )

  const handleCreateProject =
    onCreateProject ??
    (sourced && source.onCreateProject) ??
    (async (project) => {
      try {
        await createProjectMutation.mutateAsync(project)
        return undefined
      } catch (err) {
        const normalized = normalizeApiError(err)
        if (normalized.status === 403) {
          return 'You do not have permission to create a project in this space.'
        }
        if (normalized.status === 409) {
          return 'A project with this name already exists in this space.'
        }
        return 'Could not create the project. Please try again.'
      }
    })
  const spaceList = sourced ? sourced.spaces : list.spaces
  const realProjectsOf =
    projectsOf ??
    ((spaceId) =>
      sidebarProjects.bySpace.get(spaceId)?.map((p) => ({
        ...p,
        to: inAdmin ? `${adminPath}/projects/${p.id}` : `/projects/${p.id}`,
      })))
  const nodes = buildWorkspaceTree({
    inAdmin,
    isAdmin: isAdminUser(me),
    adminPath,
    spaces: sourced
      ? {
          status: 'success',
          spaces: sourced.spaces,
          hasMore: false,
          loadingMore: false,
        }
      : {
          // a failed refresh keeps the spaces already shown; an error replaces only an empty list
          status: list.spaces.length > 0 ? 'success' : list.status,
          spaces: list.spaces,
          hasMore: Boolean(list.hasNextPage),
          loadingMore: list.isFetchingNextPage,
          onMore: () => list.fetchNextPage(),
          onRetry: () => list.refetch(),
        },
    canCreateSpace: can(ADMIN_PERMISSIONS.SPACES_CREATE),
    canReadTeams: can(ADMIN_PERMISSIONS.TEAMS_READ),
    openSpace: (spaceId) => navigate(`${adminPath}/spaces/${spaceId}`),
    ...(sourced
      ? {
          spaceTo: (space) => `/spaces/${space.id}`,
          projectsOf: (spaceId) =>
            sourced.spaces
              .find((s) => s.id === spaceId)
              ?.projects.map((p) => ({ ...p, to: `/projects/${p.id}` })),
        }
      : {
          ...(!inAdmin && { spaceTo: (space) => `/spaces/${space.id}` }),
          projectsOf: realProjectsOf,
        }),
    addProject: handleCreateProject
      ? (space) => setCreating({ space })
      : undefined,
  })

  // Open the parents of the page being shown, once per page.
  const reveal = (
    inAdmin
      ? revealIds(pathname, adminPath)
      : sourced
        ? revealWorkspaceIds(pathname, sourced.spaces)
        : []
  ).join()
  useEffect(() => {
    const ids = reveal ? reveal.split(',') : []
    setExpanded((open) =>
      ids.every((id) => open[id])
        ? open
        : { ...open, ...Object.fromEntries(ids.map((id) => [id, true])) },
    )
  }, [reveal, setExpanded])

  return (
    <>
      <NavTree
        label={inAdmin ? 'Administration' : 'Workspace'}
        nodes={nodes}
        activeId={findActiveId(nodes, pathname)}
        expanded={expanded}
        onToggle={(id, open) =>
          setExpanded((current) => ({ ...current, [id]: open }))
        }
        linkComponent={Link}
      />
      {creating && (
        <CreateProjectDialog
          open
          spaces={spaceList.map((s) => ({ id: s.id, name: s.name }))}
          defaultSpaceId={creating.space.id}
          isSaving={createProjectMutation.isPending}
          error={createError}
          onClose={() => {
            setCreating(null)
            setCreateError('')
          }}
          onCreate={async (project) => {
            const problem = await handleCreateProject(project)
            if (problem) setCreateError(problem)
            else setCreating(null)
          }}
        />
      )}
    </>
  )
}

export default WorkspaceNav
