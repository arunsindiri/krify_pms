import { Navigate, useLocation } from 'react-router'
import { useCurrentUser } from '@/modules/auth/api/authQueries'
import {
  getHomePath,
  isAdmin,
  isWorkspaceVisit,
} from '@/modules/auth/lib/roles'

/**
 * The application's "/" route: arriving as an admin lands in the admin area,
 * everyone else (and an admin who chose the workspace from the navigation, see
 * WORKSPACE_VISIT_STATE) sees the existing home page (`children`). Use inside
 * RequireAuth.
 */
function RoleHome({ children, adminPath = '/admin' }) {
  const { me } = useCurrentUser()
  const location = useLocation()
  if (!me) return null
  if (isAdmin(me) && !isWorkspaceVisit(location))
    return <Navigate to={getHomePath(me, { adminPath })} replace />
  return children
}

export default RoleHome
