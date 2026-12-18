import '@/modules/auth/login.css'
import {
  backgroundCurve,
  dashboardIllustration,
  dashboardIllustrationLayers,
} from '@/modules/auth/assets'
import BrandIntro from '@/modules/auth/components/BrandIntro'
import DashboardIllustration from '@/modules/auth/components/DashboardIllustration'
import FeatureHighlights from '@/modules/auth/components/FeatureHighlights'
import LoginCard from '@/modules/auth/components/LoginCard'

// Public login screen (Figma "Login", node 116:3, 1920 by 1200). It is a
// standalone route without the application shell. Inter is applied here with
// font-ui, on this page only; it is not applied globally. Geometry, type and
// colors come from the exact Figma values in login.css.
//
// Desktop (1024 px and wider) is the Figma two-column layout: a left column
// (title, illustration, highlights) and a right column with the sign-in card,
// scaled to the window. Below that the sections stack in the order intro,
// sign-in card, illustration, highlights, so signing in is never pushed below
// the marketing content; the highlights and illustration contain no interactive
// elements, so the visual order does not change the keyboard order.
//
// The page itself does no authentication: without a credential handler Google
// sign-in is shown as unavailable and the Google SDK is not even loaded.
// SignInPage supplies `onGoogleCredential`, `isSigningIn` and `errorMessage`
// from the backend sign-in; see docs/google-sign-in.md. `adminContactHref` is a pending verified destination.
/**
 * @param {object} props
 * @param {(credential: string) => void} [props.onGoogleCredential]
 * @param {boolean} [props.isSigningIn]
 * @param {string} [props.errorMessage] User-safe sign-in failure text, shown in the card.
 * @param {() => void} [props.onRetry] Shows a "Try again" action under the message (the session check failed).
 * @param {boolean} [props.isRetrying]
 * @param {string} [props.adminContactHref]
 */
function LoginPage({
  onGoogleCredential,
  isSigningIn,
  errorMessage,
  onRetry,
  isRetrying,
  adminContactHref,
}) {
  return (
    <main className="login-page">
      <div className="login-split">
        <img className="login-curve" src={backgroundCurve} alt="" />
        <div className="login-hero">
          <div className="login-intro">
            <BrandIntro />
          </div>
          <div className="login-illustration-slot">
            <DashboardIllustration
              src={dashboardIllustration}
              layers={dashboardIllustrationLayers}
            />
          </div>
          <div className="login-features-slot">
            <FeatureHighlights />
          </div>
        </div>
        <div className="login-side">
          <LoginCard
            onGoogleCredential={onGoogleCredential}
            isSigningIn={isSigningIn}
            errorMessage={errorMessage}
            onRetry={onRetry}
            isRetrying={isRetrying}
            adminContactHref={adminContactHref}
          />
        </div>
      </div>
    </main>
  )
}

export default LoginPage
