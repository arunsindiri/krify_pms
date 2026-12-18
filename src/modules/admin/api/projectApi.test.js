import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  PROJECT_LIST_STATUS,
  archiveProject,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  restoreProject,
  updateProject,
} from '@/modules/admin/api/projectApi'
import { apiClient } from '@/shared/lib/api/apiClient'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('projectApi', () => {
  it('lists projects with space, search, status and cursor filters', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        data: [{ id: 'p1', name: 'Portal' }],
        page: { nextCursor: null, hasMore: false },
      },
    })

    const result = await listProjects({
      spaceId: 's1',
      search: 'port',
      status: PROJECT_LIST_STATUS.ALL,
      cursor: 'c1',
      limit: 25,
    })

    expect(get).toHaveBeenCalledWith('/v1/projects', {
      params: {
        limit: 25,
        'filter[status][in]': 'draft,active,on_hold,completed,archived',
        'filter[spaceId][eq]': 's1',
        'filter[search][contains]': 'port',
        cursor: 'c1',
      },
      signal: undefined,
    })
    expect(result.items).toEqual([{ id: 'p1', name: 'Portal' }])
  })

  it('fetches a single project by id or code', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        data: {
          id: 'p1',
          code: 'CP',
          statuses: [],
          priorities: [],
          itemTypes: [],
        },
      },
    })
    const project = await getProject('CP')
    expect(get).toHaveBeenCalledWith('/v1/projects/CP', { signal: undefined })
    expect(project.code).toBe('CP')
  })

  it('creates a project with only supported fields', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { data: { id: 'p1', name: 'Portal' } },
    })
    await createProject({ spaceId: 's1', name: 'Portal', description: 'Desc' })
    expect(post).toHaveBeenCalledWith('/v1/projects', {
      spaceId: 's1',
      name: 'Portal',
      description: 'Desc',
    })
  })

  it('updates a project with If-Match version header', async () => {
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: { data: { id: 'p1', name: 'Portal v2', version: 2 } },
    })
    await updateProject({
      id: 'p1',
      changes: { name: 'Portal v2' },
      version: 1,
    })
    expect(patch).toHaveBeenCalledWith(
      '/v1/projects/p1',
      { name: 'Portal v2' },
      { headers: { 'If-Match': '"1"' } },
    )
  })

  it('archives, restores and deletes a project', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { data: { id: 'p1', status: 'archived' } },
    })
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ status: 204 })

    await archiveProject({ id: 'p1' })
    expect(post).toHaveBeenCalledWith('/v1/projects/p1/archive')

    await restoreProject({ id: 'p1' })
    expect(post).toHaveBeenCalledWith('/v1/projects/p1/restore')

    await deleteProject({ id: 'p1' })
    expect(del).toHaveBeenCalledWith('/v1/projects/p1')
  })
})
