# Development Guide

How to set up, run, and work on the Krify PMS frontend day to day.

Related documents: [Frontend foundation](frontend-foundation.md) · [Testing guide](testing-guide.md) · [README](../README.md)

## Requirements

- Node.js `>=22.22.0` (required by React Router 8; Vite 8 needs `^20.19 || >=22.12`)
- npm `>=10`

These are declared in `engines` in `package.json`. The foundation was verified with Node 24.13.0 and npm 11.6.2.

## Getting started

```bash
npm ci                       # clean, reproducible install from package-lock.json
cp .env.example .env.local   # then set values
npm run dev                  # http://localhost:5173
```

Use `npm ci` for a first install or to reproduce the committed dependency set; it never rewrites `package-lock.json`. Use `npm install <package>` only when deliberately adding or changing a dependency, and commit the lockfile with it.

## Environment variables

| Variable                  | Used by          | Purpose                                                                                                                                                                      |
| ------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`       | browser (public) | Base URL of the shared Axios client. `/api` in development (see [Development API proxy](#development-api-proxy)); unset keeps requests refused                               |
| `API_PROXY_TARGET`        | Vite server only | Backend origin the dev server forwards `/api` to. Never bundled into the browser. Empty until the backend is available                                                       |
| `VITE_GOOGLE_CLIENT_ID`   | browser (public) | Google OAuth Web client ID (public; never the secret). Optional: without it Google sign-in is unavailable (see [Google Sign-In](google-sign-in.md))                          |
| `VITE_AUTOMATION_API_URL` | browser (public) | The automation backend for Workflows (e.g. `http://localhost:4100`, from `npm run start:all` in krify-automation). Unset: Workflows use browser sample data and nothing runs |

All `VITE_*` variables are bundled into the browser build and are **public**; `API_PROXY_TARGET` has no `VITE_` prefix and is read only by `vite.api-proxy.js`. Never put secrets or tokens in them. `.env.local` is git-ignored; `.env.example` is tracked. Variables are read only in `src/shared/config/env.js`. The app starts without a backend URL or Google client ID, but API requests are refused until `VITE_API_BASE_URL` is set, and Google sign-in stays unavailable without `VITE_GOOGLE_CLIENT_ID`. Restart the dev server after changing it.

## Development API proxy

**What it does.** In development the browser calls the same-origin path `/api/...` through the one shared Axios client (`VITE_API_BASE_URL=/api`), and the Vite dev server forwards exactly that prefix to your backend (`API_PROXY_TARGET`). Same origin means no CORS setup is needed locally. The proxy is development infrastructure only; **no backend endpoint or API contract exists yet**.

**Request flow.** `module code -> apiClient (baseURL /api) -> Vite dev server -> ^/api(/|?|end) matched -> backend (API_PROXY_TARGET)`. Methods, paths (with the `/api` prefix, no rewrite), query strings, bodies and request headers are forwarded; the backend's status, headers and body come back unchanged. TLS certificates are verified. Websockets are not proxied. `/login`, `/apiary` and every other frontend path are never intercepted.

**Where it lives.** `vite.api-proxy.js` (repository root, config-time Node code) exports a small Vite plugin used by `vite.config.js`. It is independent of any module: every feature module (authentication, projects, tasks, ...) uses the same proxy and the same `apiClient`; nothing needs to be added per module. `vite.config.js` stays an object export because `vitest.config.js` merges it. The plugin is active only for `vite` (dev server): it does nothing for `vite build`, `vite preview` or tests.

**Configure your backend target** (when the backend is available):

1. In `.env.local` (git-ignored) set `VITE_API_BASE_URL=/api` and `API_PROXY_TARGET=<backend origin>`: an `http` or `https` origin only, for example `http://localhost:<port>`. No path, query, credentials or fragment.
2. The dev server restarts by itself when `.env.local` or `vite.config.js` changes (stop and start it yourself if it does not).
3. Do not add a path rewrite unless the confirmed backend contract requires it; the `/api` prefix is forwarded as received.

