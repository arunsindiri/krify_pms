import { configure, render } from '@testing-library/react'
import { Suspense } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach } from 'vitest'
import { ADMIN_PERMISSIONS, AdminPages } from '@/modules/admin'
import AdminPreviewRuntime from '@/dev/admin/AdminPreviewRuntime'
import { ADMIN_SAMPLES } from '@/dev/admin/AdminSamples'
import { apiClient } from '@/shared/lib/api/apiClient'

// Test harness for the Admin screens: AdminPages (the module's lazy entry
// point) on the contract-based fixture backend, with a log of every request.
// The first test in a file also loads the lazy AdminPages chunk.
configure({ asyncUtilTimeout: 5000 })

export const FULL = Object.values(ADMIN_PERMISSIONS)
export const calls = []

/** Records every request (config) of a test; call at the top of a test file. */
export function logRequests() {
  let interceptor
  beforeEach(() => {
    calls.length = 0
    interceptor = apiClient.interceptors.request.use((config) => {
      calls.push(config)
      return config
    })
  })
  afterEach(() => apiClient.interceptors.request.eject(interceptor))
}

// Request interceptors see the body before Axios serializes it.
export const body = (config) =>
  typeof config.data === 'string' ? JSON.parse(config.data) : config.data

/**
 * @param {string} path Route inside the Admin area ('/', '/members', '/spaces/space-0001', …).
 * @param {{ scenario?: string, permissions?: string[], userCount?: number, workspaceCount?: number, membersPerSpace?: number, samples?: boolean }} [options]
 */
export function renderAdmin(
  path,
  {
    scenario,
    permissions = FULL,
    userCount,
    workspaceCount,
    membersPerSpace,
    samples = false,
  } = {},
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AdminPreviewRuntime
        scenario={scenario}
        permissions={permissions}
        userCount={userCount}
        workspaceCount={workspaceCount}
        membersPerSpace={membersPerSpace}
      >
        <Suspense fallback={null}>
          <AdminPages samples={samples ? ADMIN_SAMPLES : undefined} />
        </Suspense>
      </AdminPreviewRuntime>
    </MemoryRouter>,
  )
}
