import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createProjectGroup,
  deleteProjectGroup,
  listProjectGroups,
  moveProjectGroup,
  updateProjectGroup,
} from '@/modules/admin/api/projectGroupApi'
import {
  createStatusDefinition,
  deleteStatusDefinition,
  getStatusDefinition,
  listStatusDefinitions,
  moveStatusDefinition,
  updateStatusDefinition,
} from '@/modules/admin/api/statusDefinitionApi'
import { apiClient } from '@/shared/lib/api/apiClient'

vi.mock('@/shared/lib/api/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('projectGroupApi', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists, creates, updates (with If-Match), moves, and deletes (with moveItemsTo) groups', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        data: [{ id: 'g-1', name: 'Group 1', version: 1, sortOrder: 1024 }],
        page: { nextCursor: null, hasMore: false },
      },
    })
    const list = await listProjectGroups('p-1')
    expect(apiClient.get).toHaveBeenCalledWith('/v1/projects/p-1/groups', {
      signal: undefined,
    })
    expect(list.items).toHaveLength(1)

    apiClient.post.mockResolvedValue({
      data: { data: { id: 'g-2', name: 'Design', version: 1 } },
    })
    await createProjectGroup({ projectId: 'p-1', name: 'Design' })
    expect(apiClient.post).toHaveBeenCalledWith('/v1/projects/p-1/groups', {
      name: 'Design',
    })

    apiClient.patch.mockResolvedValue({
      data: { data: { id: 'g-2', name: 'Design v2', version: 2 } },
    })
    await updateProjectGroup({
      projectId: 'p-1',
      groupId: 'g-2',
      changes: { name: 'Design v2' },
      version: 1,
    })
    expect(apiClient.patch).toHaveBeenCalledWith(
      '/v1/projects/p-1/groups/g-2',
      { name: 'Design v2' },
      { headers: { 'If-Match': '"1"' } },
    )

    apiClient.post.mockResolvedValue({
      data: { data: { id: 'g-2', sortOrder: 512, version: 3 } },
    })
    await moveProjectGroup({
      projectId: 'p-1',
      groupId: 'g-2',
      afterId: null,
      version: 2,
    })
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/projects/p-1/groups/g-2/move',
      { afterId: null, version: 2 },
    )

    apiClient.delete.mockResolvedValue({})
    await deleteProjectGroup({
      projectId: 'p-1',
      groupId: 'g-2',
      moveItemsTo: 'g-1',
    })
    expect(apiClient.delete).toHaveBeenCalledWith(
      '/v1/projects/p-1/groups/g-2',
      { params: { moveItemsTo: 'g-1' } },
    )
  })
})

describe('statusDefinitionApi', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists, gets, creates, updates (with If-Match), moves, and deletes (with moveItemsTo) statuses', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        data: [
          {
            id: 's-1',
            projectId: 'p-1',
            name: 'To Do',
            category: 'not_started',
            color: '#8A94A6',
            version: 1,
          },
        ],
        page: { nextCursor: null, hasMore: false },
      },
    })
    const list = await listStatusDefinitions('p-1')
    expect(apiClient.get).toHaveBeenCalledWith('/v1/status-definitions', {
      params: { 'filter[projectId][eq]': 'p-1' },
      signal: undefined,
    })
    expect(apiClient.get.mock.calls[0][1].params).not.toHaveProperty('limit')
    expect(list.items).toHaveLength(1)

    apiClient.get.mockResolvedValue({
      data: { data: { id: 's-1', name: 'To Do', version: 1 } },
    })
    expect(await getStatusDefinition('s-1')).toEqual({
      id: 's-1',
      name: 'To Do',
      version: 1,
    })

    apiClient.post.mockResolvedValue({
      data: { data: { id: 's-2', name: 'QA', version: 1 } },
    })
    await createStatusDefinition({
      projectId: 'p-1',
      name: 'QA',
      category: 'in_progress',
      color: '#E67E22',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/v1/status-definitions', {
      projectId: 'p-1',
      name: 'QA',
      category: 'in_progress',
      color: '#E67E22',
      showOnBoard: true,
    })

    apiClient.patch.mockResolvedValue({
      data: { data: { id: 's-2', name: 'Testing', version: 2 } },
    })
    await updateStatusDefinition({
      id: 's-2',
      changes: { name: 'Testing' },
      version: 1,
    })
    expect(apiClient.patch).toHaveBeenCalledWith(
      '/v1/status-definitions/s-2',
      { name: 'Testing' },
      { headers: { 'If-Match': '"1"' } },
    )

    apiClient.post.mockResolvedValue({
      data: { data: { id: 's-2', sortOrder: 512, version: 3 } },
    })
    await moveStatusDefinition({ id: 's-2', afterId: null, version: 2 })
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/status-definitions/s-2/move',
      { afterId: null, version: 2 },
    )

    apiClient.delete.mockResolvedValue({})
    await deleteStatusDefinition({ id: 's-2', moveItemsTo: 's-1' })
    expect(apiClient.delete).toHaveBeenCalledWith(
      '/v1/status-definitions/s-2',
      { params: { moveItemsTo: 's-1' } },
    )
  })
})
