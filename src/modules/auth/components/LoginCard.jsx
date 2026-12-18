import { ExternalLink } from 'lucide-react'
import { krifyLogoMark } from '@/modules/auth/assets'
import GoogleSignInButton from '@/modules/auth/components/GoogleSignInButton'

/**
 * The sign-in card (Figma "Authentication Card Container", node 116:207). It
 * presents the sign-in options and reports actions; it does no authentication
 * and talks to no API.
 *
 * @param {object} props
 * @param {(credential: string) => void} [props.onGoogleCredential] Enables Google sign-in and receives the Google ID token. Without it the button is shown as unavailable and nothing is loaded.
 * @param {boolean} [props.isSigningIn] True while the credential is being submitted.
 * @param {string} [props.errorMessage] User-safe sign-in failure text, announced to assistive technology.
 * @param {() => void} [props.onRetry] Adds a "Try again" button under the message (used when the session check failed).
 * @param {boolean} [props.isRetrying] True while that retry is running.
 * @param {string} [props.adminContactHref] Verified destination of the "Contact your administrator" link. Without it the text is shown as plain, unavailable text (the destination is a pending requirement).
 */
function LoginCard({
  onGoogleCredential,
  isSigningIn = false,
  errorMessage,
  onRetry,
  isRetrying = false,
  adminContactHref,
}) {
  return (
    <section aria-labelledby="login-heading" className="login-card">
      <div className="login-brand">
        <img className="login-brand-logo" src={krifyLogoMark} alt="" />
        <span aria-hidden="true" className="login-brand-rule" />
        <span className="login-brand-text">
          <span className="login-brand-name">Krify PMS</span>
          <span className="login-brand-tagline">PROJECT MANAGEMENT SYSTEM</span>
        </span>
      </div>

      <div className="login-welcome">
        <h2 id="login-heading" className="login-welcome-title">
          Welcome back!
        </h2>
        <p className="login-welcome-text">Sign in to access your workspace.</p>
      </div>

      <div className="login-google-group">
        <GoogleSignInButton
          onCredential={onGoogleCredential}
          isLoading={isSigningIn}
        />
        {errorMessage && (
          <p role="alert" className="login-error">
            {errorMessage}
          </p>
        )}
        {errorMessage && onRetry && (
          <button
            type="button"
            className="login-retry"
            onClick={onRetry}
            disabled={isRetrying}
          >
            {isRetrying ? 'Checking…' : 'Try again'}
          </button>
        )}
        <p className="login-hint">
          Use your registered organization email to sign in.
        </p>
      </div>

      <hr className="login-divider" />

      <div className="login-help">
        <p className="login-help-text">Having trouble signing in?</p>
        {adminContactHref ? (
          <a href={adminContactHref} className="login-help-link">
            Contact your administrator
            <ExternalLink aria-hidden="true" className="login-help-link-icon" />
          </a>
        ) : (
          <p className="login-help-plain">Contact your administrator</p>
        )}
      </div>
    </section>
  )
}

export default LoginCard
