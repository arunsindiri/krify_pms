// DEMO BUILD ONLY (`npm run build:demo`, used for the public GitHub Pages
// demo). There is no backend, so the contract-based fixture backend of the
// Admin preview answers every API request, including `GET /v1/me`: the
// visitor is "signed in" as the fixture Org Admin without Google sign-in. All
// data is invented and lives in the page; nothing is sent anywhere.
//
// It is loaded from main.jsx only when VITE_DEMO is "true" in a development
// build (.env.demo), so a normal production build contains none of it
// (checked by devPreviewExclusion.test).
import { createFixtureBackend } from '@/dev/admin/fixtureBackend'
import { apiClient } from '@/shared/lib/api/apiClient'

const fixture = createFixtureBackend({ scenario: 'default' })

apiClient.defaults.baseURL ||= '/demo-api'
apiClient.defaults.adapter = (config) => {
  // Sign-out has nothing to end in the demo: answer it so the button works.
  const path = String(config.url ?? '').split('?')[0]
  if (path === '/v1/auth/sign-out') {
    return Promise.resolve({
      data: '',
      status: 204,
      statusText: 'No Content',
      headers: {},
      config,
      request: {},
    })
  }
  return fixture(config)
}
