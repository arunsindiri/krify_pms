// Thin wrapper around the official Google Identity Services (GIS) SDK,
// https://accounts.google.com/gsi/client, for the "Sign in with Google"
// ID-token flow. It loads the SDK once, initializes it once per client ID,
// renders Google's own button and hands the credential to the current handler.
// It never calls One Tap (`prompt`), never enables automatic sign-in, and
// never keeps, logs or stores a credential: it only passes it on.
//
// Module-level state is deliberate and minimal: the SDK itself is a page-wide
// singleton (`window.google`), so the loader, its one initialization and the
// current credential handler are page-wide too.

export const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
export const GIS_LOAD_TIMEOUT_MS = 15000

// Google's supported width range for the rendered button, in pixels.
const MIN_BUTTON_WIDTH = 200
const MAX_BUTTON_WIDTH = 400

let pendingLoad = null // { promise, script } while the SDK is loading
let registration = null // { api, clientId } of the one initialization
let credentialHandler = null

const getIdApi = () => window.google?.accounts?.id ?? null

/**
 * Loads the SDK (once) and resolves with `google.accounts.id`. Concurrent and
 * repeated calls share one script tag; a failed load removes its tag so a later
 * call can try again. Rejects on a network or script error, on a load that does
 * not provide the API, and after a timeout.
 */
export function loadGoogleIdentityServices() {
  const loaded = getIdApi()
  if (loaded) return Promise.resolve(loaded)
  // A pending load is reused only while its script tag is still in the page.
  if (pendingLoad && document.contains(pendingLoad.script)) {
    return pendingLoad.promise
  }

  const existing = document.querySelector(`script[src="${GIS_SCRIPT_URL}"]`)
  const script = existing ?? document.createElement('script')

  const promise = new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer)
      if (pendingLoad?.script === script) pendingLoad = null
    }
    const fail = (message) => {
      finish()
      script.remove()
      reject(new Error(message))
    }
    const timer = setTimeout(
      () => fail('Google Identity Services timed out.'),
      GIS_LOAD_TIMEOUT_MS,
    )
    script.addEventListener(
      'load',
      () => {
        const api = getIdApi()
        if (api) {
          finish()
          resolve(api)
        } else {
          fail('Google Identity Services loaded without its API.')
        }
      },
      { once: true },
    )
    script.addEventListener(
      'error',
      () => fail('Google Identity Services failed to load.'),
      { once: true },
    )
  })

  pendingLoad = { promise, script }
  if (!existing) {
    script.src = GIS_SCRIPT_URL
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  }
  return promise
}

/**
 * Initializes GIS for `clientId` (once per SDK instance and client ID) and
 * makes `onResponse` the receiver of Google's credential responses. Returns a
 * cleanup that detaches the receiver, so a late callback after unmount is
 * ignored. GIS warns when `initialize` is called repeatedly, which React
 * StrictMode would otherwise cause.
 */
export function connectGoogleIdentity(api, clientId, onResponse) {
  if (registration?.api !== api || registration.clientId !== clientId) {
    api.initialize({
      client_id: clientId,
      callback: (response) => credentialHandler?.(response),
      auto_select: false,
    })
    registration = { api, clientId }
  }
  credentialHandler = onResponse
  return () => {
    if (credentialHandler === onResponse) credentialHandler = null
  }
}

/** Returns the ID token of a GIS response, or null when it has none. */
export function readCredential(response) {
  const credential = response?.credential
  return typeof credential === 'string' && credential !== '' ? credential : null
}

/**
 * Renders Google's own button into `element` using only supported options.
 * Google fixes the button's height (40 px for "large") and caps its width at
 * 400 px, so it cannot match the Figma button exactly.
 */
export function renderGoogleButton(api, element, availableWidth) {
  const width = Math.min(
    MAX_BUTTON_WIDTH,
    Math.max(MIN_BUTTON_WIDTH, Math.round(availableWidth) || MAX_BUTTON_WIDTH),
  )
  api.renderButton(element, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'center',
    width,
  })
}
