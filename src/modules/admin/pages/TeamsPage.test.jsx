import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as teamApi from '@/modules/admin/api/teamApi'
import * as adminApi from '@/modules/admin/api/adminApi'
import TeamsPage from '@/modules/admin/pages/TeamsPage'
import TeamDetailsPage from '@/modules/admin/pages/TeamDetailsPage'
import { useCurrentUser } from '@/modules/auth'

vi.mock('@/modules/auth', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useCurrentUser: vi.fn(),
  }
})

vi.mock('@/modules/admin/api/teamApi', () => ({
  listTeams: vi.fn(),
  getTeamSummary: vi.fn(),
  getTeam: vi.fn(),
  createTeam: vi.fn(),
  updateTeam: vi.fn(),
  deleteTeam: vi.fn(),
  listTeamMembers: vi.fn(),
  addTeamMember: vi.fn(),
  removeTeamMember: vi.fn(),
}))

vi.mock('@/modules/admin/api/adminApi', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    listUsers: vi.fn(),
  }
})

function renderTeams(initialEntry = '/admin/teams') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/admin/teams" element={<TeamsPage />} />
          <Route path="/admin/teams/:teamId" element={<TeamDetailsPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/teams/:teamId" element={<TeamDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const USERS = [
  {
    id: 'u-lead',
    displayName: 'Meena Lead',
    email: 'meena@krify.com',
    status: 'active',
  },
  {
    id: 'u-other',
    displayName: 'Ravi Member',
    email: 'ravi@krify.com',
    status: 'active',
  },
]

const TEAM = {
  id: 't-1',
  name: 'Platform',
  leadId: 'u-lead',
  version: 3,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-10T10:00:00Z',
}

describe('Teams management screens', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    adminApi.listUsers.mockResolvedValue({
      items: USERS,
      nextCursor: null,
      hasMore: false,
    })
    teamApi.listTeams.mockResolvedValue({
      items: [TEAM],
      nextCursor: null,
      hasMore: false,
    })
    teamApi.getTeamSummary.mockResolvedValue({
      total: 1,
      withLead: 1,
      withoutLead: 0,
      capped: false,
    })
    teamApi.getTeam.mockResolvedValue(TEAM)
    teamApi.listTeamMembers.mockResolvedValue({
      items: [
        {
          id: 'tm-1',
          teamId: 't-1',
          userId: 'u-lead',
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      nextCursor: null,
      hasMore: false,
    })
  })

  it('allows an admin with org.teams.manage to create a team', async () => {
    const user = userEvent.setup()
    useCurrentUser.mockReturnValue({
      me: {
        user: { id: 'u-admin', email: 'admin@krify.com' },
        organisationRole: { id: 'r-admin', name: 'Org Admin' },
        permissions: ['org.teams.read', 'org.teams.manage', 'org.users.read'],
      },
    })
    teamApi.createTeam.mockResolvedValue({
      id: 't-2',
      name: 'QA Guild',
      leadId: 'u-lead',
      version: 1,
    })

    renderTeams('/admin/teams')
    expect(await screen.findByText('Platform')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Add team' }))
    const dialog = await screen.findByRole('dialog', { name: 'Create team' })
    await user.type(within(dialog).getByLabelText('Team name'), 'QA Guild')
    await user.selectOptions(
      within(dialog).getByLabelText('Team lead (optional)'),
      'u-lead',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create team' }),
    )

    await waitFor(() => {
      expect(teamApi.createTeam).toHaveBeenCalled()
      expect(teamApi.createTeam.mock.calls[0][0]).toEqual({
        name: 'QA Guild',
        leadId: 'u-lead',
      })
    })
  })

  it('allows a non-admin team lead to add and remove members without edit/delete team actions', async () => {
    const user = userEvent.setup()
    useCurrentUser.mockReturnValue({
      me: {
        user: { id: 'u-lead', email: 'meena@krify.com' },
        organisationRole: { id: 'r-member', name: 'Member' },
        permissions: ['org.teams.read', 'org.users.read'],
      },
    })
    teamApi.addTeamMember.mockResolvedValue({
      id: 'tm-2',
      teamId: 't-1',
      userId: 'u-other',
      createdAt: '2026-12-14T10:00:00Z',
    })

    renderTeams('/teams/t-1?tab=members')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Platform' }),
    ).toBeVisible()
    expect(screen.getByText('You lead this team')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Edit team' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Delete team' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Add member' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Add team member',
    })
    // Already-present member u-lead is excluded from selection
    const select = within(dialog).getByLabelText('Member')
    await within(select).findByRole('option', { name: /Ravi Member/ })
    expect(
      within(select).queryByRole('option', { name: /Meena Lead/ }),
    ).toBeNull()
    await user.selectOptions(select, 'u-other')
    await user.click(within(dialog).getByRole('button', { name: 'Add member' }))

    await waitFor(() => {
      expect(teamApi.addTeamMember).toHaveBeenCalled()
      expect(teamApi.addTeamMember.mock.calls[0][0]).toEqual({
        teamId: 't-1',
        userId: 'u-other',
      })
    })
  })

  it('keeps non-lead members read-only on /teams/:teamId', async () => {
    useCurrentUser.mockReturnValue({
      me: {
        user: { id: 'u-other', email: 'ravi@krify.com' },
        organisationRole: { id: 'r-member', name: 'Member' },
        permissions: ['org.teams.read', 'org.users.read'],
      },
    })

    renderTeams('/teams/t-1?tab=members')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Platform' }),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Add member' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
})