**Calling the API from a module.** Import `apiClient` from `@/shared/lib/api/apiClient`, wrap calls in TanStack Query hooks, and handle failures with `normalizeApiError`; no module creates its own Axios instance or proxy.

**Errors and troubleshooting.** Proxy-generated errors are JSON with a `code`, and carry the `x-krify-dev-proxy` header (removed from upstream responses, so a backend cannot imitate it):

| Situation                                | Response                             | `normalizeApiError`              | Retried by queries?    |
| ---------------------------------------- | ------------------------------------ | -------------------------------- | ---------------------- |
| `API_PROXY_TARGET` empty or missing      | 503 `DEV_PROXY_TARGET_MISSING`       | `configuration`, with a fix hint | no                     |
| `API_PROXY_TARGET` invalid               | 503 `DEV_PROXY_TARGET_INVALID`       | `configuration`, with a fix hint | no                     |
| Backend not running or unreachable       | 502 `DEV_PROXY_UPSTREAM_UNREACHABLE` | `http`, status 502               | once (existing policy) |
| Backend answers with an error (4xx, 5xx) | the backend's own status and body    | `http`, original status          | existing policy        |

Mutations are never retried. If an `/api` call returns HTML, the request did not go through the proxy (wrong `VITE_API_BASE_URL`, or a stale server): restart the dev server. The dev server prints a startup line about the proxy state and a warning per failed upstream request (error code, method and path only). A real `Network Error` with no response means the dev server itself is not reachable.

**Production.** `vite build` contains no proxy, and `/api` is **not** an automatically working production base URL. Staging and production need a same-origin reverse proxy (for example Nginx or an ingress) that forwards `/api` to the backend and never answers `/api` paths with the SPA's `index.html` (the single-page fallback must exclude `/api`); alternatively build with an absolute `VITE_API_BASE_URL` and configure CORS on the backend. That infrastructure is not part of this repository yet. `vite preview` is not proxied either.

## Component preview (development only)

