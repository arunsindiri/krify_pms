import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ADMIN_PERMISSIONS as P } from '@/modules/admin'
import {
  body,
  calls,
  logRequests,
  renderAdmin as renderPage,
} from '@/dev/admin/adminTestHarness'

// The Admin screens (AdminPages, the module's lazy entry point) run their real
// API layer and hooks against the contract-based fixture backend (an Axios
// adapter installed by AdminPreviewRuntime). The previewed user's permissions
// come from the fixture's GET /me answer, as in the application. These tests
// cover request shapes, paging, versioning and error codes of the contract.
logRequests()

const DASHBOARD = '/'
const MEMBERS = '/members'
const PROJECTS = '/projects'
const DETAILS = '/members/user-0001'

const grid = () => screen.findByRole('grid', { name: 'Members' })

describe('Members', () => {
  it('lists one server page of members with their role and status', async () => {
    renderPage(MEMBERS)
    await grid()
    await waitFor(() =>
      expect(screen.getAllByRole('row').length).toBeGreaterThan(40),
    )
    const first = screen.getAllByRole('row')[1]
    expect(within(first).getByText(/Active|Invited|Deactivated/)).toBeVisible()
    const list = calls.find((c) => c.url === '/v1/users' && c.params.sort)
    expect(list.params).toMatchObject({ limit: 50, sort: 'displayName' })
    expect(list.params.cursor).toBeUndefined()
    // only one page was fetched: 50 of the 62 users, not all of them
    expect(screen.getAllByRole('row')).toHaveLength(51) // header + 50
    // role lookup is requested for exactly the listed users
    expect(
      calls
        .find((c) => c.url === '/v1/organisation-members')
        .params['filter[userId][in]'].split(','),
    ).toHaveLength(50)
  })

  it('pages with Previous and Next along the backend cursors, with honest counts', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS)
    await grid()
    expect(await screen.findByText('Showing 1 – 50 members')).toBeVisible() // no total yet
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(
      await screen.findByText('Showing 51 – 62 of 62 members'),
    ).toBeVisible()
    expect(
      calls.filter((c) => c.url === '/v1/users' && c.params.sort).at(-1).params
        .cursor,
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(13))
    await user.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(await screen.findByText('Showing 1 – 50 members')).toBeVisible()
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(51))
  })

  it('changes the page size on the server and returns to the first page', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS)
    await grid()
    await user.click(await screen.findByRole('button', { name: 'Next page' }))
    await screen.findByText('Showing 51 – 62 of 62 members')
    await user.selectOptions(screen.getByLabelText('Items per page'), '25')
    expect(await screen.findByText('Showing 1 – 25 members')).toBeVisible()
    const last = calls
      .filter((c) => c.url === '/v1/users' && c.params.sort)
      .at(-1)
    expect(last.params).toMatchObject({ limit: 25 })
    expect(last.params.cursor).toBeUndefined()
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(26))
  })

  it(
    'returns to the first page when the search or the filter changes, keeping the page size',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      // while a page loads, navigation is disabled: wait for it before clicking
      const goNext = async () => {
        const next = screen.getByRole('button', { name: 'Next page' })
        await waitFor(() => expect(next).toBeEnabled())
        await user.click(next)
      }
      renderPage(MEMBERS)
      await grid()
      await user.selectOptions(
        await screen.findByLabelText('Items per page'),
        '10',
      )
      await goNext()
      await screen.findByText('Showing 11 – 20 members')
      await user.selectOptions(screen.getByLabelText('Status'), 'active')
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled(),
      )
      expect(screen.getByText('Showing 1 – 10 members')).toBeVisible()
      const last = calls
        .filter((c) => c.url === '/v1/users' && c.params.sort)
        .at(-1)
      expect(last.params).toMatchObject({
        limit: 10,
        'filter[status][eq]': 'active',
      })
      expect(last.params.cursor).toBeUndefined()
      await goNext()
      await screen.findByText('Showing 11 – 20 members')
      await user.type(screen.getByLabelText('Search members'), 'asha')
      await waitFor(() =>
        expect(
          calls.filter((c) => c.params?.q === 'asha' && !c.params.cursor)
            .length,
        ).toBeGreaterThan(0),
      )
      expect(
        await screen.findByText(/^Showing 1 – \d+ (of \d+ )?members$/),
      ).toBeVisible()
    },
  )

  it('searches with q and filters by status', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS)
    await grid()
    await user.type(screen.getByLabelText('Search members'), 'asha')
    await waitFor(() =>
      expect(calls.some((c) => c.params?.q === 'asha')).toBe(true),
    )
    await user.selectOptions(screen.getByLabelText('Status'), 'invited')
    await waitFor(() =>
      expect(
        calls.some((c) => c.params?.['filter[status][eq]'] === 'invited'),
      ).toBe(true),
    )
  })

  it('invites a member and shows them as Invited', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS, { userCount: 3 })
    await grid()
    await user.click(screen.getByRole('button', { name: 'Invite member' }))
    await user.type(screen.getByLabelText('Email'), 'new.person@example.test')
    await user.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(
      await screen.findByText('Invitation sent to new.person@example.test.'),
    ).toBeVisible()
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('row')
          .some((r) => r.textContent.includes('new.person')),
      ).toBe(true),
    )
    const post = calls.find((c) => c.method === 'post')
    expect(body(post)).toEqual({ email: 'new.person@example.test' })
  })

  it('validates the email before sending and explains backend rejections', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS, { userCount: 3 })
    await grid()
    await user.click(screen.getByRole('button', { name: 'Invite member' }))
    await user.type(screen.getByLabelText('Email'), 'nope')
    await user.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(screen.getByText('Enter a valid email address.')).toBeVisible()
    expect(calls.some((c) => c.method === 'post')).toBe(false)

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'x@blocked.test')
    await user.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(
      await screen.findByText(
        'This email domain is not allowed for your organisation.',
      ),
    ).toBeVisible()
  })

  it('deactivates and reactivates a member with the version in If-Match', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS, { userCount: 5 })
    await grid()
    const name = (await screen.findAllByRole('row'))[3]
    const label = within(name)
      .getAllByRole('button')
      .find((b) => /^Deactivate /.test(b.getAttribute('aria-label')))
    await user.click(label)
    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    expect(await screen.findByText('Member deactivated.')).toBeVisible()
    const patch = calls.find((c) => c.method === 'patch')
    expect(patch.headers.get('If-Match')).toBe('"1"')
    expect(body(patch)).toEqual({ status: 'deactivated' })
  })

  it('changes a role and reports the last-admin rule', async () => {
    const user = userEvent.setup()
    renderPage(MEMBERS, { userCount: 3 })
    await grid()
    // user-0001 and user-0002 are admins: demote the second, then the last
    const demote = async (labelPart, expectOk) => {
      const btn = (await screen.findAllByRole('button')).find(
        (b) =>
          (b.getAttribute('aria-label') ?? '').startsWith('Change role of') &&
          b.closest('[role=row]').textContent.includes(labelPart),
      )
      await user.click(btn)
      await user.selectOptions(screen.getByLabelText('Role'), 'role-org-viewer')
      await user.click(screen.getByRole('button', { name: 'Save role' }))
      if (expectOk) {
        expect(await screen.findByText('Role updated.')).toBeVisible()
      }
    }
    const adminRows = () =>
      screen
        .getAllByRole('row')
        .filter((r) => r.textContent.includes('Org Admin'))
    await waitFor(() => expect(adminRows()).toHaveLength(2))
    await demote(adminRows()[0].textContent.slice(0, 5), true)
    await waitFor(() => expect(adminRows()).toHaveLength(1))
    await demote(adminRows()[0].textContent.slice(0, 5), false)
    expect(
      await screen.findByText(
        'The organisation must keep at least one Org Admin.',
      ),
    ).toBeVisible()
  })

  it('hides write actions without permission and blocks reading without it', async () => {
    const { unmount } = renderPage(MEMBERS, {
      permissions: [P.USERS_READ],
      userCount: 3,
    })
    await grid()
    expect(screen.queryByRole('button', { name: 'Invite member' })).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).toBeNull()
    unmount()
    calls.length = 0
    renderPage(MEMBERS, { permissions: [] })
    expect(await screen.findByText('You do not have access')).toBeVisible()
    expect(calls.some((c) => c.url === '/v1/users')).toBe(false)
  })

  it('shows the empty, forbidden and error states', async () => {
    const empty = renderPage(MEMBERS, { scenario: 'empty' })
    expect(
      await screen.findByText('No members match these filters.'),
    ).toBeVisible()
    empty.unmount()
    const forbidden = renderPage(MEMBERS, { scenario: 'forbidden' })
    expect(await screen.findByText('You do not have access')).toBeVisible()
    forbidden.unmount()
    renderPage(MEMBERS, { scenario: 'error' })
    expect(
      await screen.findByText('The members could not be loaded.'),
    ).toBeVisible()
  })
})

