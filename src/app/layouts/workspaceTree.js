import {
  Briefcase,
  Eye,
  CircleCheck,
  House,
  Inbox,
  Layers,
  LayoutDashboard,
  Plus,
  Star,
  Users,
  UsersRound,
} from 'lucide-react'
import { matchPath } from 'react-router'
import { WORKSPACE_VISIT_STATE } from '@/modules/auth'
import { ROUTE_PATHS } from '@/app/routes/routePaths'

// The nodes of the workspace navigation tree, for the Admin area and for the
// regular workspace. Pure: the data (spaces, permissions) and the actions come
// in as arguments, and the shared NavTree renders the result.
//
//   Dashboard · Members · Spaces (expandable) > a space (expandable) >
//   its projects · Add project · All Projects
//
// The backend has no project resource (only a projectCount on each space), so a
// space's projects are a count, "Add project" is disabled, and a real project
// list appears only when `projectsOf` supplies one (development previews).

// Colors of the space tiles, picked by the space id so a space keeps its color.
const TILES = [
  'bg-brand',
  'bg-emerald-600',
  'bg-violet-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-cyan-700',
  'bg-fuchsia-600',
  'bg-lime-700',
]
export function tileClass(id) {
  let hash = 0
  for (const char of String(id)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TILES[hash % TILES.length]
}

const INBOX_PLACEHOLDER_COUNT = 4
const BACKEND_NEEDED = 'Needs a backend API for projects'

function projectNodes(space, projectsOf, addProject) {
  const real = projectsOf?.(space.id)
  const nodes = (real ?? []).map((project) => ({
    id: `project:${project.id}`,
    label: project.name,
    icon: Briefcase,
    to: project.to,
    end: false, // current on its sub-routes too (/projects/:id/board)
    hint: project.to
      ? undefined
      : `${project.name} (sample project, development only)`,
  }))
  if (!real) {
    const count = space.projectCount ?? 0
    nodes.push({
      id: `projects-note:${space.id}`,
      kind: 'note',
      label: count
        ? `${count} project${count === 1 ? '' : 's'}`
        : 'No projects yet',
      hint: count ? 'The project list needs a backend API' : undefined,
    })
  }
  nodes.push({
    id: `add-project:${space.id}`,
    label: 'Add project',
    icon: Plus,
    ...(addProject
      ? { onSelect: () => addProject(space) }
      : { disabled: true, hint: BACKEND_NEEDED }),
  })
  return nodes
}

function spaceNodes({
  spaces,
  adminPath,
  canOpenSpace,
  spaceTo,
  projectsOf,
  addProject,
}) {
  return spaces.map((space) => ({
    id: `space:${space.id}`,
    label: space.name,
    mark: space.name.trim().charAt(0).toUpperCase() || '?',
    markClass: tileClass(space.id),
    // a Member has no space screen: the name only expands the space
    ...(canOpenSpace && { to: `${adminPath}/spaces/${space.id}`, end: false }),
    // a space with its own screen (the workspace Home of a space)
    ...(spaceTo && { to: spaceTo(space), end: true }),
    children: projectNodes(space, projectsOf, addProject),
    actions: [
      {
        id: 'add-project',
        label: `Add project to ${space.name}`,
        icon: Plus,
        ...(addProject
          ? { onSelect: () => addProject(space) }
          : { disabled: true, hint: BACKEND_NEEDED }),
      },
    ],
    ...(canOpenSpace && {
      menu: [
        {
          id: 'open',
          label: 'Open space',
          icon: Eye,
          onSelect: () => canOpenSpace.open(space.id),
        },
      ],
    }),
  }))
}

/** The spaces node's children for every state of the list: loading, error, empty, loaded, more. */
function spaceChildren({
  status,
  spaces,
  hasMore,
  loadingMore,
  onMore,
  onRetry,
  ...rest
}) {
  if (status === 'pending') {
    return ['a', 'b', 'c'].map((key) => ({
      id: `skeleton:${key}`,
      kind: 'skeleton',
    }))
  }
  if (status === 'error') {
    return [
      {
        id: 'spaces-error',
        kind: 'note',
        label: 'Spaces could not be loaded.',
      },
      { id: 'spaces-retry', label: 'Try again', onSelect: onRetry },
    ]
  }
  if (spaces.length === 0) {
    return [{ id: 'spaces-empty', kind: 'note', label: 'No spaces yet.' }]
  }
  const nodes = spaceNodes({ spaces, ...rest })
  if (hasMore) {
    nodes.push({
      id: 'spaces-more',
      label: loadingMore ? 'Loading…' : 'Show more spaces',
      disabled: loadingMore,
      onSelect: onMore,
    })
  }
  return nodes
}

/**
 * @param {object} args
 * @param {boolean} args.inAdmin Whether the Admin area is current.
 * @param {boolean} args.isAdmin Whether the user is an Org Admin (may open the Admin screens).
 * @param {string} [args.adminPath] Where the Admin area is mounted.
 * @param {{ status: string, spaces: object[], hasMore: boolean, loadingMore: boolean, onMore: Function, onRetry: Function }} args.spaces
 * @param {boolean} [args.canCreateSpace] Offers the Add space action.
 * @param {(spaceId: string) => void} [args.openSpace] Navigates to a space.
 * @param {(spaceId: string) => { id: string, name: string, to?: string }[] | undefined} [args.projectsOf] Real projects of a space (development previews only).
 * @param {(space: object) => string} [args.spaceTo] The route of a space's own screen, when the source has one.
 * @param {(space: object) => void} [args.addProject] Enables Add project (development previews only: the backend has no project API).
 */
export function buildWorkspaceTree({
  inAdmin,
  isAdmin,
  adminPath = ROUTE_PATHS.ADMIN,
  spaces,
  canCreateSpace = false,
  canReadTeams = false,
  openSpace,
  projectsOf,
  addProject,
  spaceTo,
}) {
  const spacesNode = {
    id: 'spaces',
    label: 'Spaces',
    icon: Layers,
    ...(inAdmin && { to: `${adminPath}/spaces`, end: true }),
    children: spaceChildren({
      ...spaces,
      adminPath,
      canOpenSpace: isAdmin && !spaceTo && { open: openSpace },
      spaceTo,
      projectsOf,
      addProject,
    }),
    actions:
      inAdmin && canCreateSpace
        ? [
            {
              id: 'add-space',
              label: 'Add space',
              icon: Plus,
              to: `${adminPath}/spaces?create=1`,
            },
          ]
        : [],
  }
  const allProjects = {
    id: 'all-projects',
    label: 'All Projects',
    icon: Briefcase,
    to: isAdmin ? `${adminPath}/projects` : ROUTE_PATHS.HOME,
    end: !isAdmin,
  }
  if (inAdmin) {
    return [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        to: adminPath,
        end: true,
      },
      {
        id: 'members',
        label: 'Members',
        icon: Users,
        to: `${adminPath}/members`,
        end: false,
      },
      {
        id: 'teams',
        label: 'Teams',
        icon: UsersRound,
        to: `${adminPath}/teams`,
        end: false,
      },
      spacesNode,
      allProjects,
    ]
  }
  return [
    {
      id: 'home',
      label: 'Home',
      icon: House,
      to: ROUTE_PATHS.HOME,
      state: WORKSPACE_VISIT_STATE,
      end: true,
    },
    // Figma's other workspace entries: the screens are not built, so they are
    // clearly unavailable placeholders. The Inbox count is sample-only.
    {
      id: 'inbox',
      label: 'Inbox',
      icon: Inbox,
      badge: INBOX_PLACEHOLDER_COUNT,
      disabled: true,
      hint: 'Inbox is coming soon',
    },
    {
      id: 'my-tasks',
      label: 'My Tasks',
      icon: CircleCheck,
      disabled: true,
      hint: 'My Tasks is coming soon',
    },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: Star,
      disabled: true,
      hint: 'Favorites is coming soon',
    },
    spacesNode,
    ...(canReadTeams
      ? [
          {
            id: 'teams',
            label: 'Teams',
            icon: UsersRound,
            to: ROUTE_PATHS.TEAMS,
            end: false,
          },
        ]
      : []),
    allProjects,
  ]
}

