// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The Axios instance is replaced by one whose requests the test answers.
const request = vi.fn()
vi.mock('axios', () => ({ default: { create: () => ({ request }) } }))

const api = await import('@/modules/workflows/data/automationApi')

const answer = (data) => Promise.resolve({ data })
const fail = (status, error) =>
  Promise.reject(
    Object.assign(new Error('Request failed'), {
      response: { status, data: error ? { error } : {} },
    }),
  )

beforeEach(() => request.mockReset())

describe('automation API', () => {
  it('reads every page of workflows, without the backend issues field', async () => {
    request
      .mockReturnValueOnce(
        answer({
          data: [{ id: 'a', name: 'A', issues: { count: 0 } }],
          page: { hasMore: true, nextCursor: 'next' },
        }),
      )
      .mockReturnValueOnce(
        answer({
          data: [{ id: 'b', name: 'B', issues: { count: 1 } }],
          page: { hasMore: false, nextCursor: null },
        }),
      )
    expect(await api.listWorkflows()).toEqual([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ])
    expect(request.mock.calls[1][0].params).toEqual({
      limit: 200,
      cursor: 'next',
    })
  })

  it('sends the version it read with each change', async () => {
    request.mockReturnValueOnce(answer({ data: { id: 'a', version: 4 } }))
    await api.updateWorkflow('a', { active: true, createdBy: 'x' }, 3)
    expect(request).toHaveBeenCalledWith({
      method: 'PATCH',
      url: '/workflows/a',
      data: { active: true },
      headers: { 'If-Match': '"3"' },
    })
  })

  it('starts a run with sample data, or the data given', async () => {
    request.mockReturnValue(answer({ data: { id: 'r1', status: 'queued' } }))
    expect(await api.startRun('wf 1')).toEqual({ id: 'r1', status: 'queued' })
    expect(request.mock.calls[0][0]).toMatchObject({
      method: 'POST',
      url: '/workflows/wf%201/runs',
      data: {},
    })
    await api.startRun('wf', { task: { priority: 'Low' } })
    expect(request.mock.calls[1][0].data).toEqual({
      data: { task: { priority: 'Low' } },
    })
  })

  it('searches tasks, and answers null for a task that does not exist', async () => {
    request.mockReturnValueOnce(
      answer({ data: [{ id: 'TSK-1' }], page: { hasMore: true } }),
    )
    expect(await api.searchTasks({ search: 'play' })).toEqual({
      tasks: [{ id: 'TSK-1' }],
      hasMore: true,
    })
    expect(request.mock.calls[0][0].params).toEqual({ search: 'play' })
    request.mockReturnValueOnce(
      fail(404, { code: 'TASK_NOT_FOUND', message: 'Task not found' }),
    )
    expect(await api.findTask('You')).toBeNull()
    // an older backend without tasks is an error, not a missing task
    request.mockReturnValueOnce(
      fail(404, { code: 'NOT_FOUND', message: 'Route not found' }),
    )
    await expect(api.findTask('TSK-1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })

  it('turns backend errors into messages people can act on', async () => {
    request.mockReturnValueOnce(
      fail(409, { code: 'VERSION_CONFLICT', message: 'changed' }),
    )
    await expect(api.updateWorkflow('a', {}, 1)).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
      message: expect.stringMatching(/^Someone else changed this workflow/),
    })

    request.mockReturnValueOnce(
      fail(422, {
        code: 'WORKFLOW_HAS_ISSUES',
        message: 'Fix 1 issue before running this workflow',
      }),
    )
    await expect(api.startRun('a')).rejects.toMatchObject({
      code: 'WORKFLOW_HAS_ISSUES',
      message: 'Fix 1 issue before running this workflow',
      status: 422,
    })

    request.mockReturnValueOnce(Promise.reject(new Error('Network Error')))
    await expect(api.listProjects()).rejects.toMatchObject({
      code: 'UNAVAILABLE',
      message: expect.stringMatching(/not reachable/),
    })
  })
})