describe('Dashboard', () => {
  it('shows member counts by status and the teams', async () => {
    renderPage(DASHBOARD, { userCount: 22 })
    // 22 users: 3 invited (7,14,21), 2 deactivated (11,22), 17 active
    expect((await screen.findAllByText('17')).length).toBeGreaterThan(0)
    expect(screen.getByText('Active members')).toBeVisible()
    expect(await screen.findByText('Platform')).toBeVisible()
    expect(screen.getByText('4 teams')).toBeVisible()
    // real space data: 6 active and 1 archived space, 24 projects in all
    expect(await screen.findByText('Active spaces')).toBeVisible()
    expect((await screen.findAllByText('Engineering')).length).toBeGreaterThan(
      0,
    )
    expect(screen.queryByText('Operations')).toBeNull() // archived: not in the overview
    expect(
      screen.getByText('Recent activity is not available yet'),
    ).toBeVisible()
    expect(await screen.findByText('Customer Portal')).toBeVisible()
    expect(calls.some((c) => c.url === '/v1/workspaces')).toBe(true)
    expect(calls.some((c) => c.url === '/v1/projects')).toBe(true)
  })

  it('handles missing permissions and failed requests per section', async () => {
    const none = renderPage(DASHBOARD, { permissions: [] })
    expect(
      (await screen.findAllByText('You do not have access')).length,
    ).toBeGreaterThanOrEqual(2)
    none.unmount()
    renderPage(DASHBOARD, { scenario: 'error' })
    expect(
      (await screen.findAllByRole('button', { name: /Could not load|Retry/ }))
        .length,
    ).toBeGreaterThanOrEqual(3)
  })
})