Run `npm run dev` and open `/__preview` to inspect the shared components and their states (variants, sizes, dialogs, long text) without a feature screen. It exists only in development: it is not in the production build, has no authentication, and is not linked from the app. Its code lives in `src/dev/` (see [Design system, section 21.4](design-system.md#214-development-preview)); add a section there when a new shared component needs a visual check. Shared code and modules must not import `src/dev` (ESLint enforces it).

### Developing without the backend

`/` is the guarded application route: it asks the backend who is signed in, so while the backend is unreachable it sends you to the login page, which stays usable and says "We cannot reach the server right now" with a Try again button (this is the intended handling; a network failure is never treated as signed in, and protected routes never render without a confirmed session). These routes need no backend and exist only under `vite`:

- `/login`: the real login page (a failed session check does not block it).
- `/__preview/admin`: the real `MainLayout` with the real Admin screens on fixture data (see [Admin screens](admin-screens.md)), without the guard. Its header user is a synthetic presentational label, not a session; the real `/admin` routes need a signed-in Org Admin.
- `/__preview/shell`: the real `MainLayout` shell, without the sign-in guard and without a user, with an empty content area, for building and reviewing screens in the real layout.
- `/__preview`: component preview. `/__preview/data-grid`: DataGrid and TaskGrid preview. `/__preview/project-list`: the Project List screen on fixture data (`?scenario=loading|error|empty`, `?columns=demo`, `?task=t2` opens Task Details, `?view=overview|board` opens that view), `/__preview/home` (the Home dashboard). Under `npm run dev` the real routes (`/`, `/spaces/:id`, `/projects/:id/...`) also show sample workspace data after sign-in; `VITE_WORKSPACE_DATA=api` shows what production shows (see [Work items](work-items.md#workspace-routes-and-the-data-source)).

They are removed from production builds (a test builds production and checks), and none of them signs anyone in or creates a session.

### DataGrid preview

With `npm run dev` running, `/__preview/data-grid` renders the production DataGrid (`src/shared/ui/data-grid`, see [DataGrid](data-grid.md)) and the work-items TaskGrid (`src/modules/work-items`, see [Work items](work-items.md)) with synthetic data. It is development-only and absent from the production build.

### Dependencies added for the DataGrid

- `@tanstack/react-virtual` 3.14.34 (production, MIT): row virtualization, used only by `useGridVirtualization.js`.
- `@dnd-kit/react` 0.5.3 (production, MIT; pre-1.0): drag and drop, used only by `src/shared/ui/data-grid/dnd/`. Pinned exactly; expect API changes before 1.0.
- `@playwright/test` 1.58.2 (development only, Apache-2.0; with `playwright` and `playwright-core` 1.58.2): browser tests. Exact-pinned so it matches the Chromium builds already installed.
- `@tanstack/react-table` was evaluated in the comparative proof of concept ([notes](datagrid-poc.md)) and removed; it is not used.

### Live sign-in checklist (pending the deployed backend)

1. Set `VITE_API_BASE_URL` (`/api` behind a same-origin proxy, or `https://<backend-domain>/api`), `API_PROXY_TARGET` for local development, and `VITE_GOOGLE_CLIENT_ID` (equal to the backend's `GOOGLE_OIDC_CLIENT_ID`).
2. The backend must list the frontend origin in `CORS_ORIGINS`/`APP_BASE_URL`, and the Google client must authorize it.
3. Sign in at `/login`: `POST /api/v1/auth/pms-login` returns 200 and sets `krify_session`; home loads and the header shows the user.
4. Reload: the session is restored by `GET /api/v1/me`.
5. A non-Krify, deactivated or unregistered account shows the matching message.
6. Sign out returns to `/login`; an expired session shows "Your session has expired".
7. Any `CSRF_REJECTED` or CORS error means the origin is missing from the backend allow-list. A direct (cross-origin) backend domain must be same-site, because the cookie is `SameSite=Lax`.

## Scripts

| Command                 | Description                                                                    |
| ----------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`           | Start the dev server                                                           |
| `npm run build`         | Production build to `dist/`                                                    |
| `npm run preview`       | Preview the production build                                                   |
| `npm run test:e2e`      | Playwright browser tests of the DataGrid preview (own dev server on port 5199) |
| `npm run lint`          | Run ESLint                                                                     |
| `npm run lint:fix`      | Run ESLint with auto-fix                                                       |
| `npm run format`        | Format all files with Prettier                                                 |
| `npm run format:check`  | Check formatting without writing                                               |
| `npm test`              | Run the test suite once                                                        |
| `npm run test:watch`    | Run tests in watch mode                                                        |
| `npm run test:coverage` | Run tests once and write a coverage report                                     |

## Project structure

The source is organized into two layers, following the approved Modular Monolith described in [Architecture](architecture.md):

- `src/app/`: the composition root: the entry point `main.jsx` (referenced from the root `index.html`), `App.jsx`, providers, routes (with route-path constants), layouts, pages and the Redux store.
- `src/shared/`: reusable infrastructure and UI: `config`, `lib` (`api`, `error`, `query`), `styles` and `ui`.
- `src/test/`: shared test setup (and the development API proxy integration tests).
- Repository root: `vite.config.js` (an object export, merged by `vitest.config.js`) and `vite.api-proxy.js`, the development-only API proxy plugin (config-time Node code, outside `src/` and the layers).

`src/modules/` holds the feature modules; so far only `auth` (the login page). Import across directories with the `@/` alias, for example `@/shared/ui/Button` or `@/app/routes/routePaths`.

## Architecture rules and lint violations

`npm run lint` enforces basic dependency boundaries between `src/app`, `src/shared` and (later) `src/modules`. A violation is reported by `no-restricted-imports` or `no-restricted-syntax` with a message starting with **"Architecture rule:"**, which says what is not allowed and what to do instead.

| If the message says...                                   | Resolve it by...                                                                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `shared` code must not import the application layer      | Moving the code into `src/shared`, or passing what it needs in from `src/app` through props or function arguments.               |
| `shared` code must not import business modules           | Keeping reusable code in `src/shared` and letting the module import it.                                                          |
| Production code must not import test-only infrastructure | Keeping test helpers in test files only.                                                                                         |
| Infrastructure must stay independent of presentation     | Keeping UI-specific code in `src/shared/ui` or `src/app` and making it depend on the config, API or query code, not the reverse. |
| A module must not import the application layer           | Moving the shared piece into `src/shared`, or having `src/app` pass it to the module.                                            |

Do not silence these errors with `eslint-disable`. The one approved exception, `ErrorBoundary` importing `ErrorFallback`, is built into the configuration; any other exception needs an explicit decision recorded in [Architecture](architecture.md#9-dependency-enforcement).

The rules check import specifiers, not resolved paths, so they have limits: variable dynamic imports are not analysed, test files are not covered, relative paths are matched heuristically, and circular dependencies are not detected. Those remain review conventions; see [Known limitations](architecture.md#95-known-limitations).

## Design tokens

Semantic colors are defined once, in `src/shared/styles/theme.css`, and used as Tailwind utilities: `bg-brand`, `text-fg`, `text-fg-muted`, `bg-page`, `bg-surface`, `border-border-control`, `outline-focus`, `text-danger` and so on. Type sizes, spacing, radii, control heights, icon sizes and shadows use Tailwind's built-in utilities, which equal the approved scale.

- Use the semantic utility, never a copied hex value or an arbitrary value such as `bg-[#0052ff]`.
- Keep muted text on page and surface backgrounds only; use secondary text on selected and feedback backgrounds.
- Keep the 2 px focus-ring offset, and use `border-border-control` (not the decorative `border-border`) for form controls.
- To change a color, edit it in `theme.css` and re-check its contrast. The procedure, the full token table and the verification are in [Design system, section 13](design-system.md#13-implemented-in-phase-b22). The values are provisional defaults, not designer-confirmed.

## Tailwind class detection

The shared stylesheet (`src/shared/styles/index.css`, which also imports `theme.css`) tells Tailwind which files to scan for class names: everything under `src/` and `index.html`, excluding colocated `*.test.js` and `*.test.jsx` files and `src/test/`. Future business modules under `src/modules/` are picked up automatically. Documentation and README examples are never scanned, so a class that appears only in a document or only in a test will not exist in the production CSS.

- If you add production source **outside** `src/`, add an `@source` line for it in that stylesheet.
- If you introduce another test naming pattern (for example `*.spec.jsx`), add it to the `@source not` exclusions.
- If a class works in tests but is missing in the browser, check that a production file (not only a test) uses it.

Details and limitations: [Design system, section 12.7](design-system.md#127-tailwind-source-detection).

### Styling shared components

Shared UI components use the semantic tokens (for example `bg-brand`, `text-fg-muted`, `border-border-control`), never raw palette colors or hex values, except the documented provisional danger hover shades. To change how components look, edit `theme.css`. Details: [Design system, section 14](design-system.md#14-implemented-in-phase-c-reusable-component-styling).

### Feature modules

Business features live in `src/modules/<name>/` (the first is `auth`). A module exposes only what other code may use through its `index.js` (named exports), imports from `shared` and its own files, never from `@/app`, and has its tests colocated. The route is declared in `src/app/routes/AppRoutes.jsx` and imports the page from `@/modules/<name>`. Public pages (such as `/login`) sit outside `MainLayout`; see [Design system, section 20](design-system.md#20-implemented-in-phase-11-login-page-modulesauth).

### Building pages for the application shell

`MainLayout` renders the header, both sidebars and the single `<main>`, and shows only the implemented Home destination. To add a page: render content only (no `<main>`, no `min-h-screen`, no fixed heights; use `min-h-full` to fill the area), add its route as a child of `MainLayout`, and add its navigation entry in `MainLayout.jsx` (the `HOME_ITEM` pattern) only once its label and route are confirmed; the active item is derived from the router, so there is no selection state to update. One shell serves every role: the primary icon rail lists the areas (Home, and Administration for an Org Admin only) and the secondary sidebar lists the current area's links (a tree, see below). `src/app/layouts/appNavigation.js` builds the rail from the user and the route; `AuthenticatedLayout` is the single signed-in shell, and `/admin` is guarded by `RequireAdmin` where the route is declared (hiding the tab is UX, the backend authorizes). An Admin landing on `/` goes to `/admin`; choosing Home in the rail passes `WORKSPACE_VISIT_STATE`, so the workspace opens instead and a refresh keeps it. **Navigation tree.** The secondary sidebar is the shared, controlled `shared/ui/nav-tree/NavTree` (WAI-ARIA tree: arrow keys, Right/Left to expand and collapse, Home/End, one tab stop; hover and focus reveal each row's actions and a More menu; long names truncate with a tooltip). It owns no data, routes or persistence. `app/layouts/WorkspaceNav.jsx` feeds it: the spaces come from the Spaces API through `useSidebarSpaces` (a 30-space page, "Show more spaces" loads the next cursor page, never all at once), `workspaceTree.js` builds the nodes (Admin: Dashboard, Members, Spaces > space > its projects and Add project, All Projects; workspace: Home, Spaces, All Projects), and which nodes are open is kept per user in localStorage (`krify.nav.open.<userId>`). A direct visit to a space opens Spaces and that space. The backend has no project resource, so a space shows its `projectCount`, "Add project" and "All Projects" (for a Member) are disabled with a tooltip, and real projects appear only in the development preview (`/__preview/admin`, sample projects; `?samples=off` shows the production state). A Member's spaces only expand: there is no Member space screen yet.

Admin screens, their APIs and previews: [Admin screens](admin-screens.md). Details: [Design system, section 18](design-system.md#18-implemented-in-phase-e-application-shell-mainlayout).

## Daily workflow

1. Read the relevant section of the [Frontend foundation](frontend-foundation.md) and follow its conventions (`@/` imports, default exports for components, named exports for utilities, no barrel files).
2. Search for existing components, utilities and services before creating new ones.
3. Write the code and a colocated test next to it (see the [Testing guide](testing-guide.md)).
4. Before considering the work done, run all three gates:

```bash
npm run lint
npm test
npm run build
```

`npm run format:check` should also pass; `npm run format` fixes formatting.

## Process hygiene

- Start one dev server at a time. If port 5173 is taken, Vite picks the next free port; check what is already listening instead of assuming.
- Stop your own dev or preview server with Ctrl+C in its terminal. Do not stop processes you did not start, and never kill by port or by process name.
- `dist/` and `coverage/` are generated and git-ignored. Do not edit or commit them.

## Contributing changes

- Keep changes small and single-purpose; stage files by explicit name rather than `git add .`.
- Do not add dependencies without a clear need and review. Never bypass dependency conflicts with `--force` or `--legacy-peer-deps`.
- Run `npm audit` to inspect advisories; do not run `npm audit fix` blindly, as it changes the lockfile.
- No remote repository is configured yet; the branching and review process is an [open decision](frontend-foundation.md#team-lead-review-summary).

## Troubleshooting

### `Invalid hook call` inside `BrowserRouter` in development

- **Observed:** once, during Phase 3 verification, a manual page reload shortly after the first dev-server start threw `Invalid hook call` / `Cannot read properties of null (reading 'useRef')` from `BrowserRouter`. The stack mixed two different `?v=` versions of Vite's pre-bundled dependencies.
- **Suspected cause (not confirmed):** the dev-server cache predated the `react-router` import. Vite logged `dependency optimized: react-router` and `optimized dependencies changed. reloading` after startup, and the browser likely mixed modules from the old and new dependency graphs.
- **Checked:** only one copy of React exists (`react` and `react-dom` 19.3.1, all dependents deduped), and `react-router` 8.5.3 supports that React version.
- **Verification:** the error was **not reproduced** in two independent `vite --force` sessions. In each, `/`, an unknown URL, refreshes of both, Back to Home, and browser back/forward all worked, with no console errors and no late dependency optimization in the Vite log.
- **Remaining uncertainty:** the original stale-cache condition was not recreated, so the cause is a hypothesis. No Vite config change was made. If it ever recurs, `optimizeDeps.include: ['react-router']` in `vite.config.js` is a candidate fix to evaluate.
- **If you see it:** restart the dev server with a forced dependency re-optimization, then hard-reload the browser tab:

```bash
npm run dev -- --force
```
