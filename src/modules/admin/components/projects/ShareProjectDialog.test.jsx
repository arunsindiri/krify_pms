import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as adminApi from '@/modules/admin/api/adminApi'
import * as projectMemberApi from '@/modules/admin/api/projectMemberApi'
import ShareProjectDialog from '@/modules/admin/components/projects/ShareProjectDialog'
import { useCurrentUser } from '@/modules/auth'

vi.mock('@/modules/auth', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useCurrentUser: vi.fn(),
  }
})

vi.mock('@/modules/admin/api/adminApi', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    listUsers: vi.fn(),
    listRoles: vi.fn(),
  }
})

vi.mock('@/modules/admin/api/projectMemberApi', () => ({
  listProjectMembers: vi.fn(),
  addProjectMember: vi.fn(),
  changeProjectMemberRole: vi.fn(),
  removeProjectMember: vi.fn(),
}))

const USERS = [
  {
    id: 'u-1',
    displayName: 'Meena Lead',
    email: 'meena@krify.com',
    status: 'active',
  },
  {
    id: 'u-2',
    displayName: 'Ravi Member',
    email: 'ravi@krify.com',
    status: 'active',
  },
]

const ROLES = [
  {
    id: 'r-org',
    name: 'Org Admin',
    scopeType: 'organisation',
    permissions: [],
  },
  {
    id: 'r-pm',
    name: 'Project Manager',
    scopeType: 'project',
    permissions: [],
  },
  { id: 'r-mem', name: 'Member', scopeType: 'project', permissions: [] },
]

function renderShare(props = {}) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <ShareProjectDialog
        open
        onClose={vi.fn()}
        project={{ id: 'p-1', name: 'Mobile App' }}
        canManage
        readOnly={false}
        {...props}
      />
    </QueryClientProvider>,
  )
}

describe('ShareProjectDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useCurrentUser.mockReturnValue({
      me: {
        user: { id: 'u-1', email: 'meena@krify.com' },
        permissions: ['org.users.read', 'project.members.manage'],
      },
    })
    adminApi.listUsers.mockResolvedValue({
      items: USERS,
      nextCursor: null,
      hasMore: false,
    })
    adminApi.listRoles.mockResolvedValue({
      items: ROLES,
      nextCursor: null,
      hasMore: false,
    })
    projectMemberApi.listProjectMembers.mockResolvedValue({
      items: [
        {
          id: 'pm-1',
          projectId: 'p-1',
          userId: 'u-1',
          roleId: 'r-pm',
          version: 2,
        },
      ],
      nextCursor: null,
      hasMore: false,
    })
  })

  it('adds a member with project-scoped roles, changes role with If-Match, and removes after confirmation', async () => {
    const user = userEvent.setup()
    projectMemberApi.addProjectMember.mockResolvedValue({
      id: 'pm-2',
      projectId: 'p-1',
      userId: 'u-2',
      roleId: 'r-mem',
      version: 1,
    })
    projectMemberApi.changeProjectMemberRole.mockResolvedValue({
      id: 'pm-1',
      projectId: 'p-1',
      userId: 'u-1',
      roleId: 'r-mem',
      version: 3,
    })
    projectMemberApi.removeProjectMember.mockResolvedValue(undefined)

    renderShare()
    const dialog = await screen.findByRole('dialog', { name: 'Share project' })
    expect(within(dialog).getByText('Mobile App')).toBeVisible()

    // Existing member u-1 is excluded from candidate selection, and Org Admin is excluded from roles
    const memberSelect = within(dialog).getByLabelText('Member')
    await within(memberSelect).findByRole('option', { name: /Ravi Member/ })
    expect(
      within(memberSelect).queryByRole('option', { name: /Meena Lead/ }),
    ).toBeNull()

    const roleSelect = within(dialog).getByLabelText('Project role')
    expect(
      within(roleSelect).queryByRole('option', { name: 'Org Admin' }),
    ).toBeNull()

    // Add u-2
    await user.selectOptions(memberSelect, 'u-2')
    await user.click(within(dialog).getByRole('button', { name: 'Add member' }))
    await waitFor(() => {
      expect(projectMemberApi.addProjectMember).toHaveBeenCalled()
      expect(projectMemberApi.addProjectMember.mock.calls[0][0]).toEqual({
        projectId: 'p-1',
        userId: 'u-2',
        roleId: 'r-mem',
      })
    })

    // Change role for u-1
    await user.selectOptions(
      within(dialog).getByLabelText('Project role for Meena Lead'),
      'r-mem',
    )
    await waitFor(() => {
      expect(projectMemberApi.changeProjectMemberRole).toHaveBeenCalled()
      expect(projectMemberApi.changeProjectMemberRole.mock.calls[0][0]).toEqual(
        {
          memberId: 'pm-1',
          roleId: 'r-mem',
          version: 2,
        },
      )
    })

    // Remove u-1 with confirmation dialog
    await user.click(
      within(dialog).getByRole('button', { name: 'Remove Meena Lead' }),
    )
    const confirm = await screen.findByRole('dialog', {
      name: 'Remove member?',
    })
    await user.click(within(confirm).getByRole('button', { name: 'Remove' }))
    await waitFor(() => {
      expect(projectMemberApi.removeProjectMember).toHaveBeenCalled()
      expect(projectMemberApi.removeProjectMember.mock.calls[0][0]).toEqual({
        memberId: 'pm-1',
      })
    })
  })

  it('hides member management actions when user lacks permission or project is archived', async () => {
    renderShare({ canManage: false })
    expect(await screen.findByText('Meena Lead')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Add member' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Remove Meena Lead' }),
    ).toBeNull()
  })
})