describe('Projects', () => {
  it('lists projects from GET /v1/projects', async () => {
    renderPage(PROJECTS)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeVisible()
    expect(await screen.findByText('Customer Portal')).toBeVisible()
    expect(screen.getByRole('grid', { name: 'Projects' })).toBeVisible()
    expect(calls.some((c) => c.url === '/v1/projects')).toBe(true)
  })
})

describe('Project details', () => {
  it('archives, restores and deletes a project via confirmation dialogs', async () => {
    const user = userEvent.setup()
    renderPage('/projects/proj-0001')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Customer Portal' }),
    ).toBeVisible()

    // Change project member role dialog opens with project scope
    const changeRoleBtn = await screen.findByRole('button', {
      name: /Change project role of/,
    })
    await user.click(changeRoleBtn)
    expect(
      await screen.findByRole('dialog', { name: 'Change role' }),
    ).toBeVisible()
    expect(screen.getByText(/Project role for/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Archive project' }))
    expect(
      await screen.findByRole('dialog', { name: 'Archive project?' }),
    ).toBeVisible()
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Archive',
      }),
    )
    expect(
      await screen.findByRole('button', { name: 'Restore project' }),
    ).toBeVisible()
    expect(
      calls.some(
        (c) =>
          c.method === 'post' && c.url === '/v1/projects/proj-0001/archive',
      ),
    ).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Restore project' }))
    expect(
      await screen.findByRole('dialog', { name: 'Restore project?' }),
    ).toBeVisible()
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Restore',
      }),
    )
    expect(
      await screen.findByRole('button', { name: 'Archive project' }),
    ).toBeVisible()
    expect(
      calls.some(
        (c) =>
          c.method === 'post' && c.url === '/v1/projects/proj-0001/restore',
      ),
    ).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(
      await screen.findByRole('dialog', { name: 'Delete project?' }),
    ).toBeVisible()
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete',
      }),
    )
    expect(
      calls.some(
        (c) => c.method === 'delete' && c.url === '/v1/projects/proj-0001',
      ),
    ).toBe(true)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeVisible()
  })
})

