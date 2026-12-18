import { useCallback, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchMe, pmsLogin, signOutRequest } from '@/modules/auth/api/authApi'
import {
  describeSignInError,
  isUnauthorizedError,
} from '@/modules/auth/lib/signInError'

// The signed-in user is server state, so TanStack Query is its single owner:
// `me` is the user and permissions when signed in, `null` when there is no
// session (a 401), and the query errors on anything else (network, 5xx), which
// is deliberately not "signed out". Nothing is copied into Redux or storage;
// the session itself is the server's HttpOnly cookie, which this code never
// reads.
export const ME_QUERY_KEY = Object.freeze(['auth', 'me'])

// Tracks query clients where the user explicitly signed out so route guards
// treat the resulting null session as a normal unauthenticated state rather
// than an expired session. Cleared as soon as a new session is established.
const intentionalSignOuts = new WeakSet()

async function loadSession(queryClient) {
  try {
    const me = await fetchMe()
    if (me) intentionalSignOuts.delete(queryClient)
    return me
  } catch (error) {
    if (isUnauthorizedError(error)) return null
    throw error
  }
}

/**
 * @returns {{ me: object | null | undefined, isLoading: boolean,
 *   isError: boolean, isFetching: boolean, intentionalSignOut: boolean,
 *   refetch: () => void }} `me` is undefined until the first
 *   answer, then the session or null.
 */
export function useCurrentUser() {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: () => loadSession(queryClient),
    // A failed check is not repeated just because another component (the guard,
    // then the login page) starts observing it; the user retries explicitly.
    retryOnMount: false,
  })
  return {
    me: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    isFetching: query.isFetching,
    intentionalSignOut: intentionalSignOuts.has(queryClient),
    refetch: query.refetch,
  }
}

/**
 * Signs in with a Google ID token. A successful backend response is what
 * establishes the session; receiving a Google credential alone does not. The
 * credential is passed through and its mutation state is reset as soon as the
 * call settles, so it does not linger in the mutation cache.
 */
export function usePmsLogin() {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = useState('')
  const mutation = useMutation({
    mutationFn: pmsLogin,
    // Drop the finished mutation (it holds the credential as its variables)
    // from the cache right away instead of after the default five minutes.
    gcTime: 0,
    onSuccess: (me) => {
      intentionalSignOuts.delete(queryClient)
      setErrorMessage('')
      queryClient.setQueryData(ME_QUERY_KEY, me)
    },
    onError: (error) => setErrorMessage(describeSignInError(error)),
    onSettled: () => mutation.reset(),
  })
  const signIn = useCallback(
    (credential) => {
      if (!mutation.isPending) mutation.mutate(credential)
    },
    [mutation],
  )
  return {
    signIn,
    isSigningIn: mutation.isPending,
    errorMessage,
    clearError: () => setErrorMessage(''),
  }
}

/**
 * Signs out on the server, then drops every other cached query. A
 * failure to reach the server leaves the user signed in (the cookie is still
 * valid), so it is reported instead of pretending to sign out; a 401 means
 * the session is already gone and counts as signed out.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = useState('')
  const finish = async () => {
    setErrorMessage('')
    // Mark as an intentional sign-out and cancel in-flight queries so pending
    // authenticated requests or /me refetches do not trigger a false expiry.
    intentionalSignOuts.add(queryClient)
    await queryClient.cancelQueries()
    // Mark the session gone first so observers of the user query update, then
    // drop every other cached query (they may hold this user's data).
    queryClient.setQueryData(ME_QUERY_KEY, null)
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0],
    })
  }
  const mutation = useMutation({
    mutationFn: signOutRequest,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ME_QUERY_KEY })
    },
    onSuccess: finish,
    onError: (error) => {
      if (isUnauthorizedError(error)) finish()
      else
        setErrorMessage(
          'Could not sign out. Check your connection and try again.',
        )
    },
  })
  return {
    signOut: () => mutation.mutate(),
    isSigningOut: mutation.isPending,
    errorMessage,
    clearError: () => setErrorMessage(''),
  }
}
