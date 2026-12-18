import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import AppRoutes from '@/app/routes/AppRoutes'
import { ME_QUERY_KEY } from '@/modules/auth'
import { ME, makeQueryClient } from '@/modules/auth/testUtils'
import { apiClient } from '@/shared/lib/api/apiClient'

const REAL_PROJECT_RESPONSE = {
  id: '0195a1b2-0000-7000-8000-000000000001',
  spaceId: '0195a1b2-0000-7000-8000-000000000010',
  code: 'CP',
  name: 'Customer Portal',
  description: null,
  methodology: 'general',
  status: 'active',
  health: 'not_set',
  visibility: 'workspace',
  category: null,
  priority: null,
  ownerId: '0195a1b2-0000-7000-8000-000000000099',
  startDate: null,
  dueDate: null,
  actualStartDate: null,
  actualEndDate: null,
  archivedAt: null,
  version: 1,
  progress: 0,
  itemCount: 0,
  completedItemCount: 0,
  memberCount: 1,
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
  defaults: {
    statusId: 'st-1',
    priorityId: 'pr-1',
    itemTypeId: 'it-1',
  },
  statuses: [
    {
      id: 'st-1',
      name: 'To Do',
      category: 'not_started',
      color: '#64748b',
      sortOrder: 1,
      showOnBoard: true,
      isDefault: true,
    },
    {
      id: 'st-2',
      name: 'Done',
      category: 'completed',
      color: '#16a34a',
      sortOrder: 2,
      showOnBoard: true,
      isDefault: false,
    },
  ],
  priorities: [
    {
      id: 'pr-1',
      name: 'Normal',
      rank: 2,
      color: '#2563eb',
      isDefault: true,
    },
  ],
  itemTypes: [
    {
      id: 'it-1',
      name: 'Task',
      category: 'task',
      icon: null,
      color: null,
      isDefault: true,
    },
  ],
  groups: [],
  permissions: ['project.read', 'project.update', 'work_item.create'],
}

describe('project route with real API contract', () => {
  it('shows an error state when the backend is unreachable, with no invented data', async () => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/projects/anything']}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Could not load project' },
        { timeout: 15000 },
      ),
    ).toBeVisible()
    expect(screen.queryByText('Logo Design')).toBeNull()
  })

  it('renders an empty project from GET /v1/projects/{id}, resolves space breadcrumb, and switches views without crashing', async () => {
    const user = userEvent.setup()
    const spy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === `/v1/projects/${REAL_PROJECT_RESPONSE.id}`) {
        return Promise.resolve({ data: { data: REAL_PROJECT_RESPONSE } })
      }
      if (url === `/v1/workspaces/${REAL_PROJECT_RESPONSE.spaceId}`) {
        return Promise.resolve({
          data: {
            data: {
              id: REAL_PROJECT_RESPONSE.spaceId,
              name: 'Design',
              status: 'active',
              version: 1,
            },
          },
        })
      }
      return Promise.resolve({
        data: { data: [], page: { nextCursor: null, hasMore: false } },
      })
    })

    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter
          initialEntries={[`/projects/${REAL_PROJECT_RESPONSE.id}`]}
        >
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Customer Portal',
      }),
    ).toBeVisible()
    const spaceLink = await screen.findByRole('link', { name: 'Design' })
    expect(spaceLink).toHaveAttribute(
      'href',
      `/spaces/${REAL_PROJECT_RESPONSE.spaceId}`,
    )
    expect(
      screen.getAllByRole('button', { name: 'Add task' }).length,
    ).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Create First Task' }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Add Section' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /Filter/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sort' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Search tasks' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Options' })).toBeVisible()

    // Switch through Overview, Board, and Calendar views
    await user.click(screen.getByRole('tab', { name: 'Overview' }))
    expect(screen.getByText('Unassigned')).toBeVisible()
    expect(screen.getByText('No workload data yet')).toBeVisible()
    expect(screen.getByText('No tasks assigned yet')).toBeVisible()
    expect(screen.getByText('No upcoming due dates')).toBeVisible()
    expect(screen.queryByLabelText('Date range')).toBeNull()

    await user.click(screen.getByRole('tab', { name: 'Board' }))
    expect(screen.getByText('No tasks on the board yet')).toBeVisible()
    expect(screen.getByText('To Do')).toBeVisible()

    await user.click(screen.getByRole('tab', { name: 'Calendar' }))
    expect(screen.getByText(/No scheduled tasks yet/i)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Today' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Month' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Week' })).toBeVisible()
    expect(screen.queryByLabelText('Section')).toBeNull()
    expect(screen.queryByLabelText('Color by')).toBeNull()
    expect(screen.queryByLabelText('Completed tasks')).toBeNull()
    expect(screen.queryByLabelText('Subtasks')).toBeNull()
    expect(screen.queryByText('Unscheduled tasks')).toBeNull()
    expect(screen.queryByText('Every task has a date.')).toBeNull()

    spy.mockRestore()
  })

  it('hides creation actions on an archived read-only project', async () => {
    const spy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === `/v1/projects/${REAL_PROJECT_RESPONSE.id}`) {
        return Promise.resolve({
          data: {
            data: {
              ...REAL_PROJECT_RESPONSE,
              status: 'archived',
              archivedAt: '2026-12-14T00:00:00.000Z',
            },
          },
        })
      }
      return Promise.resolve({
        data: { data: [], page: { nextCursor: null, hasMore: false } },
      })
    })

    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter
          initialEntries={[`/projects/${REAL_PROJECT_RESPONSE.id}`]}
        >
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Customer Portal',
      }),
    ).toBeVisible()
    expect(
      screen.getAllByText(/archived and read-only/i).length,
    ).toBeGreaterThan(0)
    expect(
      screen.queryByRole('button', { name: 'Create First Task' }),
    ).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add Section' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add task' })).toBeNull()

    spy.mockRestore()
  })
})
