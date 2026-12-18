import { useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { useCurrentUser } from '@/modules/auth/api/authQueries'
import BrandLoader from '@/shared/ui/BrandLoader'

// Leaves for the login page from an effect, so the "had a session" ref is read
// outside render. Remembers where the user was heading and whether a session
// that existed has expired (as opposed to never having signed in).
// `connectionProblem` only tells the login page why it was reached; it grants
// nothing.
function RedirectToLogin({
  loginPath,
  hadSession,
  isError = false,
  connectionProblem = false,
  intentionalSignOut = false,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => {
    if (intentionalSignOut) {
      navigate(loginPath, {
        replace: true,
        state: null,
      })
      return
    }
    navigate(loginPath, {
      replace: true,
      state: {
        from: `${location.pathname}${location.search}`,
        sessionExpired: hadSession.current && !isError,
        connectionProblem,
      },
    })
  }, [
    navigate,
    loginPath,
    hadSession,
    isError,
    connectionProblem,
    intentionalSignOut,
    location.pathname,
    location.search,
  ])
  return null
}

/**
 * Renders its children only for a signed-in user. Route protection is a user
 * experience measure only: the backend authorizes every request.
 *
 * - While the session is being checked: a spinner.
 * - No session (401): redirects to the login page, remembering where the user
 *   was heading, and telling the login page when a session that existed has
 *   expired.
 * - The check itself failed (server down, network): the children are still
 *   never rendered; the user is sent to the login page, which stays reachable
 *   and explains the connection problem with a retry. It is not a sign-out and
 *   not a session.
 */
function RequireAuth({ children, loginPath = '/login' }) {
  const { me, isLoading, isError, intentionalSignOut } = useCurrentUser()
  const hadSession = useRef(false)

  useEffect(() => {
    if (me) hadSession.current = true
    else if (intentionalSignOut) hadSession.current = false
  }, [me, intentionalSignOut])

  if (isLoading) {
    return <BrandLoader fullScreen size="lg" label="Checking your session" />
  }
  if (!me) {
    return (
      <RedirectToLogin
        loginPath={loginPath}
        hadSession={hadSession}
        isError={isError}
        connectionProblem={isError && me === undefined}
        intentionalSignOut={intentionalSignOut}
      />
    )
  }
  return children
}

export default RequireAuth
