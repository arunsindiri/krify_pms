import { expect, test } from '@playwright/test'

// Development previews must work with no backend running (nothing answers /api).

test.describe('development availability without a backend', () => {
  test('the login page, the application shell preview and the previews load when the API is down', async ({
    page,
  }) => {
    // Nothing answers /api in this test server, which is the situation under test.
    await page.goto('/login')
    await expect(
      page.getByRole('heading', { name: 'Welcome back!' }),
    ).toBeVisible()
    await page.goto('/__preview/shell')
    await expect(
      page.getByRole('heading', { name: /Application shell preview/ }),
    ).toBeVisible()
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: 'Primary' }),
    ).toBeVisible()
    await page.goto('/__preview')
    await expect(
      page.getByRole('heading', { name: 'Component preview' }),
    ).toBeVisible()
    // "/" is guarded: it never shows application content without a confirmed
    // session. With the backend down it lands on the login page, which says why.
    await page.goto('/')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('alert')).toContainText(
      'We cannot reach the server right now',
    )
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
    // a protected route is just as protected
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login$/)
  })
})
