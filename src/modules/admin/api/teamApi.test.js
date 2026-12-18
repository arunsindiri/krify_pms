import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addTeamMember,
  createTeam,
  deleteTeam,
  getTeam,
  getTeamSummary,
  listTeamMembers,
  listTeams,
  removeTeamMember,
  updateTeam,
} from '@/modules/admin/api/teamApi'
import { apiClient } from '@/shared/lib/api/apiClient'

vi.mock('@/shared/lib/api/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('teamApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists teams with search, leadId, cursor, and limit', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        data: [{ id: 't-1', name: 'Platform', leadId: 'u-1', version: 1 }],
        page: { nextCursor: 'c-2', hasMore: true },
      },
    })

    const result = await listTeams({
      search: 'Plat',
      leadId: 'u-1',
      cursor: 'c-1',
      limit: 25,
    })

    expect(apiClient.get).toHaveBeenCalledWith('/v1/teams', {
      params: {
        limit: 25,
        sort: 'name',
        'filter[name][contains]': 'Plat',
        'filter[leadId][eq]': 'u-1',
        cursor: 'c-1',
      },
      signal: undefined,
    })
    expect(result).toEqual({
      items: [{ id: 't-1', name: 'Platform', leadId: 'u-1', version: 1 }],
      nextCursor: 'c-2',
      hasMore: true,
    })
  })

  it('computes team summary counts from lightweight fields query', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        data: [
          { id: 't-1', leadId: 'u-1' },
          { id: 't-2', leadId: null },
        ],
        page: { nextCursor: null, hasMore: false },
      },
    })

    const summary = await getTeamSummary()
    expect(summary).toEqual({
      total: 2,
      withLead: 1,
      withoutLead: 1,
      capped: false,
    })
  })

  it('fetches, creates, updates (with If-Match), and deletes a team', async () => {
    apiClient.get.mockResolvedValue({
      data: { data: { id: 't-1', name: 'Platform', version: 2 } },
    })
    expect(await getTeam('t-1')).toEqual({
      id: 't-1',
      name: 'Platform',
      version: 2,
    })

    apiClient.post.mockResolvedValue({
      data: { data: { id: 't-2', name: 'Design', leadId: null, version: 1 } },
    })
    await createTeam({ name: 'Design', leadId: null })
    expect(apiClient.post).toHaveBeenCalledWith('/v1/teams', {
      name: 'Design',
      leadId: null,
    })

    apiClient.patch.mockResolvedValue({
      data: {
        data: { id: 't-2', name: 'Design Ops', leadId: 'u-2', version: 2 },
      },
    })
    await updateTeam({
      id: 't-2',
      name: 'Design Ops',
      leadId: 'u-2',
      version: 1,
    })
    expect(apiClient.patch).toHaveBeenCalledWith(
      '/v1/teams/t-2',
      { name: 'Design Ops', leadId: 'u-2' },
      { headers: { 'If-Match': '"1"' } },
    )

    apiClient.delete.mockResolvedValue({})
    await deleteTeam({ id: 't-2' })
    expect(apiClient.delete).toHaveBeenCalledWith('/v1/teams/t-2')
  })

  it('lists, adds, and removes team members', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        data: [{ id: 'tm-1', teamId: 't-1', userId: 'u-1' }],
        page: { nextCursor: null, hasMore: false },
      },
    })
    const members = await listTeamMembers('t-1', { limit: 25 })
    expect(apiClient.get).toHaveBeenCalledWith('/v1/teams/t-1/members', {
      params: { limit: 25 },
      signal: undefined,
    })
    expect(members.items).toHaveLength(1)

    apiClient.post.mockResolvedValue({
      data: { data: { id: 'tm-2', teamId: 't-1', userId: 'u-2' } },
    })
    await addTeamMember({ teamId: 't-1', userId: 'u-2' })
    expect(apiClient.post).toHaveBeenCalledWith('/v1/teams/t-1/members', {
      userId: 'u-2',
    })

    apiClient.delete.mockResolvedValue({})
    await removeTeamMember({ teamId: 't-1', userId: 'u-2' })
    expect(apiClient.delete).toHaveBeenCalledWith('/v1/teams/t-1/members/u-2')
  })
})
