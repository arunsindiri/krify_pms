# Testing Guide

How the Krify PMS frontend is tested, how to run the tests, how to write new ones, and what the tests do **not** prove.

Related documents: [Frontend foundation](frontend-foundation.md) · [Development guide](development-guide.md) · [README](../README.md)

## Stack

| Tool                          | Version | Role                                          |
| ----------------------------- | ------- | --------------------------------------------- |
| Vitest                        | 5.1.2   | Test runner (reuses the Vite config)          |
| `@vitest/coverage-v8`         | 5.1.2   | Coverage provider                             |
| jsdom                         | 29.1.1  | Simulated browser DOM                         |
| `@testing-library/react`      | 16.3.3  | Render components, query by role and text     |
| `@testing-library/jest-dom`   | 8.0.0   | DOM matchers (`toBeInTheDocument`, …)         |
| `@testing-library/user-event` | 14.6.14 | Realistic user interaction (click, tab, type) |

jsdom is pinned to the 29.x line because 31.x is incompatible with Node 24.13.0 at the time of writing. There is intentionally no Playwright, Cypress, Storybook or MSW: they were out of scope for the foundation.

## Running tests

```bash
npm test                 # run everything once
npm run test:watch       # re-run affected tests on change (interactive; stop with Ctrl+C)
npm run test:coverage    # run once and write coverage/ (text summary + HTML + JSON)
npx vitest run src/shared/lib/api/apiError.test.js   # one file
npx vitest run -t "network error"                   # by test name
```

`coverage/` is generated and git-ignored. Open `coverage/index.html` for the per-file report.

Browser tests (Playwright, separate from the Vitest tests above):

```bash
npm run test:e2e         # real-browser tests of the DataGrid through the development preview
```

