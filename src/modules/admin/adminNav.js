import {
  Briefcase,
  Layers,
  LayoutDashboard,
  Users,
  UsersRound,
} from 'lucide-react'

// The Admin area's navigation (reference design: Dashboard, Members, Teams,
// Spaces, Projects). `basePath` lets the same items serve the real area
// (/admin) and the development preview (/__preview/admin). Dashboard matches
// exactly; the others stay current on their sub-routes (for example
// /admin/members/<id>).
const ADMIN_SEGMENTS = Object.freeze({
  MEMBERS: 'members',
  TEAMS: 'teams',
  SPACES: 'spaces',
  PROJECTS: 'projects',
})

export function buildAdminNav(basePath = '/admin') {
  return [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      to: basePath,
      end: true,
    },
    {
      id: 'members',
      label: 'Members',
      icon: Users,
      to: `${basePath}/${ADMIN_SEGMENTS.MEMBERS}`,
      end: false,
    },
    {
      id: 'teams',
      label: 'Teams',
      icon: UsersRound,
      to: `${basePath}/${ADMIN_SEGMENTS.TEAMS}`,
      end: false,
    },
    {
      id: 'spaces',
      label: 'Spaces',
      icon: Layers,
      to: `${basePath}/${ADMIN_SEGMENTS.SPACES}`,
      end: false,
    },
    {
      id: 'projects',
      label: 'Projects',
      icon: Briefcase,
      to: `${basePath}/${ADMIN_SEGMENTS.PROJECTS}`,
      end: false,
    },
  ]
}
