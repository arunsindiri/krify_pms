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
} from 'lucide-react'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import { WORKSPACE_VISIT_STATE } from '@/modules/auth'

// The navigation of the one application shell, for every role. The primary rail
// lists the areas: Home, Administration for an Admin, then Automations and Workflows. The secondary sidebar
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
// Workspace automation rules, for every role. It sits below Administration in
// the rail (directly under Home for a Member).
const AUTOMATIONS = {
  id: 'automations',
  label: 'Automations',
  icon: Workflow,
  to: ROUTE_PATHS.AUTOMATIONS,
  end: true,
}
// n8n-style workflows (a canvas of connected nodes), below Automations.
const WORKFLOWS = {
  id: 'workflows',
  label: 'Workflows',
  icon: Waypoints,
  to: ROUTE_PATHS.WORKFLOWS,
  end: true,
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
 * @param {string} [args.adminPath] Where the Admin area is mounted (the development preview mounts it elsewhere).
 * @returns {{ primaryItems: object[], footerItems: object[], sidebarHeading: string }}
 */
export function buildAppNavigation({
  isAdmin,
  inAdmin,
  adminPath = ROUTE_PATHS.ADMIN,
}) {
  return {
    primaryItems: [
      HOME,
      ...(SHOW_PLACEHOLDERS ? PLACEHOLDERS : []),
      ...(isAdmin ? [{ ...ADMINISTRATION, to: adminPath }] : []),
      AUTOMATIONS,
      WORKFLOWS,
    ],
    footerItems: [MORE],
    sidebarHeading: inAdmin ? 'Administration' : 'Krify PMS',
  }
}
