import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useCurrentUser, usePmsLogin } from '@/modules/auth/api/authQueries'
import { resolveLandingPath } from '@/modules/auth/lib/roles'
import LoginPage from '@/modules/auth/pages/LoginPage'

const SESSION_EXPIRED_MESSAGE =
  'Your session has expired. Please sign in again.'
const CONNECTION_MESSAGE =
  'We cannot reach the server right now, so we cannot check your session. Check your connection and try again.'

/**
 * The login route: the existing Figma login page wired to the backend. Google
 * gives a credential; the application session exists only once the backend
 * accepts it. A user who already has a session is sent on to the application.
 */
function SignInPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { me, isError, isFetching, refetch } = useCurrentUser()
  const { signIn, isSigningIn, errorMessage } = usePmsLogin()
  const [expiredBanner] = useState(() =>
    Boolean(location.state?.sessionExpired),
  )

  // Consume the transient sessionExpired flag from history state so it does
  // not persist across a manual browser refresh on /login.
  useEffect(() => {
    if (location.state?.sessionExpired) {
      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: location.state.from ? { from: location.state.from } : null,
      })
    }
  }, [
    location.pathname,
    location.search,
    location.state?.from,
    location.state?.sessionExpired,
    navigate,
  ])

  // After sign-in (or when a session already exists) go to the role's own area:
  // admins to the admin dashboard, everyone else to the existing home. A
  // remembered same-app destination is honoured where the role allows it.
  if (me) {
    return (
      <Navigate to={resolveLandingPath(me, location.state?.from)} replace />
    )
  }

  // The session check failed (server down, network): this page stays usable,
  // says why, and offers a retry. Nothing here treats the failure as a session.
  const connectionProblem = isError && me === undefined
  let message = errorMessage
  if (!message && expiredBanner) {
    message = SESSION_EXPIRED_MESSAGE
  }
  if (!message && connectionProblem) message = CONNECTION_MESSAGE
  return (
    <LoginPage
      onGoogleCredential={signIn}
      isSigningIn={isSigningIn}
      errorMessage={message}
      onRetry={connectionProblem ? () => refetch() : undefined}
      isRetrying={isFetching}
    />
  )
}

export default SignInPage
