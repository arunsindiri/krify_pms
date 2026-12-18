import { QueryClient } from '@tanstack/react-query'
import { API_ERROR_KINDS, normalizeApiError } from '@/shared/lib/api/apiError'

const MAX_QUERY_RETRIES = 1
const RETRYABLE_HTTP_STATUSES = new Set([502, 503, 504])

// Retry a failed query at most once, and only for transient failures:
// network errors, timeouts, and HTTP 502/503/504. Everything else is not
// retried: cancellations, configuration errors (such as a missing API base
// URL), other HTTP statuses (including 4xx and 429), and unexpected errors.
// Override `retry` per query when a real backend contract needs different rules.
function shouldRetryQuery(failureCount, error) {
  if (failureCount >= MAX_QUERY_RETRIES) return false

  const { kind, status } = normalizeApiError(error)
  if (kind === API_ERROR_KINDS.NETWORK || kind === API_ERROR_KINDS.TIMEOUT) {
    return true
  }
  return kind === API_ERROR_KINDS.HTTP && RETRYABLE_HTTP_STATUSES.has(status)
}

// The single shared QueryClient. Created at module level so it stays stable
// across renders. Queries and mutations can override any default.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // data stays fresh for 1 minute
      gcTime: 5 * 60 * 1000, // unused cache entries are kept for 5 minutes
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: shouldRetryQuery,
    },
    mutations: {
      // Writes are not assumed to be idempotent, so they are never retried.
      retry: false,
    },
  },
})
