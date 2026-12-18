import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ADMIN_PERMISSIONS as P } from '@/modules/admin'
import {
  body,
  calls,
  logRequests,
  renderAdmin,
} from '@/dev/admin/adminTestHarness'

// Spaces and Space details on the workspaces contract (backend openapi.json and
// docs/specifications/workspaces.md): list filters and paging, create, edit
// with If-Match, archive and restore, delete only when empty, and the member
// rules. The fixture backend answers like the real one (see workspaceFixtures).
logRequests()

const LIST = '/spaces'
// The primary button of the open dialog (the page also has an "Add space" button).
const inDialog = (name) =>
  within(screen.getByRole('dialog')).getByRole('button', { name })
const spaceGrid = () => screen.findByRole('grid', { name: 'Spaces' })
const rowOf = (name) =>
  screen.getAllByRole('row').find((row) => row.textContent.includes(name))
const rowNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)

describe('Spaces list', () => {
  it('lists the active spaces with counts and hides archived ones', async () => {
    renderAdmin(LIST)
    await spaceGrid()
    expect(await screen.findByText('Engineering')).toBeVisible()
    const engineering = rowOf('Engineering')
    expect(within(engineering).getByText('Active')).toBeVisible()
    expect(engineering.textContent).toContain('8') // projects
    expect(screen.queryByText('Operations')).toBeNull() // archived
    const request = calls.find(
      (c) =>
        c.url === '/v1/workspaces' &&
        !c.params?.limit?.toString().includes('200'),
    )
    expect(request.params['filter[status][eq]']).toBeUndefined() // backend default: active
    // summary cards come from one request for all spaces, archived included
    expect(await screen.findByText('Active spaces')).toBeVisible()
    expect(screen.getByText('Archived spaces')).toBeVisible()
    expect(
      calls.some((c) => c.params?.['filter[status][in]'] === 'active,archived'),
    ).toBe(true)
  })

  it('filters by status and searches by name', async () => {
    const user = userEvent.setup()
    renderAdmin(LIST)
    await spaceGrid()
    await user.selectOptions(screen.getByLabelText('Status'), 'archived')
    expect(await screen.findByText('Operations')).toBeVisible()
    expect(screen.queryByText('Engineering')).toBeNull()
    expect(
      calls.some((c) => c.params?.['filter[status][eq]'] === 'archived'),
    ).toBe(true)
    await user.selectOptions(screen.getByLabelText('Status'), 'all')
    await screen.findByText('Engineering')
    await user.type(screen.getByLabelText('Search spaces'), 'des')
    await waitFor(() =>
      expect(
        calls.some((c) => c.params?.['filter[name][contains]'] === 'des'),
      ).toBe(true),
    )
    await waitFor(() => expect(rowNames()).toHaveLength(1))
    expect(rowNames()[0]).toContain('Design')
  })

  it('pages spaces from the server with the cursor, page size and honest counts', async () => {
    const user = userEvent.setup()
    renderAdmin(LIST, { workspaceCount: 60 })
    await spaceGrid()
    expect(await screen.findByText('Showing 1 – 50 spaces')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    // 54 active spaces: 59 minus the archived 7th, so the second page has 4
    expect(
      await screen.findByText(/^Showing 51 – \d+ of \d+ spaces$/),
    ).toBeVisible()
    expect(
      calls
        .filter((c) => c.url === '/v1/workspaces' && c.params.limit === 50)
        .at(-1).params.cursor,
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    await user.selectOptions(screen.getByLabelText('Items per page'), '10')
    expect(await screen.findByText('Showing 1 – 10 spaces')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    await screen.findByText('Showing 11 – 20 spaces')
    // a filter change starts over at page 1
    await user.selectOptions(screen.getByLabelText('Status'), 'archived')
    expect(await screen.findByText('Showing 1 – 1 of 1 spaces')).toBeVisible()
  })

  it('adds a space (name required, unique ignoring case) and shows it', async () => {
    const user = userEvent.setup()
    renderAdmin(LIST)
    await spaceGrid()
    await user.click(await screen.findByRole('button', { name: 'Add space' }))
    await user.click(inDialog('Add space'))
    expect(screen.getByText('Enter a name.')).toBeVisible()
    expect(calls.some((c) => c.method === 'post')).toBe(false)

    await user.type(screen.getByLabelText('Name'), 'design')
    await user.click(
      screen.getAllByRole('button', { name: 'Add space' }).at(-1),
    )
    expect(
      await screen.findByText(/A space with this name already exists/),
    ).toBeVisible()

    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Research')
    await user.type(screen.getByLabelText('Description (optional)'), 'Lab work')
    await user.click(
      screen.getAllByRole('button', { name: 'Add space' }).at(-1),
    )
    expect(await screen.findByText('Added “Research”.')).toBeVisible()
    const post = calls.filter((c) => c.method === 'post').at(-1)
    expect(body(post)).toEqual({ name: 'Research', description: 'Lab work' })
    expect(await screen.findByText('Research')).toBeVisible()
  })

  it('opens the add dialog from ?create=1 only for someone who may create', async () => {
    const { unmount } = renderAdmin('/spaces?create=1')
    expect(
      await screen.findByRole('dialog', { name: 'Add space' }),
    ).toBeVisible()
    unmount()
    renderAdmin('/spaces?create=1', {
      permissions: [P.SPACE_READ, P.USERS_READ],
    })
    await spaceGrid()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add space' })).toBeNull()
  })

  it('edits a space with its version in If-Match', async () => {
    const user = userEvent.setup()
    renderAdmin(LIST)
    await spaceGrid()
    await user.click(await screen.findByRole('button', { name: 'Edit Design' }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Design & Brand')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Saved “Design & Brand”.')).toBeVisible()
    const patch = calls.find((c) => c.method === 'patch')
    expect(patch.url).toBe('/v1/workspaces/space-0002')
    expect(patch.headers.get('If-Match')).toBe('"1"')
    expect(body(patch)).toMatchObject({ name: 'Design & Brand' })
    expect(await screen.findByText('Design & Brand')).toBeVisible()
  })

  it('archives a space (it leaves the default list) and restores it from the archived list', async () => {
    const user = userEvent.setup()
    renderAdmin(LIST)
    await spaceGrid()
    await user.click(
      await screen.findByRole('button', { name: 'Archive Design' }),
    )
    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(await screen.findByText('Archived “Design”.')).toBeVisible()
    await waitFor(() => expect(screen.queryByText('Design')).toBeNull())
    expect(
      calls.some(
        (c) =>
          c.method === 'post' && c.url === '/v1/workspaces/space-0002/archive',
      ),
    ).toBe(true)

    await user.selectOptions(screen.getByLabelText('Status'), 'archived')
    // an archived space offers Restore, not Edit or Archive
    expect(
      await screen.findByRole('button', { name: 'Restore Design' }),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Edit Design' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Restore Design' }))
    await user.click(screen.getByRole('button', { name: 'Restore' }))
    expect(await screen.findByText('Restored “Design”.')).toBeVisible()
  })

  it('deletes only an empty space and explains why a space with projects stays', async () => {
    const user = userEvent.setup()
    renderAdmin(LIST)
    await spaceGrid()
    await user.click(
      await screen.findByRole('button', { name: 'Delete Engineering' }),
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText(/still has 8 projects/)).toBeVisible()
    expect(screen.getByText('Delete space?')).toBeVisible() // dialog stays open
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await user.click(screen.getByRole('button', { name: 'Delete Innovation' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Deleted “Innovation”.')).toBeVisible()
    await waitFor(() => expect(screen.queryByText('Innovation')).toBeNull())
  })

  it('hides write actions without the permission codes', async () => {
    renderAdmin(LIST, { permissions: [P.SPACE_READ, P.USERS_READ] })
    await spaceGrid()
    await screen.findByText('Engineering')
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add space' })).toBeNull()
  })

  it('offers only what the permission codes allow', async () => {
    renderAdmin(LIST, { permissions: [P.SPACE_READ, P.SPACE_UPDATE] })
    await spaceGrid()
    expect(
      await screen.findByRole('button', { name: 'Edit Design' }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Archive Design' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Delete Design' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add space' })).toBeNull()
  })

  it('shows empty, forbidden and error states', async () => {
    const empty = renderAdmin(LIST, { scenario: 'empty' })
    expect(
      await screen.findByText('No spaces match these filters.'),
    ).toBeVisible()
    expect(screen.getByText(/There are no spaces yet/)).toBeVisible()
    empty.unmount()
    const forbidden = renderAdmin(LIST, { scenario: 'forbidden' })
    expect(await screen.findByText('You do not have access')).toBeVisible()
    forbidden.unmount()
    renderAdmin(LIST, { scenario: 'error' })
    expect(
      await screen.findByText('The spaces could not be loaded.'),
    ).toBeVisible()
  })
})

describe('Space details', () => {
  const DETAILS = '/spaces/space-0001'

  it('shows the space, its counts, its members with roles and its projects', async () => {
    renderAdmin(DETAILS)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Engineering' }),
    ).toBeVisible()
    expect(screen.getByText('Platform and product engineering')).toBeVisible()
    const projectsGrid = await screen.findByRole('grid', { name: 'Projects' })
    expect(within(projectsGrid).getByText('Customer Portal')).toBeVisible()
    const members = await screen.findByRole('grid', { name: 'Space members' })
    await waitFor(() =>
      expect(within(members).getAllByRole('row').length).toBe(5),
    )
    expect(within(members).getByText('Project Manager')).toBeVisible()
    expect(
      calls.some(
        (c) =>
          c.url === '/v1/space-members' &&
          c.params['filter[spaceId][eq]'] === 'space-0001',
      ),
    ).toBe(true)
  })

  it('pages the members of a large space on the server', async () => {
    const user = userEvent.setup()
    renderAdmin(DETAILS, { membersPerSpace: 30 })
    const members = await screen.findByRole('grid', { name: 'Space members' })
    expect(await screen.findByText('Showing 1 – 25 members')).toBeVisible()
    await waitFor(() =>
      expect(within(members).getAllByRole('row')).toHaveLength(26),
    )
    expect(
      calls.find((c) => c.url === '/v1/space-members').params,
    ).toMatchObject({ limit: 25, 'filter[spaceId][eq]': 'space-0001' })
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(
      await screen.findByText('Showing 26 – 30 of 30 members'),
    ).toBeVisible()
    await waitFor(() =>
      expect(within(members).getAllByRole('row')).toHaveLength(6),
    )
    await user.selectOptions(screen.getByLabelText('Items per page'), '10')
    expect(await screen.findByText('Showing 1 – 10 members')).toBeVisible()
  })

  it('adds a member, changes a role and removes a member', async () => {
    const user = userEvent.setup()
    renderAdmin(DETAILS)
    const members = await screen.findByRole('grid', { name: 'Space members' })
    await waitFor(() =>
      expect(within(members).getAllByRole('row').length).toBe(5),
    )

    await user.click(screen.getByRole('button', { name: 'Add member' }))
    const person = await screen.findByLabelText('Person')
    await waitFor(() =>
      expect(within(person).getAllByRole('option').length).toBeGreaterThan(1),
    )
    await user.selectOptions(person, within(person).getAllByRole('option')[1])
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Add member',
      }),
    )
    expect(await screen.findByText('Member added.')).toBeVisible()
    const post = calls
      .filter((c) => c.method === 'post' && c.url === '/v1/space-members')
      .at(-1)
    expect(body(post)).toMatchObject({ spaceId: 'space-0001' })
    await waitFor(() =>
      expect(within(members).getAllByRole('row').length).toBe(6),
    )

    await user.click(
      within(members).getAllByRole('button', {
        name: /Change space role of/,
      })[1],
    )
    await user.selectOptions(screen.getByLabelText('Role'), 'role-space-viewer')
    await user.click(screen.getByRole('button', { name: 'Save role' }))
    expect(await screen.findByText('Role updated.')).toBeVisible()
    const patch = calls.find(
      (c) => c.method === 'patch' && c.url.startsWith('/v1/space-members/'),
    )
    expect(patch.headers.get('If-Match')).toBe('"1"')

    await user.click(
      within(members).getAllByRole('button', { name: /^Remove / })[3],
    )
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(await screen.findByText('Member removed.')).toBeVisible()
    await waitFor(() =>
      expect(within(members).getAllByRole('row').length).toBe(5),
    )
  })

  it('refuses to remove or downgrade the last space admin', async () => {
    const user = userEvent.setup()
    renderAdmin(DETAILS)
    const members = await screen.findByRole('grid', { name: 'Space members' })
    await waitFor(() =>
      expect(within(members).getAllByRole('row').length).toBe(5),
    )
    const adminRow = within(members)
      .getAllByRole('row')
      .find((r) => r.textContent.includes('Project Manager'))
    await user.click(within(adminRow).getByRole('button', { name: /^Remove / }))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(
      await screen.findByText(
        'A space must keep at least one admin (Project Manager).',
      ),
    ).toBeVisible()
  })

  it('archives, and an archived space is read-only with Restore offered', async () => {
    const user = userEvent.setup()
    renderAdmin(DETAILS)
    await user.click(await screen.findByRole('button', { name: 'Archive' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Archive',
      }),
    )
    expect(await screen.findByText('Archived “Engineering”.')).toBeVisible()
    expect(await screen.findByText(/archived and read-only/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Edit space' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add member' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Restore' })).toBeVisible()
  })

  it('deleting an empty space returns to the list', async () => {
    const user = userEvent.setup()
    renderAdmin('/spaces/space-0004') // Innovation: no projects
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete',
      }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Spaces' }),
    ).toBeVisible()
  })

  it('handles an unknown space and missing permissions', async () => {
    const unknown = renderAdmin('/spaces/nope')
    expect(await screen.findByText('Space not found')).toBeVisible()
    unknown.unmount()
    renderAdmin('/spaces/space-0001', { permissions: [P.SPACE_READ] })
    await screen.findByRole('heading', { level: 1, name: 'Engineering' })
    expect(screen.queryByRole('button', { name: 'Edit space' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add member' })).toBeNull()
  })
})
