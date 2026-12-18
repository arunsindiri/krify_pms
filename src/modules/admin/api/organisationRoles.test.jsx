import { renderHook, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { useOrganisationRoles } from '@/modules/admin/api/adminQueries'
import { makeQueryClient } from '@/modules/auth/testUtils'

// GET /roles returns the whole catalogue: the same names exist in the
// organisation, space and project scopes (for example three "Member" roles).
// The backend rejects a role of another scope (422 ROLE_SCOPE_MISMATCH), so the
// organisation dropdowns offer the organisation-scope roles only, by id.
vi.mock('@/modules/admin/api/adminApi', async (importOriginal) => ({
  ...(await importOriginal()),
  listRoles: vi.fn(async () => ({
    items: [
      { id: 'o-admin', name: 'Org Admin', scopeType: 'organisation' },
      { id: 'o-member', name: 'Member', scopeType: 'organisation' },
      { id: 'o-viewer', name: 'Viewer', scopeType: 'organisation' },
      { id: 'o-guest', name: 'Guest', scopeType: 'organisation' },
      { id: 's-member', name: 'Member', scopeType: 'space' },
      { id: 's-manager', name: 'Project Manager', scopeType: 'space' },
      { id: 'p-member', name: 'Member', scopeType: 'project' },
    ],
  })),
}))

describe('useOrganisationRoles', () => {
  it('offers only organisation-scope roles, keeping each role id', async () => {
    const client = makeQueryClient()
    const { result } = renderHook(() => useOrganisationRoles(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    })
    await waitFor(() => expect(result.current.roles.length).toBeGreaterThan(0))
    expect(result.current.roles.map((r) => r.id)).toEqual([
      'o-admin',
      'o-member',
      'o-viewer',
      'o-guest',
    ])
  })
})
