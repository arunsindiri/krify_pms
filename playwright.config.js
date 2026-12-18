import { defineConfig, devices } from '@playwright/test'

// Browser tests for the production DataGrid, run against the development
// preview. They are separate from the Vitest unit and component tests (which
// live next to the source in src/) and use their own dev server on a separate
// port, so a dev server you already have running is never touched.
//
// Reports contain no screenshots, videos or traces by default, so nothing
// from the page (or the environment) is written to disk.
const PORT = 5199
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `${BASE_URL}/__preview/data-grid`,
    // --bypass-lock: Vite refuses a second dev server per project otherwise.
    // Only this separate test server bypasses it; the one you run is untouched.
    // Never attach to an existing server: a fixed, separate port that is free
    // or the run fails loudly.
    reuseExistingServer: false,
    // The tests must not depend on a backend a developer may have running: the
    // dev proxy points at a port nothing listens on, so /api always fails.
    env: { API_PROXY_TARGET: 'http://127.0.0.1:1' },
    timeout: 60_000,
  },
})