describe('Member details', () => {
  const open = (options) => renderPage(DETAILS, { userCount: 5, ...options })

  it('shows the profile, role and tabs from GET /users/{id}', async () => {
    const user = userEvent.setup()
    open()
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: /Asha|Ben|Chitra|Dev|Elena|Farid/,
      }),
    ).toBeVisible()
    expect(calls.some((c) => c.url === '/v1/users/user-0001')).toBe(true)
    expect(await screen.findAllByText('Org Admin')).not.toHaveLength(0)
    await user.click(screen.getByRole('tab', { name: 'Permissions' }))
    expect(await screen.findByText('Invite users')).toBeVisible()
    expect(screen.getByText('org.users.invite')).toBeVisible()
    expect(screen.getByRole('tabpanel')).toBeVisible()
  })

  it('edits the profile with the user version in If-Match', async () => {
    const user = userEvent.setup()
    open()
    await user.click(await screen.findByRole('button', { name: 'Edit member' }))
    await user.clear(screen.getByLabelText('Job title'))
    await user.type(screen.getByLabelText('Job title'), 'CTO')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Member updated.')).toBeVisible()
    const patch = calls.find((c) => c.method === 'patch')
    expect(patch.headers.get('If-Match')).toBe('"1"')
    expect(body(patch)).toMatchObject({ jobTitle: 'CTO' })
  })

  it('lists the member spaces from the API, states the backend gap for projects and activity, and shows labelled samples only when provided', async () => {
    const user = userEvent.setup()
    const first = open()
    await screen.findByRole('tab', { name: 'Spaces' })
    await user.click(screen.getByRole('tab', { name: 'Spaces' }))
    // real data: the member's spaces and their space-scope roles (Roles API)
    expect(await screen.findByText('Assigned spaces')).toBeVisible()
    const change = await screen.findAllByRole('button', {
      name: /^Change role in /,
    })
    await user.click(change[0])
    const dialog = await screen.findByRole('dialog', { name: 'Change role' })
    const options = within(dialog)
      .getAllByRole('option')
      .map((o) => o.textContent)
    expect(options).toContain('Project Manager') // a space role, not an organisation one
    expect(options).not.toContain('Org Admin')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('tab', { name: 'Projects' }))
    expect(
      screen.getByText('Assigned projects are not available yet'),
    ).toBeVisible()
    first.unmount()
    open({ samples: true })
    await screen.findByRole('tab', { name: 'Spaces' })
    await user.click(screen.getByRole('tab', { name: 'Spaces' }))
    expect(await screen.findByText('Power BI - Analytics')).toBeVisible()
    expect(screen.getByText('Sample data')).toBeVisible()
  })

  it('handles missing, forbidden and unknown members', async () => {
    const unknown = renderPage('/members/nobody', { userCount: 2 })
    expect(await screen.findByText('Member not found')).toBeVisible()
    unknown.unmount()
    renderPage(DETAILS, { permissions: [] })
    expect(await screen.findByText('You do not have access')).toBeVisible()
  })
})

describe('sample data is labelled and only shown when the preview passes it', () => {
  it('shows labelled samples on Projects when provided', async () => {
    renderPage(PROJECTS, { samples: true })
    expect(await screen.findByText('Sample data')).toBeVisible()
    expect(screen.getByText('KPBMS')).toBeVisible()
  })
})
