import { Navigate } from 'react-router'
import { useCurrentUser } from '@/modules/auth/api/authQueries'
import { isAdmin } from '@/modules/auth/lib/roles'

/**
 * Renders its children only for an Admin. Use it inside RequireAuth (it relies
 * on the session being known). A signed-in user who is not an admin is sent to
 * `fallbackPath`. This keeps people out of screens that are not theirs; the
 * backend still authorizes every request.
 */
function RequireAdmin({ children, fallbackPath = '/' }) {
  const { me } = useCurrentUser()
  if (!me) return null
  if (!isAdmin(me)) return <Navigate to={fallbackPath} replace />
  return children
}

export default RequireAdmin
