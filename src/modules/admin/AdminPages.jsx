import { Route, Routes } from 'react-router'
import AdminDashboardPage from '@/modules/admin/pages/DashboardPage'
import AdminMemberDetailsPage from '@/modules/admin/pages/MemberDetailsPage'
import AdminMembersPage from '@/modules/admin/pages/MembersPage'
import AdminProjectsPage from '@/modules/admin/pages/ProjectsPage'
import AdminProjectDetailsPage from '@/modules/admin/pages/ProjectDetailsPage'
import AdminSpaceDetailsPage from '@/modules/admin/pages/SpaceDetailsPage'
import AdminSpacesPage from '@/modules/admin/pages/SpacesPage'
import AdminTeamDetailsPage from '@/modules/admin/pages/TeamDetailsPage'
import AdminTeamsPage from '@/modules/admin/pages/TeamsPage'

/**
 * The Admin screens and their routes, relative to wherever they are mounted
 * (`/admin` in the application, `/__preview/admin` in the development
 * preview), so the route list exists once. This file is the module's lazy
 * entry point: the pages load only when an admin opens the area.
 *
 * `samples` (development preview only) fills sections whose backend API does
 * not exist yet: `{ dashboard, projects, member: { spaces, projects,
 * activity } }`, each a node. Production passes nothing.
 */
function AdminPages({ samples }) {
  return (
    <Routes>
      <Route
        index
        element={<AdminDashboardPage samples={samples?.dashboard} />}
      />
      <Route path="members" element={<AdminMembersPage />} />
      <Route
        path="members/:userId"
        element={<AdminMemberDetailsPage samples={samples?.member} />}
      />
      <Route path="teams" element={<AdminTeamsPage />} />
      <Route path="teams/:teamId" element={<AdminTeamDetailsPage />} />
      <Route path="spaces" element={<AdminSpacesPage />} />
      <Route path="spaces/:spaceId" element={<AdminSpaceDetailsPage />} />
      <Route
        path="projects"
        element={<AdminProjectsPage samples={samples?.projects} />}
      />
      <Route path="projects/:projectId" element={<AdminProjectDetailsPage />} />
      <Route
        path="*"
        element={<p className="p-6 font-ui text-fg-muted">Page not found.</p>}
      />
    </Routes>
  )
}

export default AdminPages
