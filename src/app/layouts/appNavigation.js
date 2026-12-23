import {
  ChartColumn,
  Ellipsis,
  House,
  LayoutGrid,
  Layers,
  Waypoints,
  Workflow,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import { WORKSPACE_VISIT_STATE } from '@/modules/auth'

// The navigation of the one application shell, for every role. The primary rail
// lists the areas: Home, Administration for an Admin, then Workflow (Automations and Workflows). The secondary sidebar
// names the current area (its links are the NavTree in WorkspaceNav). Pure.
//
// This is user experience only: hiding Administration is not security, the
// /admin routes are guarded and the backend authorizes every request.

const HOME = {
  id: 'home',
  label: 'Home',
  icon: House,
  to: ROUTE_PATHS.HOME,
  // an Admin who picks Home on purpose is not bounced back to the Admin area
  state: WORKSPACE_VISIT_STATE,
  end: true,
}
// The other rail icons Figma draws. Their areas are not built yet, so they are
// explicit unavailable placeholders (disabled, labelled), not invented routes.
// Hidden for now (the rail shows Home and, for an Admin, Administration). The
// items stay defined so enabling them later is one switch, here.
const SHOW_PLACEHOLDERS = false
const PLACEHOLDERS = [
  {
    id: 'ai',
    label: 'Assistant (coming soon)',
    icon: Sparkles,
    disabled: true,
  },
  { id: 'spaces', label: 'Spaces (coming soon)', icon: Layers, disabled: true },
  {
    id: 'reports',
    label: 'Reports (coming soon)',
    icon: ChartColumn,
    disabled: true,
  },
  { id: 'apps', label: 'Apps (coming soon)', icon: LayoutGrid, disabled: true },
]
const MORE = {
  id: 'more',
  label: 'More (coming soon)',
  icon: Ellipsis,
  disabled: true,
}
// The Workflow area, like Asana's: one rail icon for Automations (Asana-style
// rules) and Workflows (n8n-style canvas), listed in the secondary sidebar
// while the area is open. It sits below Administration in the rail (directly
// under Home for a Member) and is current on either page.
const WORKFLOW_AREA = {
  id: 'workflow',
  label: 'Workflow',
  icon: Workflow,
  end: true,
}
const workflowPages = (paths) => [
  {
    id: 'automations',
    label: 'Automations',
    icon: Zap,
    to: paths.automations,
    end: true,
  },
  {
    id: 'workflows',
    label: 'Workflows',
    icon: Waypoints,
    to: paths.workflows,
    end: true,
  },
]
const WORKFLOW_PATHS = {
  automations: ROUTE_PATHS.AUTOMATIONS,
  workflows: ROUTE_PATHS.WORKFLOWS,
}

const ADMINISTRATION = {
  id: 'administration',
  label: 'Administration',
  icon: ShieldCheck,
  to: ROUTE_PATHS.ADMIN,
  end: false,
}

/**
 * @param {object} args
 * @param {boolean} args.isAdmin Whether to offer Administration.
 * @param {boolean} args.inAdmin Whether the current route is in the Admin area.
 * @param {boolean} [args.inWorkflow] Whether the current route is in the Workflow area (Automations or Workflows).
 * @param {string} [args.adminPath] Where the Admin area is mounted (the development preview mounts it elsewhere).
 * @param {{ automations: string, workflows: string }} [args.workflowPaths] Where the Workflow pages are mounted (the development preview mounts them elsewhere).
 * @returns {{ primaryItems: object[], footerItems: object[], sidebarHeading: string, navItems?: object[] }}
 *   `navItems` is the Workflow area's own sidebar list, given only inside it.
 */
export function buildAppNavigation({
  isAdmin,
  inAdmin,
  inWorkflow = false,
  adminPath = ROUTE_PATHS.ADMIN,
  workflowPaths = WORKFLOW_PATHS,
}) {
  const pages = workflowPages(workflowPaths)
  return {
    primaryItems: [
      HOME,
      ...(SHOW_PLACEHOLDERS ? PLACEHOLDERS : []),
      ...(isAdmin ? [{ ...ADMINISTRATION, to: adminPath }] : []),
      {
        ...WORKFLOW_AREA,
        to: workflowPaths.automations,
        paths: pages.map((p) => p.to),
      },
    ],
    footerItems: [MORE],
    sidebarHeading: inAdmin
      ? 'Administration'
      : inWorkflow
        ? 'Workflow'
        : 'Krify PMS',
    ...(inWorkflow && !inAdmin ? { navItems: pages } : {}),
  }
}
