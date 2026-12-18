import { expect, test } from '@playwright/test'

// The Project List screen through its development preview (fixture data).

test.describe('project list preview', () => {
  test('shows grouped tasks and opens the task context menu', async ({
    page,
  }) => {
    await page.goto('/__preview/project-list')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Subzillo' }),
    ).toBeVisible()
    const grid = page.getByRole('treegrid', { name: 'Tasks' })
    await expect(grid.getByText('Setup Project Structure')).toBeVisible()
    await grid.getByText('Admin Design').click({ button: 'right' })
    await expect(
      page.getByRole('menu', { name: 'Task Admin Design' }),
    ).toBeVisible()
  })
})
