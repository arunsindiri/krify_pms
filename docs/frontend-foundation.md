# Krify PMS — Frontend Foundation

Architecture and conventions of the Krify PMS frontend foundation. This is the reference for **what exists, why it is shaped this way, and what is deliberately not built yet**.

Related documents: [Architecture](architecture.md) · [Development guide](development-guide.md) · [Testing guide](testing-guide.md) · [README](../README.md)

> **Status:** a foundation only. There are no business features, no authentication, no backend integration, and no CI/CD. The foundation is tested and documented, but it is **not claimed to be production-ready** (see [Known limitations](#known-limitations)).

## Architecture status

The architecture has two parts that must not be confused: what is **approved** and what is **physically in place**.

| Aspect                          | Status                                                                                                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved target architecture    | A domain-oriented **Modular Monolith** in one React application: `app`, `shared` and `modules` layers. Conventions and dependency rules are in [Architecture](architecture.md).                                                                                                                                           |
| Completed migration steps       | **Shared layer** (Phases A.1.1 and A.1.2): infrastructure in `shared/config`, `shared/lib/api`, `shared/lib/query`; UI, error components and styles in `shared/ui`, `shared/lib/error`, `shared/styles`. **Application layer** (Phase A.1.3): entry files, providers, routes, layouts, pages and the store in `src/app/`. |
| Pending migration steps         | None. The folder migration, dependency enforcement (including module public-interface enforcement) and the first modules are done. Cycle detection is not automated.                                                                                                                                                      |
| Unconfirmed business boundaries | Business boundaries beyond `auth`, `admin` and `work-items` are not decided (spaces and projects wait for backend APIs).                                                                                                                                                                                                  |
| Not in place                    | Live validation against the deployed backend, spaces and projects screens (no backend API), the Project List in production (no backend API), and cycle-detection tooling.                                                                                                                                                 |

The existing foundation has now been physically organized into `app` and `shared`. The sections below describe the **current physical structure**; where a section still mentions an older responsibility-based folder name, it refers to the original Phase 2 plan.

## Overview

The application is a Vite-built React 19 single-page app. One composition root wires the shared infrastructure once; everything else is a placeholder for later features.

```mermaid
flowchart TD
  main["app/main.jsx"] --> SM["StrictMode"]
  SM --> EB["ErrorBoundary<br/>(last-resort fallback)"]
  EB --> AP["AppProviders"]
  AP --> RX["Redux Provider (store)"]
  RX --> QC["QueryClientProvider (queryClient)"]
  QC --> BR["BrowserRouter"]
  QC -.dev only.-> DT["ReactQueryDevtools"]
  BR --> App["App"]
  App --> AR["AppRoutes"]
  AR --> ML["MainLayout (application shell)"]
  ML --> FP["FoundationPage  /"]
  AR --> NF["NotFoundPage  *"]
```

Shared singletons, each created in exactly one place (paths are current, after the shared-infrastructure migration):

```mermaid
flowchart LR
  env["shared/config/env.js<br/>(only reader of VITE_*)"] --> api["shared/lib/api/apiClient.js<br/>(Axios instance)"]
  api --> err["shared/lib/api/apiError.js<br/>(normalizeApiError)"]
  qc["shared/lib/query/queryClient.js<br/>(retry policy, defaults)"]
  st["app/store/store.js<br/>(Redux, empty reducer)"]
```

The Axios client, query client and store are **not yet connected to each other**: there are no API services, query hooks or slices. That wiring is future work and is described as convention only in the sections below.

## Tech stack

React · JavaScript (JSX) · Vite · Tailwind CSS v4 · React Router · Redux Toolkit · React Redux · Axios · TanStack Query (+ Devtools) · Lucide React · ESLint · Prettier

## Folder structure

Directories are created only when they contain real files. The structure below is the **current physical structure**: the existing foundation organized into `src/app/` (composition) and `src/shared/` (reusable infrastructure and UI), following the approved Modular Monolith in [Architecture](architecture.md). The `modules` layer has three modules: `auth`, `admin` and `work-items` (see [Architecture](architecture.md#912-the-admin-module)); other business module boundaries are not decided.

### Implemented (current)

```
src/
├── app/
│   ├── layouts/
│   │   ├── AppHeader.jsx      # Application header (Phase D.1)
│   │   ├── PrimarySidebar.jsx # Primary icon sidebar (Phase D.2)
│   │   ├── SecondarySidebar.jsx # Secondary sidebar (Phase D.3)
│   │   └── MainLayout.jsx     # Application shell: header, both sidebars, <main> and <Outlet /> (Phase E)
│   ├── pages/
│   │   ├── FoundationPage.jsx # Foundation screen (route: /)
│   │   └── NotFoundPage.jsx   # 404 screen (route: *)
│   ├── providers/
│   │   └── AppProviders.jsx   # Application-wide provider composition
│   ├── routes/
│   │   ├── AppRoutes.jsx      # Centralized route definitions
│   │   └── routePaths.js      # Centralized route path constants (HOME, LOGIN, NOT_FOUND)
│   ├── store/
│   │   └── store.js           # Single Redux store (temporary minimal root reducer)
│   ├── App.jsx                # Root component: renders AppRoutes
│   └── main.jsx               # Entry point: StrictMode > ErrorBoundary > AppProviders > App
├── modules/
│   └── auth/              # Login page (Phase 1.1): index.js, login.css, assets/, pages/, components/
├── shared/
│   ├── config/
│   │   └── env.js             # Single place that reads environment variables
│   ├── lib/
│   │   ├── api/
│   │   │   ├── apiClient.js   # The single shared Axios instance
│   │   │   └── apiError.js    # API error normalization utility
│   │   ├── error/
│   │   │   └── ErrorBoundary.jsx # React Error Boundary (class component)
│   │   └── query/
│   │       └── queryClient.js # Single TanStack QueryClient (defaults and retry policy)
│   ├── styles/
│   │   ├── index.css          # Tailwind entry: source detection, Inter @font-face, imports theme.css
│   │   └── theme.css          # Design tokens (@theme): semantic colors and the Inter font token
│   └── ui/
│       ├── Button.jsx         # Native button: variants, sizes, loading state
│       ├── Checkbox.jsx       # Native checkbox with label, helper and error text
│       ├── ErrorFallback.jsx  # Full-page fallback with manual "Try again"
│       ├── ErrorState.jsx     # Generic error presentation with optional retry
│       ├── Input.jsx          # Native input with label, helper and error text
│       ├── Select.jsx         # Native select with label, helper and error text
│       ├── Spinner.jsx        # Loading indicator
│       └── Textarea.jsx       # Native textarea with label, helper and error text
└── test/
    ├── setup.js               # Shared Vitest setup (jest-dom matchers, DOM cleanup)
    └── setup.test.jsx         # Verifies the setup and isolation settings
```

The Vite entry point is `/src/app/main.jsx`, referenced by the script tag in the root `index.html`. `src/test/` stays where it is as test tooling, not application code.

Every source module has a colocated `*.test.js` / `*.test.jsx` file next to it (not shown above). Root files: `vitest.config.js` (test configuration) and `docs/` (this documentation).

### Planned (older foundation plan, partly superseded)

This tree is the original Phase 2 plan. For the approved target (`app`, `shared`, `modules`) and the folder-by-folder mapping, see [Architecture](architecture.md#3-current-to-target-folder-mapping). It is kept as the record of which responsibility folders were planned.

```
src/
├── assets/            # Static images, icons, fonts imported by code
├── components/
│   ├── ui/            # (migrated to shared/ui) Seven primitives; further primitives only when needed
│   └── common/        # (migrated: ErrorFallback to shared/ui, ErrorBoundary to shared/lib/error)
├── layouts/           # (migrated to app/layouts) MainLayout only; other layouts are planned
├── pages/             # (migrated to app/pages) Route-level screens and page composition
├── routes/            # (migrated to app/routes) Route config; guards are planned
├── store/             # (migrated to app/store) Redux Toolkit store; slices are planned
├── services/
│   └── api/           # (migrated to shared/lib/api) Axios setup; resource-specific API functions are planned
├── queries/           # (migrated to shared/lib/query) QueryClient; query keys and query/mutation hooks are planned
├── providers/         # (migrated to app/providers) Application-level provider composition
├── hooks/             # Cross-cutting reusable hooks
├── utils/             # Pure reusable utility functions
├── constants/         # (retired) route paths moved to app/routes/routePaths.js
├── config/            # (migrated to shared/config) App configuration and environment access
├── styles/            # (migrated to shared/styles) global and Tailwind styles
├── App.jsx            # (migrated to app/App.jsx)
└── main.jsx           # (migrated to app/main.jsx)
```

### Directory responsibilities and admission rules

| Directory          | Responsibility                                                                  | Keep out                                                                      |
| ------------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `assets`           | Static files imported by code                                                   | Files that must keep a fixed URL (use `public/`)                              |
| `shared/ui`        | Generic primitives (buttons, inputs, modals) independent of PMS business logic  | Business rules, API calls, store access                                       |
| `app/layouts`      | Reusable page/app shells that compose children                                  | Data fetching, business logic                                                 |
| `app/pages`        | Route-level screens; compose components and hooks                               | Reusable pieces used by several pages                                         |
| `app/routes`       | Route configuration and guards (path constants live in `routePaths.js` there)   | Page UI. Guards are UX only; backend authorization is authoritative           |
| `app/store`        | Redux Toolkit store and slices for shared client state                          | Server data owned by TanStack Query                                           |
| `shared/lib/api`   | Axios configuration and resource-specific API functions                         | React, hooks, TanStack Query, UI concerns                                     |
| `shared/lib/query` | TanStack Query client config (query keys and hooks will live with their module) | Raw Axios calls (normally go through `shared/lib/api`; see API communication) |
| `app/providers`    | Composition of application-level providers only                                 | Store or query configuration (those live in `app/store` / `shared/lib/query`) |
| `hooks`            | Reusable hooks that fit no more specific folder                                 | Hooks used by only one component, query hooks (they belong with their module) |
| `utils`            | Pure functions with no React, no side effects, no environment access            | Anything stateful or tied to the DOM or env                                   |
| `constants`        | _(Retired.)_ Route paths moved to `app/routes/routePaths.js`                    | Add shared constants to `shared/` only when a real need appears               |
| `shared/config`    | App-specific configuration; the single place that reads `import.meta.env`       | Static business constants (keep them in `shared/` constants only when needed) |
| `shared/styles`    | Global styles and Tailwind entry                                                | Component-specific styles (use Tailwind utilities in the component)           |

`hooks`, `utils` and `shared/config` must not become miscellaneous dumping grounds. Before adding to one, check it meets the rule above.

## Conventions

### File naming

| Kind                                                     | Convention                                          |
| -------------------------------------------------------- | --------------------------------------------------- |
| Components, pages, layouts, providers                    | `PascalCase.jsx`                                    |
| Custom hooks                                             | `useThing.js`                                       |
| Services, utilities, config, query modules, Redux slices | `camelCase.js`                                      |
| Shared constant identifiers                              | `UPPER_SNAKE_CASE` where appropriate                |
| Tests                                                    | Match the source name plus `.test.js` / `.test.jsx` |

Prefer one primary exported component per file; small private helper components in the same file are fine.

### Exports

- Default exports for primary React components and pages.
- Named exports for hooks, utilities, services, constants, and config.
- These are conventions, not rigid rules. Avoid unnecessary barrel (`index.js`) files. **Controlled exception:** a future business module's `index.js` may serve as that module's explicit public interface, using named exports only and no wildcard (`export *`) re-exports. No module exists yet, so no such file exists.

### Imports

- Use the `@/` alias (maps to `src/`) for cross-directory imports.
- Use relative imports for closely related files in the same directory.
- Avoid deeply nested relative paths (`../../../`) and circular dependencies.
- Prefer explicit imports.

### Reusability

- Search for existing components, hooks, and utilities before creating new ones.
- Keep generic UI independent of business logic; prefer composition over abstraction.
- Extract only after real repetition; no abstractions without a requirement.
- Avoid hardcoded configuration values.
- Use centralized route paths once routing exists.
- Keep application entry points simple.

### State management boundaries

| Kind                                   | Tool                     |
| -------------------------------------- | ------------------------ |
| Local component state                  | React (`useState`, etc.) |
| Shared client state                    | Redux Toolkit            |
| Server state (fetch, cache, mutations) | TanStack Query           |
| Shareable navigation/filter state      | URL parameters           |

Never duplicate server data in Redux.

### API communication

- Axios is the HTTP transport layer only.
- API services in `shared/lib/api` are independent of React and TanStack Query.
- Presentation components must not call Axios directly.
- Prefer query and mutation hooks for normal server-state operations; they call functions from `shared/lib/api`. Under the approved architecture these hooks will live with their business module; none exist yet.
- This is a default, not an absolute rule. Justified exceptions (file downloads, streaming, specialised integrations) are allowed when needed. Such code should still use `shared/lib/api` for transport and avoid calling Axios from presentation components.
- None of these exceptions or any API integration is implemented yet.
- Do not invent endpoints, response shapes, or auth mechanisms before a backend contract is confirmed.

### Configuration

- Application-specific environment variables are read only inside `shared/config`.
- Vite built-in flags (e.g. `import.meta.env.DEV`) may be used directly when justified.
- Keep static constants separate from environment-dependent `shared/config`.
- Do not invent roles, permissions, storage keys, or business constants before requirements are confirmed.

## Routing

### Implemented (current)

React Router (`react-router` 8.x) is used in **declarative mode**: `BrowserRouter` with `Routes` and `Route`. `createBrowserRouter` / `RouterProvider` and data APIs (loaders, actions) are not used.

| Path     | Component                   | Layout       | Notes                                                |
| -------- | --------------------------- | ------------ | ---------------------------------------------------- |
| `/`      | `FoundationPage`            | `MainLayout` | Foundation screen                                    |
| `/login` | `LoginPage` (module `auth`) | none         | Public login page; no authentication yet (Phase 1.1) |
| `*`      | `NotFoundPage`              | none         | 404 for unknown URLs, links to `/`                   |

Route hierarchy (`src/app/routes/AppRoutes.jsx`):

```
AppRoutes
├── MainLayout (pathless layout route)
│   └── /  → FoundationPage
├── /login → LoginPage   (module auth; public, outside MainLayout)
└── *  → NotFoundPage   (outside MainLayout)
```

- **Mounting location:** `src/app/providers/AppProviders.jsx` mounts the single `BrowserRouter` (inside the Redux and TanStack Query providers); `src/app/App.jsx` renders `AppRoutes` as its child. `main.jsx` only initializes React. Keep exactly one router; do not add a second one. See [Application providers](#application-providers).
- **Route definitions:** all in `src/app/routes/AppRoutes.jsx`.
- **Path constants:** `src/app/routes/routePaths.js` exports `ROUTE_PATHS`. Use it in route definitions and in every `Link` / `navigate` call; do not hardcode path strings.
- **Navigation flow:** unknown URL → `*` route → `NotFoundPage` → "Back to Home" (`Link` to `ROUTE_PATHS.HOME`) → `/`. `Link` navigates client-side with no page reload.

### Adding a route

1. Add a constant to `ROUTE_PATHS` (only for routes that are actually implemented).
2. Create the page in `src/app/pages/` as `PascalCase.jsx` with a default export.
3. Add one `<Route path={ROUTE_PATHS.X} element={<Page />} />` in `AppRoutes.jsx`: **inside** the `<Route element={<MainLayout />}>` block for pages that belong in the application, or outside it for standalone pages (like the 404). React Router ranks routes by specificity, but keep the `*` route last for readability.
4. Link to it with `<Link to={ROUTE_PATHS.X}>`.

### Planned (not implemented)

- **More nested routes:** add further layouts only when real pages need them (see [Layouts](#layouts)). Dynamic and nested paths nest naturally under a layout route.
- **Dynamic routes:** add parameterised paths (for example `/things/:thingId`) as constants, read with `useParams`. Introduce a path builder only when repeated use justifies it.
- **Protected routes:** guard routes via a wrapper route element once the authentication strategy is decided. Guards are UX only; backend authorization is authoritative. A 403 page is deferred until authorization requirements exist.
- **Lazy loading:** `React.lazy` with `Suspense` per route, only when bundle size or page count justifies it.

### Production hosting: SPA fallback required

`BrowserRouter` uses real URL paths. Direct access or refresh on a non-root URL (for example `/unknown`) only works if the production host serves `index.html` for all unknown paths (SPA fallback / rewrite to `/index.html`). Without it, the host returns its own 404. Vite's dev server already does this. Production hosting is **not configured** in this phase.

## Redux Toolkit

### Implemented (current)

A single Redux store is configured and provided to the app. It holds **no state yet**.

- **Store:** `src/app/store/store.js` exports one `store` created with `configureStore`. Keep it independent of React components. Import it only where the `Provider` is mounted.
- **Provider mounting:** `src/app/providers/AppProviders.jsx` mounts exactly one React Redux `Provider` (the outermost provider) using the `store` from `store.js`. See [Application providers](#application-providers). Do not add a second one.
- **Minimal root reducer (temporary):** the store uses `const rootReducer = (state = {}) => state`, so the initial state is `{}`. `reducer: {}` is avoided because an empty reducer map makes Redux warn. Replace or extend this reducer with real slice reducers when the first genuine shared client-state requirement arrives. No slices, selectors, or custom hooks exist yet.
- **DevTools:** `devTools: import.meta.env.DEV`, so Redux DevTools is enabled in development and disabled in production builds. This is a configuration setting; the browser extension is not required.
- **Middleware:** Redux Toolkit's defaults are preserved (thunk, plus the serializability and immutability checks in development). No custom middleware or enhancers.

### Adding a slice (when a real requirement exists)

1. Create the slice with `createSlice`, for example `src/app/store/<name>Slice.js` (`camelCase.js`), exporting the reducer as default and actions as named exports.
2. Register it in `store.js`, replacing the temporary reducer: `reducer: { <name>: <name>Reducer }`.
3. Read state with `useSelector` and dispatch with `useDispatch`. Prefer these standard hooks; add wrappers only when they give a concrete benefit.
4. Define a selector next to the slice only when it is reused or derives data; avoid speculative selectors.

### Rules

- **Serializable only:** keep state and actions serializable. Do not store functions, promises, DOM elements, class instances, or raw Axios responses.
- **Genuinely shared client state only**, for example shared sidebar visibility or UI preferences (not implemented). Do not persist authentication tokens in Redux or storage.
- **Boundaries:** local component state for form inputs, dropdowns, and per-component modals; URL parameters for shareable navigation and filter state; TanStack Query for server state (never copy it into Redux); Axios is only the HTTP transport (see the Axios section).

## Axios (HTTP client)

### Implemented (current)

Axios is the HTTP transport layer. One shared instance is configured; no endpoints exist yet.

- **API client:** `src/shared/lib/api/apiClient.js` exports `apiClient`, created once with `axios.create`. It has no React, Redux, or TanStack Query dependency and sends no request when imported.
- **Environment:** `src/shared/config/env.js` exports `env.apiBaseUrl`, read from `VITE_API_BASE_URL`, and `env.googleClientId`, read from `VITE_GOOGLE_CLIENT_ID` (both trimmed; empty string when missing or blank). No backend hostname, port, or API prefix is assumed.
- **Configure the base URL:** copy `.env.example` to `.env.local` (git-ignored). In development use `VITE_API_BASE_URL=/api` (a relative base URL; the Vite dev proxy forwards it to `API_PROXY_TARGET`, see [Development API proxy](development-guide.md#development-api-proxy)). An absolute URL also works. The real backend URL has not been provided yet. Restart the dev server afterwards. Never put secrets, credentials, or tokens in `VITE_*` variables: they are public in the browser bundle.
- **Missing base URL:** the app (foundation and 404 pages) starts and works normally. A request attempted without a base URL is rejected **before anything is sent**, with an `AxiosError` whose code is `ERR_API_BASE_URL_MISSING` and whose message says to set `VITE_API_BASE_URL`. This prevents accidental requests to the Vite dev server when nothing is configured. A relative base URL such as `/api` is valid; with `/api`, the development proxy plugin answers `/api` requests itself (503 JSON) when its target is missing or invalid, so they never fall through to the SPA's HTML. The guard checks the merged request config, so an explicit per-request `baseURL` is honoured; an absolute URL with no base URL configured is also refused.
- **Timeout:** 15000 ms by default. Override per request: `apiClient.get(url, { timeout: 60000 })`.
- **Defaults not set on purpose:** no global `Content-Type` (so `FormData` and file uploads work), no `withCredentials`, no auth headers, no retries.
- **Interceptor strategy:** exactly one request interceptor, the base-URL guard above. There is no response interceptor: responses keep the normal Axios contract (`status`, `headers`, `data`, and so on), and `response.data` is not unwrapped. Interceptors are registered once in `apiClient.js`, never from components. No 401/403 redirects, notifications, token handling, or logging.

### API error normalization

`normalizeApiError(error)` in `src/shared/lib/api/apiError.js` turns any thrown value into a small object. Call it explicitly where an error is handled. It never throws, never mutates the error, and ignores the response body, so it makes no assumption about a backend error format and exposes no payloads or request config.

| `kind`          | When                                                    | Extra fields              |
| --------------- | ------------------------------------------------------- | ------------------------- |
| `http`          | The server responded with an error status               | `status`, `code` (if any) |
| `network`       | No response (connection refused, offline, CORS, DNS)    | `code` (if any)           |
| `timeout`       | The request exceeded its timeout                        | `code`                    |
| `canceled`      | The request was aborted (for example via `AbortSignal`) | `code`                    |
| `configuration` | Missing base URL or an invalid Axios option             | `code`                    |
| `unknown`       | Anything that is not an Axios error                     | none                      |

`message` is a short safe description. Keep the original error for rethrowing: normalization is for display and decisions, so Axios rejection and cancellation behaviour is preserved.

### Request cancellation

Pass the standard `AbortSignal` through the request config: `apiClient.get(url, { signal })`. There is no global `AbortController`. A cancelled request rejects with a `CanceledError`; `normalizeApiError` reports it as `kind: 'canceled'`, distinct from failures.

### Future API service conventions (not implemented)

Service functions will reuse `apiClient`, stay independent of React, Redux, and TanStack Query, accept a `signal`, and define response handling from the real API contract. The endpoint below is illustrative only, not a confirmed backend contract:

```js
import { apiClient } from '@/shared/lib/api/apiClient'

export const getProjects = ({ signal } = {}) => {
  return apiClient.get('/projects', { signal })
}
```

Components should normally reach server data through TanStack Query hooks, not raw Axios calls. TanStack Query is now configured (see [TanStack Query](#tanstack-query)): its query function receives a `signal` that can be passed straight to the service, and retry decisions belong to TanStack Query, not Axios.

### Security considerations

- `VITE_*` variables are public; never store secrets in them.
- No auth tokens are read, stored, or attached. The authentication strategy is undecided and `withCredentials` stays off until a backend contract requires it.
- Do not log request headers, credentials, or payloads.
- Hiding UI is not security; the backend is authoritative for authorization.

### Deferred

Authentication and token handling, refresh logic, 401/403 handling, Axios-level retries (retry policy lives in TanStack Query), and resource-specific services.

## TanStack Query

### Implemented (current)

TanStack Query (`@tanstack/react-query` 5.x) is the server-state layer. The infrastructure is in place; there are **no query hooks, query keys, or API calls yet**, and nothing is fetched at startup.

- **QueryClient:** `src/shared/lib/query/queryClient.js` exports one `queryClient`, created at module level so it is stable across renders. Do not create another.
- **Provider mounting:** `src/app/providers/AppProviders.jsx` mounts exactly one `QueryClientProvider` inside the Redux `Provider` and around `BrowserRouter`. See [Application providers](#application-providers). Do not add a second provider.
- **DevTools:** `ReactQueryDevtools` is rendered only when `import.meta.env.DEV` is true, inside the provider, closed by default. In a production build the DevTools component is not rendered **and** its code is not in the bundle (verified: its `tsqd` markers are absent from the built JavaScript).

### Global defaults

| Setting                | Value              | Meaning                                                         |
| ---------------------- | ------------------ | --------------------------------------------------------------- |
| `staleTime`            | 60 000 ms (1 min)  | Data counts as fresh; no refetch while fresh                    |
| `gcTime`               | 300 000 ms (5 min) | Unused cache entries are kept this long, then garbage-collected |
| `refetchOnWindowFocus` | `true`             | Stale active queries refetch when the tab regains focus         |
| `refetchOnReconnect`   | `true`             | Stale active queries refetch when the network reconnects        |
| `retry` (queries)      | custom predicate   | At most one retry, transient failures only (below)              |
| `retry` (mutations)    | `false`            | Writes are never retried automatically                          |

**`staleTime` vs `gcTime`:** `staleTime` controls when cached data is considered out of date and refetched in the background. `gcTime` controls how long data nobody is using stays in memory. Data can be stale but still cached and shown instantly while it refreshes.

No polling or `refetchInterval`, persistence, hydration, or offline storage is configured. Any option can be overridden per query or mutation.

### Retry policy

A failed query is retried **at most once**, using the existing error classification from `normalizeApiError`:

- **Retried:** network errors, timeouts, and HTTP 502, 503, 504.
- **Not retried:** cancellations, configuration errors (including a missing API base URL), all other HTTP statuses (400, 401, 403, 404, 409, 422, 429, 500, and so on), and unexpected non-Axios errors.

429 is not retried until a rate-limit contract exists. There is no authentication recovery. Mutations are never retried. Configure query-specific `retry` later when real backend contracts require it. There is no retry mechanism in Axios.

### Future Axios integration

```
Page or component → query hook → API service function → apiClient (Axios) → backend
```

Illustrative only (the endpoint and key are not a confirmed contract):

```js
export const getProjects = async ({ signal } = {}) => {
  const response = await apiClient.get('/projects', { signal })
  return response.data
}

useQuery({
  queryKey: ['projects'],
  queryFn: ({ signal }) => getProjects({ signal }),
})
```

- Pass TanStack Query's `signal` to Axios so cancelled queries abort the HTTP request. Do not swallow cancellations.
- Keep service functions independent of React and Redux. Use the single `apiClient`; never create a second HTTP client or a default `queryFn` that guesses endpoints.
- Return data according to confirmed backend contracts; keep errors meaningful (`normalizeApiError` for display).
- Never copy query data into Redux.

### Query key conventions (not implemented)

Keys are arrays, serializable, and uniquely identify the data. Include resource ids, filters, pagination, sorting, and any user or tenant scope that changes the result, so invalidation can target them. Never put secrets or tokens in keys. Illustrative only:

```js
;['projects']
;['projects', projectId]
;['projects', 'list', { status, page }]
```

No key factories or `queryKeys.js` exist until real queries do.

### Invalidation and mutations (conventions)

- Use `useMutation` for create, update, and delete operations. Do not assume writes are idempotent; they are not retried.
- After a successful mutation, invalidate the affected queries with `queryClient.invalidateQueries({ queryKey })` (active queries refetch; inactive ones are marked stale).
- Update cached data directly (`setQueryData`) only when the response contract justifies it.
- Use optimistic updates only when rollback and concurrency behaviour are understood.

### State management boundaries

| Concern                                                 | Tool           |
| ------------------------------------------------------- | -------------- |
| Server data: fetching, caching, mutations, invalidation | TanStack Query |
| Genuinely shared client state                           | Redux Toolkit  |
| Component-specific state and form inputs                | React state    |
| Shareable filters, navigation, pagination               | URL parameters |
| HTTP transport, request config, cancellation            | Axios          |

Do not duplicate server data across Redux and TanStack Query.

### Future logout and account switching (not implemented)

When authentication exists, logout and account switching must cancel in-flight requests (`queryClient.cancelQueries()`) and remove user-scoped cached data (`queryClient.clear()` or targeted `removeQueries`), and reset related Redux state, so one user's data is never shown to another.

### Deferred

Business query hooks and keys, mutations, authentication-aware cache cleanup, query persistence, offline support, optimistic updates, and global loading/error UI.

## Application providers

### Implemented (current)

All application-wide React providers are composed in one component, `src/app/providers/AppProviders.jsx`. This is composition only; it creates nothing and holds no state or effects.

**Initialization flow and hierarchy:**

```
app/main.jsx
└── StrictMode
    └── ErrorBoundary
        └── AppProviders
            └── Redux Provider
                └── QueryClientProvider
                    ├── BrowserRouter
                    │   └── App
                    │       └── AppRoutes
                    │           ├── MainLayout (pathless layout route, renders <Outlet />)
                    │           │   └── FoundationPage
                    │           └── NotFoundPage (outside MainLayout)
                    └── ReactQueryDevtools (development only, closed initially)
```

`ErrorBoundary` sits outside `AppProviders` so that a rendering failure in the provider tree can still show the fallback (see [Common error handling](#common-error-handling)).

**Ordering and reasoning:** Redux is outermost because it has no dependencies. `QueryClientProvider` sits inside it so query code can later read client state if needed. `BrowserRouter` is inside both, so every routed page can use Redux, TanStack Query, and router hooks. DevTools is a sibling of the router, inside `QueryClientProvider` (it needs the query client but not the router), and is rendered only when `import.meta.env.DEV` is true; production builds exclude its code.

**Responsibilities:**

| File                                     | Responsibility                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| `src/app/main.jsx`                       | Application initialization (`StrictMode`, `ErrorBoundary`, root, styles) |
| `src/shared/lib/error/ErrorBoundary.jsx` | Catches eligible React rendering errors in the tree below it             |
| `src/app/providers/AppProviders.jsx`     | Application-wide provider composition                                    |
| `src/app/App.jsx`                        | Root application component (renders `AppRoutes`)                         |
| `src/app/routes/AppRoutes.jsx`           | Route definitions                                                        |
| `src/app/store/store.js`                 | Redux configuration (the singleton `store`)                              |
| `src/shared/lib/query/queryClient.js`    | TanStack Query configuration (the singleton client)                      |
| `src/shared/lib/api/apiClient.js`        | HTTP transport (the single Axios instance)                               |
| `src/shared/config/env.js`               | Environment configuration                                                |

**Composition vs configuration:** `AppProviders` only wires existing singletons into React. Configure behavior in `store.js` and `queryClient.js`, not in `AppProviders`. Never create a store or client inside a component, and keep exactly one of each provider.

**Why Axios has no provider:** `apiClient` is a plain module-level instance with no React dependency. Wrapping it in a context would add indirection and couple HTTP code to React. Import it from service functions instead.

### Adding a future provider

Add a provider only when a real requirement justifies it, for example a theme, localization, notification, or (only if the chosen authentication architecture needs one) authentication context. These are possibilities, not approved work. Not every application-wide feature needs React Context. When one is justified:

1. Create it in `src/app/providers/` (`PascalCase.jsx`) or its feature area.
2. Add one explicit element to `AppProviders.jsx` at the position its dependencies require.
3. Keep it explicit: no provider arrays, registries, or factories.

### Deferred

Theme, localization, notification, and authentication providers, error boundaries, and global loading UI.

## Layouts

### Implemented (current)

`src/app/layouts/MainLayout.jsx` is a **layout route**: a pathless parent route in `AppRoutes.jsx` that renders matched child routes through React Router's `<Outlet />`. `FoundationPage` renders inside it; `NotFoundPage` is deliberately outside it so the 404 stays standalone.

**`MainLayout` is the application shell (Phase E).** It renders the header, the primary rail, the secondary sidebar and the single `<main id="main-content">` landmark around the `<Outlet />`, with responsive navigation (the secondary sidebar on demand below 1024 px, the rail too below 768 px, from a header menu button), a skip link, route-derived active navigation, and `main` as the only page scroller. It exposes only the implemented Home destination. Full details, measurements and limits: [Design system, section 18](design-system.md#18-implemented-in-phase-e-application-shell-mainlayout). Pages inside it render content only (no `<main>`, no `min-h-screen`); the standalone 404 keeps its own `<main>` and sizing.

### Responsibilities

- A layout owns **shared structure** around pages (for example a header, sidebar, and the content region). It contains no data fetching, business logic, or page-specific content.
- A page owns its own content. Pages inside `MainLayout` render plain content only: no `<main>` (the shell owns it), no `min-h-screen` or other viewport-height wrapper, no fixed heights (use `min-h-full` to fill the area), and no page background (the shell provides it). `main` is the only page scroller. The standalone 404 keeps its own `<main>` because it is outside the shell.

### Conventions

- **Semantic HTML:** exactly one `<main>` per page; use `<header>`, `<nav>`, `<aside>`, `<section>`, and headings in order; no nested or duplicate landmarks.
- **Accessibility:** visible keyboard focus on interactive elements (`focus-visible` outline), meaningful link text, and keyboard-reachable navigation.
- **Responsive layout:** mobile-first Tailwind utilities; use normal document flow and flexible sizing rather than fixed heights; avoid stacking several full-viewport-height wrappers.
- **Overflow and scrolling:** let the document scroll. Do not add nested scroll containers or global `overflow-hidden` without a concrete requirement, and never hide content to pass a no-scroll check. No horizontal scrolling at supported widths.
- **No fixed headers or sticky footers** until a requirement justifies them.

### Secondary sidebar (`SecondarySidebar`)

`src/app/layouts/SecondarySidebar.jsx` is a presentational contextual-navigation column built from the Figma `SecondaryWorkspaceSidebar` (Phase D.3). **It is rendered by `MainLayout` since Phase E.** The consumer supplies the headings, items, destinations and the active link. It has no Inbox row, by the approved product decision. Details, interface and limits: [Design system, section 17](design-system.md#17-implemented-in-phase-d3-secondary-sidebar).

### Primary sidebar (`PrimarySidebar`)

`src/app/layouts/PrimarySidebar.jsx` is a presentational icon rail built from the Figma `PrimaryIconSidebar` (Phase D.2). **It is rendered by `MainLayout` since Phase E.** The consumer supplies the items, their labels and the active link. Details, interface and limits: [Design system, section 16](design-system.md#16-implemented-in-phase-d2-primary-sidebar).

### Application header (`AppHeader`)

`src/app/layouts/AppHeader.jsx` is a presentational header built from the Figma `MainHeader` (Phase D.1). **It is rendered by `MainLayout` since Phase E**, with a navigation menu button added; its search, notification, invite, help and account controls are shown as **unavailable** (disabled) controls, since they have no implemented functionality (Phase E.1). Props, structure, accessibility and limits are in [Design system, section 15](design-system.md#15-implemented-in-phase-d1-application-header).

### Adding a page inside `MainLayout`

Add the route inside the layout block in `AppRoutes.jsx`:

```jsx
<Route element={<MainLayout />}>
  <Route path={ROUTE_PATHS.HOME} element={<FoundationPage />} />
  <Route path={ROUTE_PATHS.EXAMPLE} element={<ExamplePage />} />
</Route>
```

(`EXAMPLE` and `ExamplePage` are illustrative, not real.) Add the path constant first and keep the `*` route outside the layout.

### Planned (not implemented)

No `AuthLayout` exists: the login page composes its own two-column layout inside the `auth` module, and a shared one is added when a second authentication screen needs it. Add other layouts only when real pages justify them. It does not exist yet, and no breadcrumbs, theme switching, or navigation beyond the Home link and the responsive navigation toggle are implemented.

### Deferred

`AuthLayout`, any other layout, navigation beyond Home, and the behavior behind the header's search, notification, invite, help and account controls (they are shown, but unavailable).

## UI components

### Implemented (current)

Six generic components in `src/shared/ui/` (plus `ErrorState`, described under [Common error handling](#common-error-handling)), built on native HTML elements and styled with the semantic design tokens (Phase C; see [Design system, section 14](design-system.md#14-implemented-in-phase-c-reusable-component-styling)). They are provisional-default styling, not designer-confirmed, and Inter is not applied. None is used by a page yet; pages adopt them when features need them. Import each explicitly (there are no barrel files):

```jsx
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
```

| Component  | Element                   | Notable props                                                                                                                   |
| ---------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `Button`   | `<button>`                | `variant` (`primary` default, `secondary`, `danger`), `size` (`sm`, `md` default, `lg`), `isLoading`, `type` (default `button`) |
| `Input`    | `<input>`                 | `label`, `id`, `type` (default `text`), `error`, `helperText`                                                                   |
| `Textarea` | `<textarea>`              | `label`, `id`, `rows` (default 3), `error`, `helperText`                                                                        |
| `Select`   | `<select>`                | `label`, `id`, `error`, `helperText`; pass native `<option>` / `<optgroup>` children                                            |
| `Checkbox` | `<input type="checkbox">` | `label`, `id`, `error`, `helperText`                                                                                            |
| `Spinner`  | `<span>`                  | `size` (`sm`, `md` default, `lg`), `label` (default "Loading"), `decorative`                                                    |

All other native attributes (`name`, `value`, `defaultValue`, `checked`, `defaultChecked`, `onChange`, `onBlur`, `required`, `disabled`, `readOnly`, `placeholder`, `maxLength`, and so on) pass straight through to the native element, and `ref` is supported as a normal prop (React 19). Component-specific props are never forwarded to the DOM.

### Conventions

- **Controlled or uncontrolled:** pass `value` + `onChange` (controlled) or `defaultValue` / `defaultChecked` (uncontrolled). The components keep no state of their own.
- **Labels and IDs:** `label` renders a `<label>` tied to the control. Without `id`, a stable one is generated with `useId`; an explicit `id` is respected. Without a visible `label`, pass `aria-label` or `aria-labelledby`: a placeholder is **not** an accessible label. `required` adds the native attribute plus a decorative `*`.
- **Helper and error text:** `helperText` and `error` (a message string) render below the control and are linked through `aria-describedby`, merged with any `aria-describedby` you pass. `error` also sets `aria-invalid="true"` and a danger-colored border. The parent owns validation and submission.
- **Attribute precedence:** the components set `id`, `type` (for checkbox), `aria-describedby`, `aria-invalid` (when `error` is set), and Button's `aria-busy` / `aria-disabled` (when loading) after your props, so caller attributes cannot break required accessibility or loading behavior. When those states are inactive, your own `aria-*` values pass through.
- **`className`:** appended after the default classes. Tailwind does **not** resolve conflicting utilities by their order in the class string (the stylesheet order decides), so pass additive classes (for example `w-full`) rather than ones that contradict the defaults. There is no class-merging utility. For fields, `className` applies to the control itself.
- **Static classes:** variant and size classes are static lookup tables so Tailwind can detect them; never build class names dynamically.

### Button

- Default `type="button"` so it never submits a form by accident; pass `type="submit"` or `type="reset"` explicitly.
- `disabled` uses the native attribute: not focusable, no events.
- `isLoading` keeps the button **focusable** but ignores clicks (including form submission and Enter), and sets `aria-busy` and `aria-disabled`. Its children stay in place (visually hidden, not hidden from assistive technology) and a spinner is overlaid, so the accessible name and the button's size do not change.
- Icons are passed as children (mark decorative icons `aria-hidden`). Use a native link, not a button, for navigation.

### Spinner

Standalone it renders `role="status"` with visually hidden `label` text. Use `decorative` when the surrounding control already communicates loading (Button does this) to avoid duplicate announcements. The animation stops under `prefers-reduced-motion: reduce`. It does not block interaction or overlay the screen.

### Accessibility and layout

- Native elements only; no redundant ARIA roles. Visible `focus-visible` outline (2 px brand color, 2 px offset) on every interactive component, and distinct disabled and error states (disabled uses a fill and muted text, not reduced opacity).
- Text contrast is at least 4.5:1 and control boundaries are at least 3:1 (the `border-control` token, `#7b8ba1`); see [Design system](design-system.md#132-contrast-verification-summary). This is **not** a claim of full WCAG compliance.
- No fixed heights or overflow rules: Buttons, Inputs and Selects use minimum heights (32, 40 or 48 px) so content can grow. Components fit their container (`w-full`), labels, helper text, and error text wrap (including long unbroken words), and textareas resize vertically. Forms stay compact, and genuinely long forms scroll with the page.

### Boundaries

UI components receive data and behavior through props. They must not import Redux, TanStack Query, Axios, services, routes, or business constants. Pages and feature components own API calls, server state, validation rules, permissions, navigation, and submission.

### Deferred

Modal and Dialog, toasts, DataTable, DatePicker, custom dropdowns, tabs, badges, switches, ghost and icon-only buttons, empty states, skeletons, form builders, form libraries, theming, and dark mode. Test infrastructure now exists; see the [Testing guide](testing-guide.md).

## Common error handling

### Implemented (current)

A minimal foundation so an eligible React rendering failure does not leave the whole app blank. It is **not** an error-monitoring or notification framework, and it does not mean every error is handled.

| Piece                   | Location                                 | Responsibility                                                                                      |
| ----------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `ErrorBoundary`         | `src/shared/lib/error/ErrorBoundary.jsx` | Catches errors thrown while rendering, in lifecycle methods, and in constructors of its descendants |
| `ErrorFallback`         | `src/shared/ui/ErrorFallback.jsx`        | Application-level, user-friendly fallback page with a manual "Try again"                            |
| `ErrorState`            | `src/shared/ui/ErrorState.jsx`           | Generic local error presentation for pages, sections, forms, and API-driven components              |
| Axios and `apiError.js` | `src/shared/lib/api/`                    | HTTP transport and error classification (unchanged)                                                 |
| TanStack Query          | `src/shared/lib/query/queryClient.js`    | Server-state error lifecycle, retry behavior, and refetching (unchanged)                            |
| Form components         | `src/shared/ui/`                         | Accessible field-level validation presentation (unchanged)                                          |
| React Router            | `src/app/routes/AppRoutes.jsx`           | Unmatched URLs only (the `*` route and `NotFoundPage`, unchanged)                                   |

**Mounting:** one `ErrorBoundary` in `main.jsx`, inside `StrictMode` and outside `AppProviders`. There are no per-page or per-component boundaries.

### ErrorBoundary

A class component, because React's boundary lifecycle (`getDerivedStateFromError`) has no hook equivalent. It stores only a boolean, never the error object, and does not use `componentDidCatch`: React already reports caught errors to the console and there is no reporting service. It adds no logging, listeners, or global state.

**Limitations.** Error Boundaries do **not** catch:

- errors in event handlers,
- errors in ordinary asynchronous callbacks,
- arbitrary rejected promises (including failed requests that are not rethrown during render),
- errors in the boundary itself,
- anything that fails before the boundary mounts (such as module initialization).

No global `window.onerror` or `unhandledrejection` listeners were added to compensate. Handle those cases where they occur (for example with a query's error state, below).

### Manual recovery

`ErrorFallback` offers **Try again**. It clears the boundary's flag so the children render again. Nothing is automatic: no reload, no redirect, and no repeated retry.

- Resetting **remounts the descendant tree**, so component-local state (such as unsaved form input) may be lost.
- It does not clear the Redux store or the TanStack Query cache, does not retry mutations, and does not touch authentication.
- It does **not** guarantee the error is fixed. If the failure persists the fallback simply appears again (one attempt per click, with no loop).

### ErrorFallback

Depends only on React and `ErrorState`: no Redux, TanStack Query, or Router context, so it keeps working when the providers cannot render. It shows a generic heading, a short non-technical message, and **Try again**. No error message, stack, or support details are displayed. It renders its own `<main>` with an `<h1>`.

### ErrorState

Presentation-only; it makes no requests and knows nothing about the API.

| Prop           | Default                                           | Purpose                                                                         |
| -------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `title`        | `Something went wrong`                            | Heading text (user-safe, supplied by the caller)                                |
| `message`      | `An unexpected error occurred. Please try again.` | Short explanation (user-safe)                                                   |
| `onRetry`      | none                                              | Retry button renders **only** when this is a function; called with no arguments |
| `retryLabel`   | `Try again`                                       | Retry button text                                                               |
| `isRetrying`   | `false`                                           | Shows the loading state and ignores further clicks (via `Button`)               |
| `headingLevel` | `2`                                               | Heading element (`1`-`6`); invalid values fall back to `2`                      |
| `className`    | none                                              | Appended to the default classes                                                 |

It fills its parent's width, never sets a viewport height, wraps long text, and uses `role="alert"` once on its container (the retry state does not re-announce). Nothing retries automatically; omit `onRetry` when retrying would not help.

### Future TanStack Query integration

Expected API errors should normally stay in query or mutation error state, **not** be thrown into the boundary. `throwOnError` is not configured. Illustrative only (not an approved Projects API):

```jsx
if (isError) {
  return (
    <ErrorState
      title="Unable to load projects"
      message="Please try again."
      onRetry={() => refetch()}
      isRetrying={isFetching}
    />
  )
}
```

- Use **safe presentation messages**. Do not display raw backend errors, request headers, or response payloads. Choose the message from `normalizeApiError(error).kind` (for example `network` or `timeout`), not from the raw error.
- **Initial load vs background refetch:** a failure when there is no data yet can use `ErrorState`. A failed background refetch with usable cached data should usually keep showing that data, with a smaller, non-blocking indication, rather than replacing it with a full-page error.
- Do not offer retry for non-retryable failures (for example a missing API base URL, or most 4xx responses), and never treat a `canceled` error as a user-facing failure.
- Consider `QueryErrorResetBoundary` only if query errors are deliberately thrown into boundaries later. It is not implemented.

### Existing error contracts (unchanged)

- **Axios errors:** `normalizeApiError` classifies `http`, `network`, `timeout`, `canceled`, `configuration`, and `unknown`. There is no second normalizer, no global response interceptor, and no automatic redirect on 401 or 403.
- **Cancellation:** aborted requests reject as `canceled`, are not retried, and are not user-facing failures.
- **Retries:** queries retry at most once for transient failures only; mutations are never retried (see [TanStack Query](#tanstack-query)).
- **Form validation:** field errors use the `error` prop of `Input`, `Textarea`, `Select`, and `Checkbox` with `aria-invalid` and `aria-describedby`. They are expected conditions and never reach the boundary.
- **Routing:** an unmatched URL shows `NotFoundPage` through the `*` route. This is separate from a rendering failure; there are no routes for 401, 403, 500, network errors, or maintenance.

### Security and privacy

- The fallback and `ErrorState` display only caller-chosen, generic text: never stack traces, tokens, headers, cookies, raw Axios config, response payloads, internal paths, or sensitive user data.
- **This does not sanitize everything.** React still reports caught errors to the browser console, and in development the Vite dev server forwards console output to its terminal, so the original error message can appear there. Do not put sensitive data in thrown error messages.
- No external telemetry, error store, persistent log, or error data in Redux.

### Accessibility and responsive conventions

- Meaningful heading, `role="alert"` once per error container, native elements with no redundant roles, a retry button with a stable accessible name, and a visible 2px focus ring.
- Text contrast of at least 4.5:1; long text wraps (including unbroken words); no fixed heights or viewport-height styling in `ErrorState`; legitimate page scrolling is preserved.
- These were checked in a browser and are **not** a claim of full WCAG compliance.

### Deferred

External monitoring (such as Sentry), notification systems and toasts, error logging services, global error stores, authentication recovery, automatic reloads or redirects, error routes, and additional boundaries.

## Testing

The foundation has an automated test suite (Vitest, React Testing Library, jsdom): 29 test files and 435 tests, all passing at the time of writing, with a coverage baseline measured over `src/` (no threshold enforced). See the [Testing guide](testing-guide.md) for how to run, write, and interpret them, and for what tests deliberately do not cover.

## Known limitations

- Tests run in jsdom. It does not lay out CSS, so responsive layout, focus rings, colors and contrast are **not** covered by tests; they were verified manually in a real browser (dev and production build at 375, 768, 1366 and 1920 px) and are not automated.
- The React Query Devtools gating (development only) cannot be observed in jsdom; it is tested through a stub and verified in a real browser.
- No end-to-end, visual-regression, or accessibility-audit automation exists.
- No backend contract is known, so the API layer is exercised only against simulated transport.
- Authentication, authorization, the 403 page, a layout header/sidebar, and all business features do not exist.
- No CI/CD, deployment configuration, hosting setup (the SPA fallback requirement is documented under [Routing](#production-hosting-spa-fallback-required)), error monitoring, or logging service exists.
- Tailwind source detection is restricted to production sources (`src/` and `index.html`, with colocated tests and `src/test/` excluded), so test files and documentation no longer add utilities to the production CSS. A production source outside `src/` or a new test naming pattern needs a matching line in `src/shared/styles/index.css`; see [Design system, section 12.7](design-system.md#127-tailwind-source-detection).

## Team-lead review summary

What was built across Phases 1–11, for review and decision. This lists facts and options; it does not decide architecture.

**Implemented**

| Area           | What exists                                                                                |
| -------------- | ------------------------------------------------------------------------------------------ |
| Tooling        | Vite 8, ESLint 10 (flat config), Prettier, path alias `@/`, Node/npm `engines`             |
| Routing        | Declarative `BrowserRouter`, centralized path constants, `MainLayout`, standalone 404 page |
| Client state   | Redux Toolkit store with a placeholder root reducer (no slices)                            |
| HTTP           | Axios instance (15 s timeout, env base URL, no auth), error normalization                  |
| Server state   | TanStack Query client with a conservative, tested retry policy                             |
| Composition    | `AppProviders`, development-only Devtools                                                  |
| UI primitives  | Button, Input, Textarea, Select, Checkbox, Spinner, ErrorState                             |
| Error handling | `ErrorBoundary` + `ErrorFallback`, `ErrorState`                                            |
| Quality        | 435 automated tests, 100% measured coverage baseline, `npm audit` clean at time of writing |
| Documentation  | This document, the development guide, the testing guide, README                            |

**Decisions that are still open (not decided here)**

- Business domain and feature **module boundaries and names** (the Modular Monolith architecture itself is approved; see [Architecture](architecture.md)).
- Cycle-detection tooling and module public-interface enforcement (deferred; no dependency added). The basic ESLint boundary rules are in place; see [Architecture](architecture.md#9-dependency-enforcement).
- Backend API contracts and base URL.
- Authentication and authorization architecture, and token storage.
- Final design system. The initial token foundation is implemented (Phase B.2.2): semantic color tokens in `src/shared/styles/theme.css` and the type, spacing, radius, size, icon and focus scale mapped onto Tailwind's utilities. The brand color `#0052ff` and the Figma-verified values are approved; the remaining values are project-owner-approved provisional defaults awaiting designer review (see [Design system, section 13](design-system.md#13-implemented-in-phase-b22)). Inter is registered but not applied, and no component is restyled.
- Advanced data table and form requirements, and whether a form/table library is needed.
- Company Git repository and branching strategy (the local repository has no remote).
- CI/CD pipeline and production deployment.
- Monitoring and observability (error reporting, logging, analytics).

## Roadmap

| Phase | Scope                                                  | Status                          |
| ----- | ------------------------------------------------------ | ------------------------------- |
| 1     | Project initialization and tooling                     | Done                            |
| 2     | Basic folder structure and conventions                 | Done                            |
| 3     | React Router configuration                             | Done                            |
| 4     | Redux Toolkit configuration                            | Done                            |
| 5     | Axios configuration                                    | Done                            |
| 6     | TanStack Query configuration                           | Done                            |
| 7     | Centralized application providers (`AppProviders.jsx`) | Done                            |
| 8     | Common layouts (`MainLayout`)                          | Done                            |
| 9     | Reusable UI components                                 | Done                            |
| 10    | Common error handling                                  | Done                            |
| 11    | Testing, quality audit and documentation               | Complete, awaiting review       |
| A     | Modular Monolith architecture conventions              | Done (documentation only)       |
| A.1.1 | Shared infrastructure migration into `src/shared/`     | Done                            |
| A.1.2 | Shared UI, error components and styles migration       | Done                            |
| A.1.3 | Application-layer migration into `src/app/`            | Done, awaiting review           |
| A.2   | Dependency enforcement (ESLint boundary rules)         | Done, awaiting review           |
| 12    | Team lead review                                       | Not started (requires approval) |
| Later | Auth, business features                                | Not scheduled                   |

Intentionally **not implemented yet**: a layout header and sidebar, navigation, further UI components (modals, tables, and so on), Redux slices, query hooks and keys, authentication, authorization, the 403 page, additional providers, and all business features.
