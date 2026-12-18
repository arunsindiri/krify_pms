import { useCallback, useEffect, useRef, useState } from 'react'
import { env } from '@/shared/config/env'
import {
  connectGoogleIdentity,
  loadGoogleIdentityServices,
  readCredential,
  renderGoogleButton,
} from '@/modules/auth/lib/googleIdentityService'

export const GOOGLE_SIGN_IN_STATUS = Object.freeze({
  UNAVAILABLE: 'unavailable', // not enabled by the page, or no client ID
  LOADING: 'loading', // the SDK is loading
  READY: 'ready', // Google's button can be rendered
  FAILED: 'failed', // the SDK could not be loaded
})

/**
 * Connects a component to Google Identity Services. It does nothing (no script
 * is added, nothing is initialized) unless `enabled` is true and a client ID is
 * configured, so a page that has not enabled Google sign-in stays unchanged.
 *
 * The credential (the Google ID token) is passed to `onCredential` once and is
 * not kept: not in state, refs, storage, logs or the DOM. A second credential
 * is ignored until the caller has shown `isBusy` and then cleared it, so a
 * duplicate callback cannot submit twice. Receiving a credential is not a
 * sign-in: the backend must verify it.
 *
 * @param {object} options
 * @param {boolean} options.enabled The page has enabled Google sign-in.
 * @param {(credential: string) => void} options.onCredential
 * @param {boolean} [options.isBusy] True while the credential is being submitted.
 * @returns {{ status: string, renderButton: (element: HTMLElement) => void }} `renderButton` is for use only while `status` is `ready`.
 */
function useGoogleSignIn({ enabled, onCredential, isBusy = false }) {
  const clientId = env.googleClientId
  const isConfigured = enabled && clientId !== ''
  const [api, setApi] = useState(null)
  const [hasFailed, setHasFailed] = useState(false)
  const onCredentialRef = useRef(onCredential)
  const isLockedRef = useRef(false)
  const wasBusyRef = useRef(false)

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (isBusy) {
      wasBusyRef.current = true
      isLockedRef.current = true
    } else if (wasBusyRef.current) {
      wasBusyRef.current = false
      isLockedRef.current = false
    }
  }, [isBusy])

  useEffect(() => {
    if (!isConfigured) return undefined
    let isCurrent = true
    loadGoogleIdentityServices().then(
      (loadedApi) => {
        if (isCurrent) setApi(loadedApi)
      },
      () => {
        if (isCurrent) setHasFailed(true)
      },
    )
    return () => {
      isCurrent = false
    }
  }, [isConfigured])

  useEffect(() => {
    if (!isConfigured || !api) return undefined
    return connectGoogleIdentity(api, clientId, (response) => {
      const credential = readCredential(response)
      if (!credential || isLockedRef.current) return
      isLockedRef.current = true
      onCredentialRef.current?.(credential)
    })
  }, [api, clientId, isConfigured])

  const renderButton = useCallback(
    (element) => renderGoogleButton(api, element, element.clientWidth),
    [api],
  )

  let status = GOOGLE_SIGN_IN_STATUS.UNAVAILABLE
  if (isConfigured) {
    if (api) status = GOOGLE_SIGN_IN_STATUS.READY
    else if (hasFailed) status = GOOGLE_SIGN_IN_STATUS.FAILED
    else status = GOOGLE_SIGN_IN_STATUS.LOADING
  }
  return { status, renderButton }
}

export default useGoogleSignIn
