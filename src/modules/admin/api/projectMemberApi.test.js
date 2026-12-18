// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addProjectMember,
  changeProjectMemberRole,
  listProjectMembers,
  removeProjectMember,
} from '@/modules/admin/api/projectMemberApi'
import { apiClient } from '@/shared/lib/api/apiClient'

// The project membership calls follow the backend contract: the list needs
// filter[projectId][eq]; writes carry the role id; a role change carries the
// membership version as If-Match.
const answer = (data) => ({ data: { data, page: { nextCursor: null } } })

afterEach(() => vi.restoreAllMocks())

describe('project member API', () => {
  it('lists one project by filter[projectId][eq]', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue(answer([]))
    await listProjectMembers('p1', { limit: 25 })
    expect(get).toHaveBeenCalledWith('/v1/project-members', {
      params: { 'filter[projectId][eq]': 'p1', limit: 25 },
      signal: undefined,
    })
  })

  it('adds with the backend role id', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue(answer({}))
    await addProjectMember({ projectId: 'p1', userId: 'u1', roleId: 'r-pm' })
    expect(post).toHaveBeenCalledWith('/v1/project-members', {
      projectId: 'p1',
      userId: 'u1',
      roleId: 'r-pm',
    })
  })

  it('changes a role with If-Match and removes by id', async () => {
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue(answer({}))
    await changeProjectMemberRole({
      memberId: 'm1',
      roleId: 'r-pm',
      version: 3,
    })
    expect(patch).toHaveBeenCalledWith(
      '/v1/project-members/m1',
      { roleId: 'r-pm' },
      expect.objectContaining({
        headers: expect.objectContaining({ 'If-Match': '"3"' }),
      }),
    )
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({})
    await removeProjectMember({ memberId: 'm1' })
    expect(del).toHaveBeenCalledWith('/v1/project-members/m1')
  })
})
