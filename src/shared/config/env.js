// The single place that reads application environment variables.
// All VITE_* values are bundled into the frontend and are PUBLIC: never put
// secrets, credentials, or tokens in them.

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL
const rawGoogleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

export const env = {
  // Empty string when VITE_API_BASE_URL is missing or blank. The app still
  // starts; the API client refuses to send requests until it is configured.
  apiBaseUrl: typeof rawApiBaseUrl === 'string' ? rawApiBaseUrl.trim() : '',

  // The Google OAuth client ID for "Sign in with Google". A client ID is a
  // public identifier (never the client secret, which must not exist in the
  // frontend). Empty string when missing or blank: the app and every route
  // still work, and Google sign-in is shown as unavailable.
  googleClientId:
    typeof rawGoogleClientId === 'string' ? rawGoogleClientId.trim() : '',
}
