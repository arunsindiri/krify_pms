import { renderHook, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '@/modules/admin/api/workspaceApi'
import { useUserSpaces } from '@/modules/admin/api/workspaceQueries'
import { makeQueryClient } from '@/modules/auth/testUtils'

vi.mock('@/modules/admin/api/workspaceApi', async (importOriginal) => ({
  ...(await importOriginal()),
  listWorkspaces: vi.fn(),
  listSpaceMembers: vi.fn(),
}))

const spaces = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i}`, name: `Space ${i}` }))
const render = (props = {}) => {
  const client = makeQueryClient()
  return renderHook(() => useUserSpaces('u1', props), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
}

beforeEach(() => vi.resetAllMocks())

describe('useUserSpaces', () => {
  it('is lazy: nothing is requested until enabled', () => {
    render({ enabled: false })
    expect(api.listWorkspaces).not.toHaveBeenCalled()
  })

  it('finds the memberships, limits concurrency, and reports a complete result', async () => {
    api.listWorkspaces.mockResolvedValue({
      items: spaces(12),
      nextCursor: null,
    })
    let running = 0
    let peak = 0
    api.listSpaceMembers.mockImplementation(async (spaceId) => {
      running++
      peak = Math.max(peak, running)
      await new Promise((r) => setTimeout(r, 2))
      running--
      return {
        items:
          spaceId === 's3' ? [{ id: 'm3', roleId: 'r-pm', userId: 'u1' }] : [],
      }
    })
    const { result } = render()
    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(peak).toBeLessThanOrEqual(5)
    expect(api.listSpaceMembers).toHaveBeenCalledTimes(12)
    expect(api.listSpaceMembers.mock.calls[0][1]).toMatchObject({
      userId: 'u1',
    })
    expect(result.current.data.memberships).toHaveLength(1)
    expect(result.current.data.memberships[0].membership.roleId).toBe('r-pm')
    expect(result.current.data.complete).toBe(true)
  })

  it('never presents a partial result as complete: failed spaces are listed', async () => {
    api.listWorkspaces.mockResolvedValue({ items: spaces(3), nextCursor: null })
    api.listSpaceMembers.mockImplementation(async (spaceId) => {
      if (spaceId === 's1') throw new Error('403')
      return { items: [] }
    })
    const { result } = render()
    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(result.current.data.complete).toBe(false)
    expect(result.current.data.failed.map((s) => s.name)).toEqual(['Space 1'])
  })

  it('flags a truncated result when there are more workspaces than it will check', async () => {
    api.listWorkspaces.mockResolvedValue({
      items: spaces(200),
      nextCursor: 'more',
    })
    api.listSpaceMembers.mockResolvedValue({ items: [] })
    const { result } = render()
    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(api.listWorkspaces).toHaveBeenCalledTimes(2) // 400 workspaces, then it stops
    expect(result.current.data.truncated).toBe(true)
    expect(result.current.data.complete).toBe(false)
  })

  it('passes the abort signal to every request so leaving the tab cancels them', async () => {
    api.listWorkspaces.mockResolvedValue({ items: spaces(2), nextCursor: null })
    api.listSpaceMembers.mockResolvedValue({ items: [] })
    const { result } = render()
    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(api.listWorkspaces.mock.calls[0][1]).toBeInstanceOf(AbortSignal)
    expect(api.listSpaceMembers.mock.calls[0][2]).toBeInstanceOf(AbortSignal)
  })
})
