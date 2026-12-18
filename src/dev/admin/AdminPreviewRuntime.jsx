import { useLayoutEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useCurrentUser } from '@/modules/auth'
import { createFixtureBackend } from '@/dev/admin/fixtureBackend'
import { apiClient } from '@/shared/lib/api/apiClient'
import Spinner from '@/shared/ui/Spinner'

// Development-only. Gives the real Admin screens an isolated query cache and
// the contract-based fixture backend as the Axios adapter. The previewed user's
// permissions come from the fixture's `GET /me` answer, exactly as in the
// application, so no screen has a permission override. No session or sign-in is
// involved, and the real /admin routes still require both.
function Gate({ children }) {
  const { me, isError } = useCurrentUser()
  if (me === undefined && !isError) return <Spinner label="Loading preview" />
  return children
}

export default function AdminPreviewRuntime({
  scenario = 'default',
  permissions,
  userCount,
  workspaceCount,
  membersPerSpace,
  children,
}) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )
  // Layout effects of a parent run before its children's effects, so the
  // adapter is in place before any query starts.
  useLayoutEffect(() => {
    const previous = {
      adapter: apiClient.defaults.adapter,
      baseURL: apiClient.defaults.baseURL,
    }
    apiClient.defaults.adapter = createFixtureBackend({
      scenario,
      permissions,
      userCount,
      workspaceCount,
      membersPerSpace,
    })
    apiClient.defaults.baseURL ||= '/preview-api'
    return () => {
      apiClient.defaults.adapter = previous.adapter
      apiClient.defaults.baseURL = previous.baseURL
      queryClient.clear()
    }
  }, [
    scenario,
    permissions,
    userCount,
    workspaceCount,
    membersPerSpace,
    queryClient,
  ])
  return (
    <QueryClientProvider client={queryClient}>
      <Gate>{children}</Gate>
    </QueryClientProvider>
  )
}