/** The node the location is on: the first link whose path matches (`end` defaults to true). */
export function findActiveId(nodes, pathname) {
  for (const node of nodes) {
    if (
      node.to &&
      matchPath(
        { path: node.to.split('?')[0], end: node.end ?? true },
        pathname,
      )
    ) {
      return node.id
    }
    const inside = node.children
      ? findActiveId(node.children, pathname)
      : undefined
    if (inside) return inside
  }
  return undefined
}

/**
 * Nodes to open so the current page is visible (a direct visit to a space opens
 * Spaces and that space), even before its row exists in the loaded page.
 */
export function revealIds(pathname, adminPath = ROUTE_PATHS.ADMIN) {
  const match = matchPath(
    { path: `${adminPath}/spaces/:spaceId`, end: false },
    pathname,
  )
  if (match) return ['spaces', `space:${match.params.spaceId}`]
  return matchPath({ path: `${adminPath}/spaces`, end: true }, pathname)
    ? ['spaces']
    : []
}

/**
 * Nodes to open so the current workspace page is visible: the space of the
 * project or space being shown. Needs the spaces the source supplied.
 * @param {string} pathname
 * @param {{ id: string, projects?: { id: string }[] }[]} spaces
 */
export function revealWorkspaceIds(pathname, spaces) {
  const project = matchPath({ path: '/projects/:projectId/*' }, pathname)
  const space =
    matchPath({ path: '/spaces/:spaceId', end: false }, pathname)?.params
      .spaceId ??
    spaces.find((s) =>
      s.projects?.some((p) => p.id === project?.params.projectId),
    )?.id
  return space ? ['spaces', `space:${space}`] : []
}