See [Browser tests](#browser-tests-playwright).

## Configuration

- `vitest.config.js` merges the Vite config, so the `@/` alias and plugins behave as in the app. Tests live in `src/**/*.test.{js,jsx}`; the environment is `jsdom`.
- `restoreMocks`, `unstubEnvs` and `unstubGlobals` are on, so spies, stubbed environment variables and stubbed globals never leak between tests.
- Tests are colocated with their source, so they live under `src/app/` and `src/shared/` next to the files they test. `src/test/` holds only the shared setup and is not application code.
- `src/test/setup.js` registers the jest-dom matchers and unmounts rendered trees after every test. `src/test/setup.test.jsx` verifies that this isolation actually works.
- A file can opt into the Node environment with `// @vitest-environment node` on its first line (used for pure-logic tests such as `apiError`).

## What is covered

34 test files, 493 tests, all passing at the time of writing:

| Area                | Files (tests)                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Config              | `env` (8); development API proxy, `src/test/devApiProxy.test.js` (57, real local HTTP servers on random ports)                                             |
| API layer           | `apiClient` (19), `apiError` (30)                                                                                                                          |
| Server state        | `queryClient` (33), including real retry counts through the query client                                                                                   |
| Client state        | `store` (4)                                                                                                                                                |
| Composition         | `main` (1), `App` (2), `AppProviders` (7), `AppRoutes` (15), `MainLayout` (19), `AppHeader` (30), `PrimarySidebar` (16), `SecondarySidebar` (23)           |
| Dev preview         | `PreviewPage` (6); production exclusion by a real build, `devPreviewExclusion` (4)                                                                         |
| UI components       | `Avatar` (14), `Badge` (11), `Button` (21), `Checkbox` (13), `Dialog` (20), `ErrorState` (17), `Input` (20), `Select` (12), `Spinner` (7), `Textarea` (12) |
| Auth module         | `LoginPage` (9), `LoginCard` (8), `GoogleSignInButton` (17), `googleIdentityService` (14), `DashboardIllustration` (2); Google SDK is mocked               |
| Error handling      | `ErrorBoundary` (9), `ErrorFallback` (5)                                                                                                                   |
| Test infrastructure | `setup` (8)                                                                                                                                                |

Coverage: run `npm run test:coverage` for the current numbers (the report is generated, not recorded here, so it cannot go stale). **No coverage threshold is enforced**, deliberately: coverage says code was executed, not that the assertions are meaningful. Treat it as a way to find untested files, not as a target. Browser tests (`npm run test:e2e`) are split by feature in `e2e/`: `data-grid`, `admin`, `project-list`, `dev-previews` and `lazy-loading`.

## Conventions for writing tests

1. **Colocate**: `Foo.jsx` is tested by `Foo.test.jsx` next to it; `foo.js` by `foo.test.js`.
2. **Test behavior, not implementation.** Query by accessible role and name (`getByRole('button', { name: 'Save' })`). Use test ids only when there is no accessible alternative.
3. **Use `userEvent`** (`const user = userEvent.setup()`), not `fireEvent`, for interactions, and `await` it.
4. **Assert real contracts**: accessibility attributes (`aria-busy`, `aria-invalid`, `aria-describedby`), keyboard behavior, and that sensitive data (tokens, request config, response payloads) is not exposed.
5. **No network.** Nothing talks to a real backend. For Axios, replace the adapter per request (an adapter passed in the request config keeps request interceptors running), as `apiClient.test.js` does.
6. **Keep tests independent.** Do not rely on test order, except in the deliberately paired isolation checks in `setup.test.jsx`.
7. **Environment variables**: use `vi.stubEnv(name, value)` (use `undefined` to simulate a missing variable) and `vi.resetModules()` plus a dynamic `import()` when a module reads the variable at load time.
8. **Module singletons** (`store`, `queryClient`, `apiClient`): prefer testing them as exported, and create fresh instances for tests that mutate state. `queryClient.mount()` / `unmount()` are reference-counted, so always pair them (use `try/finally`) inside the test that calls them.
9. **React Compiler lint rules apply to tests too.** For example, do not mutate module-level variables inside a component; use a `vi.fn()` spy instead of changing the rule.
10. **Do not write vacuous tests.** If something cannot be observed in jsdom, say so in a comment and cover it by another means rather than asserting something trivially true.

Minimal component test:

```jsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Button from '@/shared/ui/Button'

describe('Button', () => {
  it('calls onClick when activated', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
```

## Browser tests (Playwright)

`e2e/` holds Playwright tests of the production DataGrid and TaskGrid, run against the
development preview (`/__preview/data-grid`). They are separate from Vitest:
Vitest only collects `src/**/*.test.{js,jsx}`, and Playwright only `e2e/`.

- **Server.** `playwright.config.js` starts its own Vite dev server on port
  **5199** (`--strictPort --bypass-lock`) and stops it afterwards. Vite refuses
  a second dev server per project, which is why `--bypass-lock` is used, for
  this test server only. It never reuses or touches a dev server you already
  run (port 5173).
- **Browser.** Playwright is pinned to 1.58.2 and reuses the Chromium builds in
  `~/.cache/ms-playwright` (`chromium-1208` and `chromium_headless_shell-1208`).
  Nothing is downloaded when you install dependencies. If those builds are
  missing, `npx playwright install chromium` downloads them (about 150 MB); this
  is a manual, separate step.
- **Data.** Deterministic synthetic fixtures. No authentication, no backend,
  no Google credentials. Screenshots, videos and traces are off, so nothing from
  the page is written to disk; `test-results/` and `playwright-report/` are
  git-ignored.
- **Scope.** Controlled interactions, mouse and keyboard column resizing,
  keyboard navigation, focus restoration, hierarchy, selection, filtering,
  sorting, inline editing (including custom fields), drag and drop of rows and
  groups, invalid-drop and cycle prevention, keyboard moves, simulated
  rejection with rollback, edge auto-scroll, dragging in a virtualized grid,
  column reordering, sticky header and pinned columns, horizontal scrolling, a
  375 px viewport and virtualized navigation to off-screen rows. Chromium only.
- **Not covered.** Other browsers, touch input, screen readers, visual
  regression.

## Limitations of the current tests

- Component tests do not assert class names, so styling regressions (tokens, colors, sizes, focus rings) are not caught automatically. Phase C styling was verified manually in a real browser with a temporary harness; there is no visual regression suite yet.

- **jsdom is not a browser.** It does not compute layout or apply Tailwind styles meaningfully, so responsive behavior, focus-ring visibility, colors and contrast are not covered. These were checked manually in a real browser (development server and production build, at 375, 768, 1366 and 1920 px wide) and remain manual.
- **React Query Devtools** are inert outside real development mode, so the dev-only gating in `AppProviders` is tested through a stub of the Devtools module; real behavior was verified in the browser and in the production build.
- **No end-to-end flows of the application**, because there are no features or backend yet. The Playwright tests cover only the DataGrid preview.
- **API tests use simulated transport**, so they say nothing about a real backend's contract or CORS behavior.
- **No accessibility audit automation** (for example axe); accessibility is tested through roles, names and ARIA attributes only.
- The suite takes about 10 seconds; five consecutive runs produced identical results, with no flaky tests observed.

## Troubleshooting

- **`Unable to find role …` / element not found**: print the DOM with `screen.debug()` and check the accessible name; labels and headings are matched exactly unless you pass a regex.
- **State leaking between tests**: confirm you are not mutating a shared singleton; reset it or create a fresh instance. `setup.js` already cleans up the DOM and restores mocks, env and globals.
- **A test passes alone but fails with others** (or the reverse): look for module-level state or an unpaired `queryClient.mount()`.
- **Watch mode does not exit**: it is interactive by design; press `q` or Ctrl+C. Use `npm test` in scripts and CI-like runs.
- **Coverage report missing**: run `npm run test:coverage`; the report is written to `coverage/`.
