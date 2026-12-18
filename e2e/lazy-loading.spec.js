import { expect, test } from '@playwright/test'

// The Admin screens, the DataGrid and drag-and-drop are lazy: the public login
// page must not download them (the dev server serves one request per module,
// so a lazily imported module that is never requested is a real signal).
const requested = async (page, path) => {
  const urls = []
  page.on('request', (request) => urls.push(request.url()))
  await page.goto(path)
  await expect(
    page.getByRole('heading', { name: 'Welcome back!' }),
  ).toBeVisible()
  return urls
}

test('the login page does not load the Admin area, the DataGrid or dnd-kit', async ({
  page,
}) => {
  const urls = await requested(page, '/login')
  const heavy = urls.filter((url) =>
    /\/modules\/admin\/(AdminPages|pages\/|components\/)|\/ui\/data-grid\/|dnd-kit|react-virtual/.test(
      url,
    ),
  )
  expect(heavy).toEqual([])
})
