# Google Sign-In (frontend integration)

Phase 1.2. The **frontend side** of "Sign in with Google" using the official Google Identity Services (GIS) SDK. The login route now calls the backend (see [Backend sign-in](#backend-sign-in)); the Google ID token is only a claim, and the application session exists only once the backend accepts it.

## What is implemented

| Part                                | Location                                             | Responsibility                                                                                                                                       |
| ----------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `env.googleClientId`                | `src/shared/config/env.js`                           | Reads `VITE_GOOGLE_CLIENT_ID` (trimmed; empty when missing). Missing configuration never throws and never affects other routes.                      |
| `googleIdentityService`             | `src/modules/auth/lib/googleIdentityService.js`      | Loads `https://accounts.google.com/gsi/client` once, initializes it once per client ID, renders Google's button, delivers responses to one receiver. |
| `useGoogleSignIn`                   | `src/modules/auth/hooks/useGoogleSignIn.js`          | React lifecycle: status (`unavailable`, `loading`, `ready`, `failed`), callback wiring, duplicate-credential lock, cleanup.                          |
| `GoogleSignInButton` (the boundary) | `src/modules/auth/components/GoogleSignInButton.jsx` | Renders Google's button when ready; otherwise the Figma-styled control, disabled and named for its state, with a message when needed.                |
| `LoginCard`, `LoginPage`            | `src/modules/auth/`                                  | Pass `onGoogleCredential` and `isSigningIn` through. By default neither is passed, so nothing is loaded.                                             |

No npm dependency was added; the SDK is loaded from Google at run time. No One Tap (`prompt`), no automatic sign-in (`auto_select: false`), no OAuth access-token flow.

## Google Cloud configuration (to be done by the project owner)

1. In Google Cloud Console, select or create the project, and configure the **OAuth consent screen** (internal or external as decided; for an organization-only tool, "Internal" with the Workspace domain).
2. Create an **OAuth client ID** of type **Web application**.
3. **Authorized JavaScript origins** (exact scheme, host and port, no path, no trailing slash): every origin that serves the app, for example the local development origin `http://localhost:5173` and the production and staging origins. A missing origin makes Google show an origin error. **Authorized redirect URIs are not needed**: the button uses the popup and credential-callback flow.
4. Copy the **client ID** (not the client secret) to `VITE_GOOGLE_CLIENT_ID` in `.env.local` (and in the deployment's build environment). Restart the dev server after changing it.
5. The **client secret must never be put in the frontend**, in `.env.example` or in any `VITE_*` variable. The backend needs the client ID (not the secret) to verify the ID token's audience.
6. Hosting: if the app is served with a `Cross-Origin-Opener-Policy` header, it must be `same-origin-allow-popups` (not `same-origin`), or the Google popup cannot return the credential. If a Content-Security-Policy is added, it must allow `https://accounts.google.com/gsi/` for scripts, frames and styles, and `connect-src`/`frame-src` for `https://accounts.google.com`.

## SDK lifecycle

- **Enabling:** the page passes `onGoogleCredential` to `LoginPage` (through `LoginCard` to `GoogleSignInButton`). Without it nothing is loaded and no script is added.
- **Missing client ID:** the control stays an unavailable button with the usual message; nothing is loaded.
- **Loading:** one `<script>` tag, shared by every caller and by React StrictMode's double effect; an existing tag in the page is adopted. While loading, the control is disabled with a busy state. A script error, a load that does not provide the API, or a 15-second timeout ends in the **failed** state ("Google sign-in could not be loaded. Reload the page to try again."), the tag is removed and a later mount can try again.
- **Initializing:** `google.accounts.id.initialize` runs once per SDK instance and client ID (GIS warns about repeated calls), with a callback that forwards to whichever component is mounted now.
- **Rendering:** `renderButton` draws Google's own button into a box that has the Figma button's height, so the card layout does not move. It is cleared on unmount.
- **Unmounting:** the receiver is detached, so a late callback is ignored; pending loads that finish after unmount do not set state.
- **Submitting:** `isSigningIn` replaces Google's button with the disabled busy control. A second credential (duplicate callback) is ignored until the caller has shown `isSigningIn` and then cleared it. The caller must reflect the submission in `isSigningIn`.

## Credential handling (security)

- The callback receives only the string `response.credential`; nothing else from the response is passed on.
- The credential is **not logged, not stored** (no localStorage, sessionStorage, IndexedDB, cookie, Redux, query cache) and not put in the DOM or in component state or refs. It exists only as the argument of the handler.
- Receiving or decoding a token is **not** a PMS sign-in. The frontend does not trust claims in it (name, email, domain). The backend must verify the signature, issuer, audience (the client ID), expiry and, where required, the hosted domain, and then authorize the user.
- No fake session or user is created. The backend stays authoritative for authentication and authorization.

> **Status: live validation pending.** The sign-in is implemented against the backend's actual source (contract below) and verified only with contract-based automated tests (mocked responses, test environment only). It has not been run end to end against a live backend: that waits for the backend team's deployed API domain. Use the live testing checklist in the development guide when it is available. Nothing in production code mocks or bypasses authentication; the development previews (`/__preview/*`) exist only under `vite`.

## Backend sign-in

Contract (read from the backend's identity module, the source of truth):

| Item         | Value                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign in      | `POST /api/v1/auth/pms-login`, body `{ "idToken": "<Google credential>" }`, strict (no other fields). Public route, rate-limited per IP.                                                                                                                                                      |
| Success      | `200 { "data": { user, organisation, organisationRole, permissions } }` and the `krify_session` cookie (HttpOnly, SameSite=Lax, Secure on https).                                                                                                                                             |
| Current user | `GET /api/v1/me`, the same body, or `401`.                                                                                                                                                                                                                                                    |
| Sign out     | `POST /api/v1/auth/sign-out` -> `204`, clears the cookie (also `sign-out-all`).                                                                                                                                                                                                               |
| Errors       | `{ "error": { "code", "message", "requestId", "details?" } }`: `400 VALIDATION_ERROR`, `401 INVALID_ID_TOKEN`, `403 DOMAIN_NOT_ALLOWED / EMAIL_NOT_VERIFIED / USER_DEACTIVATED / CSRF_REJECTED`, `409 IDENTITY_CONFLICT`, `429 RATE_LIMITED`, `503 OIDC_NOT_CONFIGURED / GOOGLE_UNAVAILABLE`. |
| Session      | Server-side cookie session, no JWT and no refresh token: idle expiry (`SESSION_IDLE_MINUTES`, default 480) and absolute expiry (`SESSION_ABSOLUTE_HOURS`, default 168); an expired session is a `401`.                                                                                        |
| CSRF / CORS  | No CSRF token; state-changing requests must carry an allowed `Origin` (`APP_BASE_URL` or `CORS_ORIGINS`, default `http://localhost:5173`).                                                                                                                                                    |
| Audience     | The backend accepts ID tokens whose audience is its `GOOGLE_OIDC_CLIENT_ID` (or `GOOGLE_OIDC_CLIENT_IDS`); it must equal this app's `VITE_GOOGLE_CLIENT_ID`. Accounts must be verified and in the allowed Workspace domain.                                                                   |

Frontend (module `src/modules/auth`):

- `api/authApi.js`: the three calls on the shared Axios client (base `/api`, version in the path).
- `api/authQueries.js`: `useCurrentUser` (TanStack Query, key `['auth','me']`: the user, `null` on 401, an error otherwise), `usePmsLogin`, `useSignOut`.
- `pages/SignInPage.jsx`: the existing login page wired to the above; redirects an already signed-in user, following only same-app return paths.
- `components/RequireAuth.jsx` (used by `app/layouts/AuthenticatedLayout.jsx`): spinner while checking, redirect to `/login` on 401 (with "session expired" if a session existed), an error with retry if the check fails.
- `lib/signInError.js`: user-safe text per backend error code and failure kind; the backend's own message is never shown.

Session handling: the session is the server's HttpOnly cookie, which the frontend never reads. With a relative `VITE_API_BASE_URL` (`/api`: the Vite proxy in development, a same-origin reverse proxy in production) the browser talks to its own origin and cookies flow normally. With an absolute `VITE_API_BASE_URL` (a separately deployed backend, for example `https://<backend-domain>/api`) the shared client enables `withCredentials` automatically; this additionally requires the frontend origin in the backend's `CORS_ORIGINS`/`APP_BASE_URL` (the backend allows credentials for those origins) and the two to be same-site, because the cookie is `SameSite=Lax`. The signed-in user is server state owned by TanStack Query only (not copied to Redux); nothing is written to localStorage or sessionStorage, and the Google credential is passed once to the backend and dropped (the mutation is garbage-collected as soon as it settles). Sign-out revokes the session on the server and then removes every other cached query; a failed sign-out leaves the user signed in and says so. A production deployment needs either a same-origin reverse proxy for `/api` or an absolute base URL as above; see the development guide.

Local setup: `.env.local` needs `VITE_API_BASE_URL=/api`, `API_PROXY_TARGET=http://localhost:3000` (the backend's default port) and `VITE_GOOGLE_CLIENT_ID`; restart or let Vite reload after changing it.

## Earlier plan (historical)

1. `src/modules/auth/api/authApi.js`: `signInWithGoogle(credential)` using the shared `apiClient`. **Endpoint, request field and response shape are pending**; none are assumed.
2. `src/modules/auth/hooks/useGoogleSignInMutation.js`: a TanStack Query `useMutation` around it with `retry: false` (the app default for mutations; keep it explicit), and `reset()` in `onSettled` so the credential does not stay in the mutation's `variables`.
3. The login screen composes them: `onGoogleCredential={(credential) => mutate(credential)}` and `isSigningIn={isPending}`; errors use the existing `normalizeApiError`.
4. Session: depends on the contract. If the backend sets an httpOnly session cookie, the client needs `withCredentials` on the API client and no token storage; if it returns a token, the storage decision is a separate security review (avoid `localStorage`). Either way a session query (current user) feeds route guards and the post-login redirect, with the query cache cleared on sign-out.
5. Route guards and redirects are UX only; the backend decides access.

## Backend dependencies

- The authentication endpoint that accepts the Google ID token, and the full request and response contract (including error cases, for example an unauthorized or unregistered email).
- How the session is established and how the client learns who is signed in; sign-out.
- CORS and cookie settings for the frontend origins if cookies are used.
- The Google client ID the backend uses to verify the token's audience (the same one configured here).

## Visual differences from the approved Figma design

Google's button cannot be restyled beyond the supported options, so when the flow is enabled the sign-in control **will differ** from Figma (not yet visible in production: the flow is off):

- Height: Google's "large" button is **40 px**; Figma's is 64.16 px. It is centered in a box of the Figma height, so the card layout does not change.
- Width: capped at **400 px** (Figma 430 px).
- Typography and radius: Google's own (Roboto, about 14 px, medium weight; the outline theme's 4 px "rectangular" corners), not Inter at 18.75 px with a 14 px radius.
- The Google mark and the label text are Google's and follow its branding rules.
- Wording: Google renders "Continue with Google" (`text: 'continue_with'`) in the user's browser locale.

These are unavoidable with the official button. The approved Login page is unchanged until you approve how the enabled state should look.

## Testing

Automated tests mock `window.google` and the script events; no real credential or network call is used. They cover a missing client ID, SDK load success, error, missing API and timeout, duplicate script prevention, StrictMode, unmount cleanup, callback handling, duplicate-credential prevention, busy and failed states, and that the credential is not stored or rendered. **Live check (Phase 1.3, development only):** with the real client ID and the authorized origin `http://localhost:5173`, a development-only harness (removed afterwards, never committed) mounted the real `GoogleSignInButton`; the project owner clicked Google's button and chose their account. The SDK loaded and initialized once, the callback fired, a string credential with three segments was received, and its audience matched the configured client ID. The audience comparison is a client-side diagnostic only, **not** token validation. The token was never displayed, logged or stored, and no backend request or session was made. The browser console showed Google's popup message "Cross-Origin-Opener-Policy policy would block the window.postMessage call"; it comes from Google's own popup window, did not prevent the callback, and needs no change here (see the COOP note under Google Cloud configuration).

## Role-based landing and the Admin area

The backend's `/me` body (and the sign-in response) carries `organisationRole: { id, name } | null` and `permissions`. The roles defined by the backend's access catalogue are Org Admin, Member, Viewer and Guest at organisation scope; **Org Admin is the only role that opens the Admin area** (there is no "Super Admin" role in the backend, so none is recognized). `src/modules/auth/lib/roles.js` names it in one place (`ADMIN_ROLE_NAMES`) and decides where to land:

- After sign-in, an Org Admin goes to `/admin` (the Admin Dashboard); everyone else goes to the existing home. A remembered same-app destination is honoured, except the generic `/` and, for a non-admin, any `/admin` path.
- `/` redirects an admin to `/admin`; `/admin/*` is behind `RequireAuth` and `RequireAdmin` (a signed-in non-admin returns to `/`, a signed-out visitor goes to `/login`). This is navigation, not security: the backend authorizes every request.
- The header shows the user's name and the role exactly as the backend reports it.
- Admin navigation: Dashboard (`/admin`), Members, Spaces, Projects (`/admin/members|spaces|projects`) with active highlighting. The pages are placeholders until each screen is designed.
- Development review without a backend: `/__preview/admin`.
