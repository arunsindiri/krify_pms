import { expect, test } from '@playwright/test'

// The Admin screens in the common shell through the development preview
// (/__preview/admin), which serves contract-based fixtures: no backend, no session.

test.describe('admin layout preview', () => {
  test('shows the admin navigation with working links and active highlighting, without a backend', async ({
    page,
  }) => {
    await page.goto('/__preview/admin')
    const nav = page.getByRole('navigation', { name: 'Secondary' })
    // the common shell: the blue icon rail marks Administration as current
    await expect(
      page
        .getByRole('navigation', { name: 'Primary' })
        .getByRole('link', { name: 'Administration' }),
    ).toHaveAttribute('aria-current', 'page')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Dashboard' }),
    ).toBeVisible()
    const top = nav.getByRole('treeitem').and(page.locator('[aria-level="1"]'))
    await expect(top).toHaveText([
      'Dashboard',
      'Members',
      'Spaces',
      'All Projects',
    ])
    await expect(
      nav.getByRole('treeitem', { name: 'Dashboard' }),
    ).toHaveAttribute('aria-current', 'page')
    await nav.getByRole('treeitem', { name: 'All Projects' }).click()
    await expect(page).toHaveURL(/\/__preview\/admin\/projects$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Projects' }),
    ).toBeVisible()
    await expect(
      nav.getByRole('treeitem', { name: 'All Projects' }),
    ).toHaveAttribute('aria-current', 'page')
    await expect(
      page.getByRole('button', { name: 'Account: Preview Admin, Org Admin' }),
    ).toBeVisible()
  })
})

test.describe('navigation tree (fixture backend)', () => {
  test('expands spaces, keeps them open after a refresh and opens the parents of a direct visit', async ({
    page,
  }) => {
    await page.goto('/__preview/admin')
    const nav = page.getByRole('navigation', { name: 'Secondary' })
    const engineering = nav.getByRole('treeitem', { name: 'Engineering' })
    await expect(engineering).toHaveAttribute('aria-expanded', 'false')
    await nav.getByRole('button', { name: 'Expand Engineering' }).click()
    await expect(
      nav.getByRole('treeitem', { name: 'Billing Revamp' }),
    ).toBeVisible()
    await expect(
      nav.getByRole('treeitem', { name: 'Add project' }).first(),
    ).not.toHaveAttribute('aria-disabled', 'true')
    await page.reload()
    await expect(engineering).toHaveAttribute('aria-expanded', 'true')
    // the name navigates; the chevron does not
    await engineering.click()
    await expect(page).toHaveURL(/\/__preview\/admin\/spaces\/space-0001$/)
    await expect(engineering).toHaveAttribute('aria-current', 'page')
    // a direct visit to another space opens it
    await page.evaluate(() => window.localStorage.clear())
    await page.goto('/__preview/admin/spaces/space-0002')
    await expect(nav.getByRole('treeitem', { name: 'Design' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })
})

test.describe('admin screens preview (fixture backend)', () => {
  test('members grid loads from contract fixtures and supports search', async ({
    page,
  }) => {
    await page.goto('/__preview/admin/members')
    const grid = page.getByRole('grid', { name: 'Members' })
    await expect(grid).toBeVisible()
    await expect(grid.getByRole('row').nth(1)).toBeVisible()
    await page.getByLabel('Search members').fill('asha')
    await expect(grid.getByRole('row').nth(1)).toContainText('Asha')
    await page.goto('/__preview/admin/members?permissions=none')
    await expect(page.getByText('You do not have access')).toBeVisible()
  })

  test('dashboard shows member, space and project counts; projects list loads from fixtures', async ({
    page,
  }) => {
    await page.goto('/__preview/admin?samples=off')
    await expect(
      page.getByText('Active members', { exact: true }),
    ).toBeVisible()
    await expect(page.getByText('Active spaces', { exact: true })).toBeVisible()
    await expect(page.getByText('Platform')).toBeVisible()
    await expect(
      page.getByRole('grid', { name: 'Spaces overview' }),
    ).toContainText('Engineering')
    await page.getByRole('treeitem', { name: 'All Projects' }).click()
    await expect(page.getByRole('grid', { name: 'Projects' })).toContainText(
      'Customer Portal',
    )
  })

  test('spaces: list, add, archive and open a space with its members', async ({
    page,
  }) => {
    await page.goto('/__preview/admin/spaces')
    const grid = page.getByRole('grid', { name: 'Spaces' })
    await expect(grid).toContainText('Engineering')
    await expect(grid).not.toContainText('Operations') // archived: hidden by default
    await page.getByRole('button', { name: 'Add space' }).click()
    await page.getByLabel('Name').fill('Research')
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Add space' })
      .click()
    await expect(page.getByText('Added “Research”.')).toBeVisible()
    await page.getByRole('button', { name: 'Archive Research' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Archive' })
      .click()
    await expect(page.getByText('Archived “Research”.')).toBeVisible()
    await grid.getByRole('link', { name: 'Engineering' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Engineering' }),
    ).toBeVisible()
    await expect(
      page.getByRole('grid', { name: 'Space members' }),
    ).toContainText('Project Manager')
  })
})
