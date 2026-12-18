import { useEffect, useRef } from 'react'
import { googleLogo } from '@/modules/auth/assets'
import useGoogleSignIn, {
  GOOGLE_SIGN_IN_STATUS,
} from '@/modules/auth/hooks/useGoogleSignIn'
import Spinner from '@/shared/ui/Spinner'

/**
 * "Continue with Google" (Figma node 116:231): the integration boundary for
 * Google Identity Services. The page decides whether Google sign-in is enabled
 * by passing `onCredential`; without it nothing is loaded and the control is an
 * honest unavailable button.
 *
 * - Ready: Google's own rendered button (the only supported way to start the
 *   flow; it is not overlaid, clicked synthetically or restyled). It sits in a
 *   box with the Figma button's height, so the card layout does not move.
 * - Loading the SDK, submitting, unavailable or failed: the Figma-styled
 *   control, disabled and named for its state, with a visible message when it
 *   will not become available without a reload or backend work.
 *
 * It is a module-local control rather than the shared `Button` because the
 * provider-branded design conflicts with the shared button's size and radius
 * classes. It reuses the shared `Spinner`.
 *
 * @param {object} props
 * @param {(credential: string) => void} [props.onCredential] Receives the Google ID token. Enables Google sign-in. The token must be sent to the backend and not kept.
 * @param {boolean} [props.isLoading] True while the credential is being submitted (also prevents a duplicate submission).
 */
function GoogleSignInButton({ onCredential, isLoading = false }) {
  const isEnabled = Boolean(onCredential)
  const { status, renderButton } = useGoogleSignIn({
    enabled: isEnabled,
    onCredential,
    isBusy: isLoading,
  })
  const containerRef = useRef(null)
  const showGoogleButton = status === GOOGLE_SIGN_IN_STATUS.READY && !isLoading

  useEffect(() => {
    const container = containerRef.current
    if (!showGoogleButton || !container) return undefined
    renderButton(container)
    return () => container.replaceChildren()
  }, [showGoogleButton, renderButton])

  if (showGoogleButton) {
    return <div ref={containerRef} className="login-google-official" />
  }

  const isLoadingSdk = status === GOOGLE_SIGN_IN_STATUS.LOADING
  const isBusy = isEnabled && (isLoading || isLoadingSdk)
  const hasFailed = status === GOOGLE_SIGN_IN_STATUS.FAILED

  let name
  if (isLoadingSdk && !isLoading) name = 'Continue with Google, loading'
  else if (!isEnabled || status === GOOGLE_SIGN_IN_STATUS.UNAVAILABLE) {
    name = 'Continue with Google, not available yet'
  } else if (hasFailed) name = 'Continue with Google, not available'

  return (
    <>
      <button
        type="button"
        className="login-google"
        disabled
        aria-busy={isBusy ? true : undefined}
        aria-label={name}
      >
        <span className="login-google-content" data-busy={isBusy}>
          <img className="login-google-logo" src={googleLogo} alt="" />
          Continue with Google
        </span>
        {isBusy && (
          <span className="login-google-spinner">
            <Spinner size="sm" decorative />
          </span>
        )}
      </button>
      {hasFailed ? (
        <p className="login-unavailable" role="status">
          Google sign-in could not be loaded. Reload the page to try again.
        </p>
      ) : (
        !isBusy && (
          <p className="login-unavailable">
            Google sign-in is not available yet.
          </p>
        )
      )}
    </>
  )
}

export default GoogleSignInButton
