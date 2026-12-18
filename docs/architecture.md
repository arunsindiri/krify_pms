# Architecture

Target architecture and conventions for the Krify PMS frontend: a **domain-oriented Modular Monolith** inside a single React application.

Related documents: [Frontend foundation](frontend-foundation.md) · [Development guide](development-guide.md) · [Testing guide](testing-guide.md) · [README](../README.md)

> **Status: implemented and enforced.** The application is organized into `app` (composition), `shared` (infrastructure and generic UI) and `modules` (business capabilities). Three modules exist: **`auth`** (login, Google sign-in, session, role helpers and route guards), **`admin`** (Admin dashboard, members and member details) and **`work-items`** (work-item rules, TaskGrid and the Project List screen). Each is used only through its `index.js`; the `admin` pages are lazy. ESLint enforces the layer rules and the module public-interface rule (section 9); cycle detection is still not automated (section 9.7). The design system is implemented (tokens, Inter, shared components, application shell; see [Design system](design-system.md)). Several sections below are historical migration records (Phase A) and are marked as such. The current structure is in [Frontend foundation](frontend-foundation.md#folder-structure).
>
> This document records the decision to follow a Modular Monolith. The foundation document distinguishes the approved architecture from the current physical structure; where the two describe _target_ architecture differently, this document wins.

## 1. Principles

1. **One application, one build, one deployment.** Modules are an organizing and dependency discipline inside a single Vite/React app. There are no micro-frontends, no separately deployed units, and no runtime module federation.
2. **Organize by business capability, not by technical type.** A module owns everything needed for one capability (its pages, components, API functions, hooks, and any state), and exposes a small, explicit public interface.
3. **Dependencies point one way** (see [Dependency rules](#4-dependency-rules)) and are enforced, not just documented, once the structure exists.
4. **Don't build speculative structure.** No empty module folders, no placeholder layers, no abstractions until the rule of three justifies them.
5. **Apply DDD selectively** where business rules are genuinely complex. A module is not automatically a bounded context.
6. **Preserve the existing technical foundation.** Redux Toolkit, TanStack Query, Axios, React Router, the error handling and the test infrastructure stay as they are; this document only says where they will live and who may use them.

## 2. Responsibilities

```mermaid
flowchart TD
  app["app<br/>composition: providers, routes, layouts, store, entry"]
  mod["modules/*<br/>business capabilities"]
  shared["shared<br/>design system, API client, config, utilities"]
  app --> mod
  app --> shared
  mod --> shared
```

| Layer     | Owns                                                                                                                                                         | Must not                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `app`     | The composition root (`main`, `App`), providers, the route tree and route layouts, the application shell, the Redux store assembly, application-level pages  | Contain business logic or domain rules                            |
| `modules` | One business capability each: its pages, components, API functions, query hooks, module routes, module-owned state                                           | Import another module's internals, or import from `app`           |
| `shared`  | Design-system components, design tokens and global styles, the Axios client and error normalization, the query client, environment config, generic utilities | Know about any business module, or import from `app` or `modules` |

### Shared design system ownership

- `shared/ui` owns the reusable, business-agnostic components (Button, Input, and so on) and `shared/styles` owns the shared stylesheet and the design tokens (the semantic color tokens in `theme.css` and the Inter registration in `index.css`; see [Design system](design-system.md)). Modules consume them and never fork or restyle them locally.
- A component used by one module stays in that module. It moves to `shared/ui` only when a **third** consumer appears (rule of three) or when it is clearly part of the design system.
- Tokens are semantic (for example `brand`, `text-muted`), never raw hex values in components.

### Layout and routing ownership

- `app` owns the route tree and every route layout. Modules **export** their route definitions; `app` composes them into the tree and decides which layout wraps them.
- The **application shell** (header, sidebar, main content area) wraps the applicable main-application routes only. **Authentication, onboarding and standalone error routes (such as the 404 page) stay outside the shell**, each with its own minimal layout if needed.
- **Approved:** application-specific shell components belong in `app/layouts/`. They depend on application navigation, so they are application-specific rather than design-system components. They are extracted to `shared` only if reused outside the shell. The first one is `app/layouts/AppHeader.jsx` (Phase D.1), which is presentational, imports only `lucide-react` and receives all data and callbacks through props; it is rendered by `MainLayout` (Phase E). `app/layouts/PrimarySidebar.jsx` (Phase D.2) is the second: it imports only `react-router` and `lucide-react`-compatible icon components passed as props, and receives all items and the active link from its consumer. `app/layouts/SecondarySidebar.jsx` (Phase D.3) is the third, with the same dependencies and rules.
- Global route paths live with the route tree in `app`. A module's own paths live in the module and are exposed through its public interface so other modules link by function or constant, never by hard-coded strings.
- Layout state (for example sidebar collapsed) is local to the shell. It is promoted to Redux only when another feature genuinely needs to read or change it.

## 3. Current-to-target folder mapping

The **Status** column shows what is physically done. Rows marked _Migrated_ were moved in Phase A.1.1 (shared infrastructure), Phase A.1.2 (shared UI, error components and styles) or Phase A.1.3 (the `app` layer). The `Path before migration` column is historical; those paths no longer exist.

| Path before migration                              | Target path                           | Notes                                                         | Status                 |
| -------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------- | ---------------------- |
| `src/main.jsx`, `src/App.jsx`                      | `src/app/`                            | Composition root                                              | Pending                |
| `src/providers/AppProviders.jsx`                   | `src/app/providers/`                  |                                                               | Pending                |
| `src/routes/AppRoutes.jsx`                         | `src/app/routes/`                     | Composes module routes later                                  | Pending                |
| `src/constants/routePaths.js`                      | `src/app/routes/`                     | Global paths only; module paths move into modules             | Pending                |
| `src/layouts/MainLayout.jsx`                       | `src/app/layouts/`                    | Becomes the application shell host                            | Pending                |
| `src/pages/FoundationPage.jsx`, `NotFoundPage.jsx` | `src/app/pages/`                      | Non-domain pages                                              | Pending                |
| `src/store/store.js`                               | `src/app/store/`                      | Assembles the root reducer from module slices                 | Pending                |
| `src/queries/queryClient.js`                       | `src/shared/lib/query/`               | Single shared client                                          | **Migrated** (A.1.1)   |
| `src/services/api/apiClient.js`, `apiError.js`     | `src/shared/lib/api/`                 | Single Axios instance and normalization                       | **Migrated** (A.1.1)   |
| `src/config/env.js`                                | `src/shared/config/`                  | Still the only reader of `VITE_*`                             | **Migrated** (A.1.1)   |
| `src/components/ui/*`                              | `src/shared/ui/`                      | Design-system components                                      | **Migrated** (A.1.2)   |
| `src/components/common/ErrorFallback.jsx`          | `src/shared/ui/`                      | See [Error component placement](#error-component-placement)   | **Migrated** (A.1.2)   |
| `src/components/common/ErrorBoundary.jsx`          | `src/shared/lib/error/`               | See [Error component placement](#error-component-placement)   | **Migrated** (A.1.2)   |
| `src/styles/index.css`                             | `src/shared/styles/`                  | Now `index.css` (source rules, font) and `theme.css` (tokens) | **Migrated** (A.1.2)   |
| `src/test/setup.js`, `setup.test.jsx`              | `src/test/` (unchanged)               | Test tooling, not application code                            | Unchanged              |
| `*.test.js` / `*.test.jsx`                         | Move together with their source files | Colocated                                                     | Move with their source |
| _(none: new)_                                      | `src/modules/auth/`                   | The first module: the public login page (Phase 1.1)           | Created                |

The `@/` import alias stays and is the only alias; no new aliases are introduced for the migration.

### Error component placement

Decided in Phase A.1.2 from the actual implementations; no component was changed.

| Component       | Placed in               | Justification                                                                                                                                                                                                                                                                                         |
| --------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ErrorState`    | `src/shared/ui/`        | Generic, presentation-only error message with an optional retry. Depends only on `Button`. No application, routing or provider knowledge.                                                                                                                                                             |
| `ErrorFallback` | `src/shared/ui/`        | Reusable presentation: a full-page fallback built from `ErrorState`. Depends only on React and `shared/ui`; no Redux, Query or Router context and no configuration. Recovery is a caller-supplied `onReset` prop, so it owns no recovery logic. It owns its own `<main>` landmark and `min-h-screen`. |
| `ErrorBoundary` | `src/shared/lib/error/` | A generic error-catching mechanism with no application dependencies: React plus `ErrorFallback`. Recovery is a generic state reset ("Try again" re-renders the children). It uses no providers, routes or configuration.                                                                              |

**Approved decision: a narrowly scoped exception.** `shared/lib/error/ErrorBoundary` imports `shared/ui/ErrorFallback` because the boundary renders that fallback. This is the **only** place where a `shared/lib` file depends on `shared/ui`, and it is approved as a documented exception inside the `shared` layer. It is **not a general rule** and must not be extended to other infrastructure: the Axios client and error normalization (`shared/lib/api`), environment configuration (`shared/config`) and the QueryClient (`shared/lib/query`) must remain independent of presentation components. No fallback injection, component splitting or additional abstraction is introduced; if the edge is ever revisited, that is a separate, explicitly approved change. `ErrorBoundary` is used only by `main.jsx` today.

### Shape of a module (when one exists)

```
src/modules/<module>/
├── index.js        # the public interface (the only file other code may import)
├── routes.jsx      # route definitions exported to app
├── api/            # API functions and TanStack Query hooks for this capability
├── components/     # module-specific UI
├── pages/          # route-level components
└── model/          # module-owned Redux slice and, only if justified, domain rules
```

Create a subfolder only when it has a real file. A module that is a single page starts as a single page.

## 4. Dependency rules

1. `app` may import from `modules` and `shared`.
2. `modules` may import from `shared`, and from **another module's public interface only** (`@/modules/<other>`). Never from `app`.
3. `shared` may import from nothing above it: no `app`, no `modules`. Within `shared`, infrastructure (`config`, `lib/api`, `lib/query`) never imports `shared/ui` (enforced by ESLint, see [section 9](#9-dependency-enforcement)); the only exception is the approved `ErrorBoundary` to `ErrorFallback` dependency (see [Error component placement](#error-component-placement)).
4. **Public interface:** everything outside a module imports it only through its `index.js`. Reaching into `@/modules/<m>/components/...` from outside the module is a violation.
5. No circular dependencies between modules, between layers, or between files. If two modules need each other, the boundary is wrong: extract the shared concept, merge the modules, or invert the dependency through `app`.
6. Within a module, lower-level folders do not import upward (for example `components` do not import `pages`).
7. Cross-directory imports use the `@/` alias; relative imports stay within the same folder (existing convention).

**Approved:** a module's `index.js` serves as its explicit public interface. This is a controlled exception to the "no barrel files" convention in the [foundation document](frontend-foundation.md#exports). It uses **named exports only**, lists exactly what other code may use, and never uses wildcard (`export *`) re-exports. Do not create barrel files anywhere else. No module exists yet, so no such file exists.

## 5. Cross-module communication

Prefer the simplest mechanism that keeps modules decoupled:

1. **Public interface calls.** Module A imports a component, hook, or function that module B deliberately exports.
2. **Identifiers, not objects.** Pass IDs through props or URL parameters and let the receiving module load its own data.
3. **URL state.** Navigation, filters and selection that other modules or users may link to belong in the URL (`useSearchParams`).
4. **TanStack Query cache.** Each module owns its query keys. Another module that needs to refresh that data calls an invalidation function the owning module exports; it never writes to another module's keys directly.
5. **Redux.** Only for shared client state that several modules truly need (such as the auth session once it exists). The owning module defines the slice and exports its selectors and actions; `app` registers it in the store.
6. **Not allowed at this stage:** event buses, global singletons mutated by several modules, and reading another module's Redux slice by its internal shape.

If cross-module communication keeps growing between two modules, treat it as a signal to revisit the boundary rather than to add more mechanisms.

## 6. Selective use of DDD

DDD ideas are used where they reduce complexity and are ignored where they would only add ceremony.

- **Always:** a shared business vocabulary. Module and function names use the product's terms, and each module owns the meaning of its terms.
- **A module is a bounded context only when it needs one.** Two modules may share one language; do not split a context just to have more folders.
- **When a module has real business rules** (for example scheduling or dependency validation), put them as **pure functions** in `model/` (or a `domain/` folder if it grows), separate from React and from HTTP, and unit-test them directly.
- **Anti-corruption at the API edge.** If the backend contract differs from what the UI needs, map the response to a UI model once, inside the module's `api/` layer, so components never depend on the raw contract. Do not invent contracts: the backend API is still undefined.
- **Not adopted:** aggregates, repositories, domain services and class hierarchies as boilerplate. They are added only when a concrete module shows the need.

## 7. State management boundaries

Existing rules stay; this adds ownership.

| Kind of state                                      | Tool                      | Owner                                      |
| -------------------------------------------------- | ------------------------- | ------------------------------------------ |
| Local UI state                                     | `useState` / `useReducer` | The component                              |
| Shareable navigation, filter and selection state   | URL (`useSearchParams`)   | The page that defines it                   |
| Server state (fetching, caching, mutations)        | TanStack Query            | The module whose data it is                |
| Shared client state (auth session, UI preferences) | Redux Toolkit             | One module owns each slice; `app` wires it |
| HTTP transport                                     | Axios (`apiClient`)       | `shared`                                   |

- Never copy TanStack Query data into Redux without a clear reason.
- Module API functions use the shared `apiClient` and `normalizeApiError`. Nobody creates a second Axios instance.
- On logout or account switch, `app` clears the query cache and the Redux state (not implemented yet).

## 8. Testing conventions

Unchanged from the [Testing guide](testing-guide.md), plus:

- Tests stay colocated and move with their files during any migration.
- A module's tests exercise it through its public interface wherever possible. Cross-module behavior is tested against the interface, not against internals.
- Dependency rules are enforced by ESLint (section 9). Their behavior was verified in Phase A.2 with temporary in-memory cases; no permanent architecture-rule test suite exists yet (it would be proposed separately).
- Domain rules in `model/` are tested as pure functions without rendering.
- The Phase 11 baseline (227 tests, 100% coverage over `src/`) must not drop at any step of the migration. No threshold is enforced, but any drop must be explained.

## 9. Dependency enforcement

Implemented in Phase A.2 in `eslint.config.js` using only the ESLint 10.16.0 built-in rules `no-restricted-imports` and `no-restricted-syntax`. **No dependency was added**, no application file was changed, and the existing rules are untouched. The restrictions are **syntax-based checks of import specifiers, not resolved-path analysis**; the limits are listed in [9.5](#95-known-limitations). Violations fail `npm run lint` with a message that starts with "Architecture rule:" and names the alternative.

### 9.1 Automatically enforced

| Scope (production files only)                                                                                                | Must not import                                                   |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `src/shared/**`                                                                                                              | `@/app`, `@/modules`, `@/test` (test-only infrastructure)         |
| `src/shared/config`, `src/shared/lib/api`, `src/shared/lib/query`, and `src/shared/lib/error` **except** `ErrorBoundary.jsx` | All of the above, **and** `@/shared/ui` (presentation components) |
| `src/modules/**` (the first module, `auth`, exists)                                                                          | `@/app`                                                           |

Not restricted: `src/app/**` (it may import `shared` and, later, module public interfaces), reusable UI components importing each other, and all test files (including `src/test/`). `shared/ui` and any other `shared/lib` folder are not restricted beyond the first row.

**What each rule covers** (verified in Phase A.2 against the real configuration):

- `no-restricted-imports` covers static imports, side-effect imports and re-exports (`export * from`, `export { x } from`), for the `@/` alias and, heuristically, for relative paths.
- ESLint 10.16.0 does **not** apply `no-restricted-imports` to dynamic `import()`. Literal dynamic specifiers (a string, or a template without expressions) are therefore covered by `no-restricted-syntax` selectors that carry the same messages.
- **Override behavior:** when several configuration objects set the same rule, the last matching one replaces the earlier options. For that reason each scope sets both rules in full and lists all of its own restrictions; the restrictions are not additive across objects. Existing lint rules are unaffected, because these objects set only the two rules above.

### 9.2 Examples

Allowed:

```js
// src/app/... : the application layer may use shared code
import Button from '@/shared/ui/Button'

// src/shared/lib/api/apiClient.js : infrastructure may use other infrastructure
import { env } from '@/shared/config/env'

// src/shared/lib/query/queryClient.js
import { normalizeApiError } from '@/shared/lib/api/apiError'

// src/shared/ui/Button.jsx : UI components may import each other
import Spinner from '@/shared/ui/Spinner'

// src/shared/lib/error/ErrorBoundary.jsx : the approved exception
import ErrorFallback from '@/shared/ui/ErrorFallback'
```

Rejected:

```js
// src/shared/ui/Anything.jsx
import App from '@/app/App' // shared must not import the application layer
export * from '@/modules/projects' // nor business modules (also rejected as a re-export)
const lazy = () => import('@/app/App') // literal dynamic imports are rejected too

// src/shared/lib/api/apiClient.js, shared/lib/query/*, shared/config/*
import Button from '@/shared/ui/Button' // infrastructure must not depend on UI
import { setup } from '@/test/setup' // production code must not import test infrastructure

// src/modules/<name>/...
import App from '@/app/App' // modules must not import the application layer
```

### 9.3 The ErrorBoundary exception

`shared/lib/error/ErrorBoundary.jsx` may import `shared/ui/ErrorFallback`, because the boundary renders that fallback. The exemption names **that single file**, not its folder: any other file added to `shared/lib/error` is still barred from importing `shared/ui`, and `ErrorBoundary.jsx` itself is still barred from `@/app`, `@/modules` and `@/test`. It is **not** a general permission for infrastructure to depend on UI, and the Axios client, environment configuration and QueryClient remain independent of presentation components.

### 9.4 Conventions that are not automatically enforced

- Cross-module access only through a module's `index.js`, and no deep imports into another module (see [9.6](#96-future-module-public-interface-enforcement)).
- A module's `index.js` using named exports only, with no wildcard re-exports.
- Production code under `src/app` not importing `@/test` (only `shared` is restricted).
- Lower-level folders inside a module not importing upward.
- Relative imports staying within the same folder, and the `@/` alias for everything else (an existing convention; the rules deliberately do **not** ban relative imports).
- No circular dependencies (see [9.7](#97-circular-dependencies)).
- Test files: they are not covered by these rules, so a shared test could currently import application code without a lint error. This is a convention for reviewers.

### 9.5 Known limitations

- **Specifier matching, not path resolution.** An import is judged by the text of its specifier.
- **Relative paths are a heuristic.** In the restricted scopes, a `../` specifier containing a folder segment named `app`, `modules`, `test` or (for infrastructure) `ui` is rejected. That can over-reject, for example `../app/x` from `src/shared/ui`, which actually resolves inside `shared`, and it cannot tell a legitimate sibling from a forbidden layer. `./app` (no `../`) and package subpaths such as `some-pkg/app/x` are not flagged.
- **Dynamic imports:** literal specifiers are covered. A variable specifier or a template with expressions (for example ``import(`@/app/${name}`)``) cannot be analysed and is **not** caught.
- **Other loading forms are not covered:** `import.meta.glob`, `new URL(...)`, CSS `@import`, absolute `/src/...` specifiers and `require`. The project uses the single `@/` alias and ES modules, so none is used today.
- **Verification was temporary.** Phase A.2 checked 63 allowed and prohibited cases in memory through the ESLint API with virtual file paths, and no permanent rule test suite exists. A permanent suite would be proposed separately.

### 9.6 Module public-interface enforcement

Implemented. Code outside a module (`app`, and other modules) may import it only through `@/modules/<name>`; `@/modules/<name>/**` is rejected by `no-restricted-imports` (see `eslint.config.js`). The development preview (`src/dev`) may also import a module's public interface and nothing deeper. As before, the checks are syntax-based, not resolved-path analysis.

### 9.7 Circular dependencies

Circular dependencies remain prohibited. **`no-restricted-imports` does not detect them.** A temporary, read-only analysis in Phase A.2 found **0 import cycles** across the 44 source files (23 production files), counting `@/` and relative specifiers. That review is a point-in-time check with a simple parser; it ignores non-literal dynamic imports and was not kept as a tool. Cycle-detection tooling stays **deferred**, and any addition needs separate approval:

| Option                                | Detects                       | New dependency | Notes (registry metadata only; not installed or run)           |
| ------------------------------------- | ----------------------------- | -------------- | -------------------------------------------------------------- |
| `eslint-plugin-import-x` (`no-cycle`) | Circular imports              | Yes (dev)      | Declares an ESLint `^8.57 \|\| ^9 \|\| ^10` peer range         |
| `eslint-plugin-boundaries`            | Direction and interface rules | Yes (dev)      | Declares `eslint >=6.0.0`; more expressive, more configuration |
| `dependency-cruiser` or `madge`       | Cycles and graph reports      | Yes (dev)      | Standalone tools that need their own script                    |

### 9.9 Development preview (`src/dev`)

`src/dev` holds development-only preview code and fixtures: the component preview, the DataGrid preview, the shell preview, the Admin preview (`src/dev/admin`: a contract-based fixture backend as an Axios adapter and labelled sample data) and the Project List preview. `shared` and `modules` may not import it (ESLint), and it may import only `shared` and a module's public interface, never `app` or module internals. The references are the lazy imports in `src/app/routes/AppRoutes.jsx`, guarded by `import.meta.env.DEV`, so the build removes them; `src/test/devPreviewExclusion.test.js` runs a real production build to prove it. Production modules have no preview hooks: the preview gets its permissions from the fixture backend's `GET /me` answer and passes sample sections to the Admin pages as props (`AdminPages samples={...}`), which production never does.

### 9.10 Shared DataGrid (`src/shared/ui/data-grid`)

`shared/ui` is otherwise a flat folder; `data-grid/` is its first subfolder, approved because the grid is one component with several tightly coupled files (see [DataGrid](data-grid.md)). It is generic and presentation-only: ESLint forbids it from importing `app`, `modules`, `dev`, `shared/lib/api`, `shared/lib/query`, `shared/config`, Axios, Redux, TanStack Query and the router. Features own the data, hierarchy, grouping, sorting and movement rules and hand the grid flat row descriptors and callbacks. The development preview (`/__preview/data-grid`) consumes the same component; there is no second grid implementation. Dragging uses `@dnd-kit/react`, which only `shared/ui/data-grid/dnd/` imports, and virtualization uses `@tanstack/react-virtual`, which only `useGridVirtualization.js` imports.

### 9.11 The `work-items` module

`src/modules/work-items/` is the first module with domain rules (see [Work items](work-items.md)): pure rules in `model/` (hierarchy, movement, selection, fields, row building), the `TaskGrid` in `components/`, and an `index.js` public interface. It follows the documented module shape; `model/` here holds domain rules because they are real and tested, and there is no `api/` yet because no backend contract exists. It imports only `shared`.

The development preview may import a module's public interface (`@/modules/<name>`) so it renders the same production components as the application; deeper paths stay forbidden by ESLint. This is the narrow exception approved for the preview.

### 9.12 The `admin` module

`src/modules/admin/` implements the Admin screens (users, members, spaces/workspaces) on the backend's real contract (see [Admin screens](admin-screens.md)): `api/` (Axios functions and TanStack Query hooks), `lib/` (permission codes read from the session, error wording, `useMemberDetails`), `components/` and `pages/`. Its public interface is small: `buildAdminNav`, `ADMIN_PERMISSIONS` and `AdminPages`, the lazy entry that owns the module's route list (so `/admin` and `/__preview/admin` share one definition). It depends on `auth` only through `@/modules/auth`, and on `shared` for generic UI (`SectionCard`, `StatCard`, `Tabs`, `DialogActions`, DataGrid).

### 9.13 Route-level lazy loading

The login page must not download the Admin area, the DataGrid or drag-and-drop. `AdminPages` is lazy (`lazy(() => import(...))` inside the module's `index.js`), so Vite emits it as a separate chunk loaded when an admin opens `/admin`. The production-build test asserts that the entry script does not contain the Admin or DataGrid code, and an e2e test asserts the login page requests none of those modules. New feature areas should follow the same pattern: a small eager interface and a lazy page entry.

### 9.8 Development API proxy (outside the layers)

`vite.api-proxy.js` at the repository root is config-time Node code, not application code: it is not under `src/`, is not bundled, and no layer imports it. It is the single place where `/api` is forwarded in development, so no business module owns or duplicates proxy configuration; every module reaches the backend only through the shared `apiClient` in `shared/lib/api`. It is development infrastructure only, and production routing of `/api` is a deployment concern (see [Development guide](development-guide.md#development-api-proxy)). The only coupling to `src/` is a documented pair of constants (the proxy error header and codes) that `shared/lib/api/apiError.js` recognizes; a test keeps them equal.

## 10. Deferred decisions

Resolved and recorded elsewhere in this document: the module `index.js` public-interface exception (section 4), `app/layouts/` as the placement for shell components (section 2), the use of explicitly verified Figma values for design tokens (section 12), and the approved `ErrorBoundary` to `ErrorFallback` exception (section 3).

| Decision                                                             | Why deferred                                                                      |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Timing and approval of the physical migration                        | A separate, controlled step before any business module is built                   |
| Module boundaries and names                                          | Depend on the PMS domain and backend contracts, which are undefined               |
| Cycle-detection tooling and module public-interface enforcement      | Deferred; no real modules yet, and any new dev dependency needs separate approval |
| A permanent architecture-rule test suite                             | Not in the Phase A.2 scope; to be proposed separately                             |
| Auth, onboarding and error layout structure                          | Not designed beyond the Login screen                                              |
| Backend API contracts, authentication and authorization architecture | Still open (see the foundation document)                                          |

## 11. Controlled migration plan (proposed; not started)

The migration is its own approved step, done **before** any business module code, and as a sequence of small behavior-neutral commits.

**Progress:** steps 3.1 (`shared/config`, `shared/lib/api`, `shared/lib/query`; Phase A.1.1), 3.2 (`shared/ui`, the error components and `shared/styles`; Phase A.1.2) and 3.3 (the `app` layer: entry files, providers, routes with `routePaths`, layouts, pages and the store; Phase A.1.3) are **complete**, each using plain file moves with import-path-only changes. The only configuration change was the script path in the root `index.html`, which now points to `/src/app/main.jsx`. `src/test/` stays in place as test tooling.

1. **Preconditions.** Explicit approval; clean working tree; lint, format, tests (227), coverage (100%) and build green on the starting commit.
2. **Use `git mv`.** Files move with their colocated tests so history is preserved. No file contents change except import paths.
3. **Order**, one commit per group, running every gate after each:
   1. `shared/config`, `shared/lib/api`, `shared/lib/query`
   2. `shared/ui`, the error components (`ErrorFallback` in `shared/ui`, `ErrorBoundary` in `shared/lib/error`) and `shared/styles` (done in A.1.2)
   3. `app/store`, `app/routes` (with `routePaths`), `app/layouts`, `app/pages`, `app/providers`, then the entry files
4. **Imports** are updated to the new `@/` paths. Documentation paths and the README folder tree are updated in the same step.
5. **Verification per step:** the full test count and coverage must equal the baseline; the production build must succeed; the `dist` output must be equivalent aside from hashes; a browser smoke check of the home and 404 routes.
6. **Enable enforcement** (section 9) only after the move, in its own commit. _Done in Phase A.2 for the `shared` layer; module public-interface enforcement waits for real modules._
7. **Rollback:** each commit is reverted independently; no step mixes moves with behavior changes.
8. `src/modules/` is created only when the first real business feature is approved, and starts with that single module.

## 12. Design system foundations (partially implemented)

This section records verified facts and open questions for the design-token and restyling phases. **Implemented so far (Phases B.2.1, B.2.2 and the source-detection follow-up):** the semantic color tokens (brand, text, surface, border, focus and feedback colors) in `src/shared/styles/theme.css`; the self-hosted Inter variable font (Latin subset) registered in `src/shared/styles/index.css` under a separate `--font-ui` token; the mapping of the type, spacing, radius, control-size, icon and focus scale onto Tailwind's built-in utilities (no new tokens were needed); and Tailwind source detection restricted to production sources. Apart from the brand color and the Figma-verified values, the token values are **project-owner-approved provisional engineering defaults, not designer-confirmed**. Inter is **registered but not applied** to any rendered text. **Not implemented:** any restyling of existing components, the application shell, dark mode, business status and priority colors, and final shell dimensions. The specification and the exact implemented values are in [Design system](design-system.md); the tables in this section are Phase A.2 planning notes.

The full token specification, including evidence, accessibility findings, the font package evaluation and the proposed Tailwind structure, is in [Design system](design-system.md). It is a specification only; nothing in it is implemented.

### Figma values versus the installed Tailwind palette

The Figma file uses hex values that look like Tailwind's slate scale. The installed Tailwind (4.3.5) defines its colors in OKLCH, so they were converted to sRGB and compared. **Equivalence cannot be assumed** because most values differ slightly:

| Role in Figma | Figma hex | Installed Tailwind (converted) | Same? |
| ---------------------- | --------- | ----------------------------------- | ----- | --- |
| Subtle surface | `#f8fafc` | `slate-50` `#f8fafc` | Yes |
| Subtle border | `#f1f5f9` | `slate-100` `#f1f5f9` | Yes |
| Default border | `#e2e8f0` | `slate-200` `#e2e8f0` | Yes |
| Control border | `#cbd5e1` | `slate-300` `#cad5e2` | No |
| Subtle text / labels | `#94a3b8` | `slate-400` `#90a1b9` | No |
| Muted text | `#64748b` | `slate-500` `#62748e` | No |
| Default text | `#475569` | `slate-600` `#45556c` | No |
| Strong text | `#334155` | `slate-700` `#314158` | No |
| Dark text | `#1e293b` | `slate-800` `#1d293d` | No |
| Heading | `#0f172a` | `slate-900` `#0f172b` | No |
| Active navigation fill | `#eff6ff` | `blue-50` `#eff6ff` | Yes |
| Brand (approved) | `#0052ff` | none (nearest `blue-600` `#155dfc`) | No |

The conversion was calculated, not read from a rendering. **Decision:** semantic design tokens use **explicitly verified Figma values** defined in `@theme`, and do not alias Tailwind palette names whose values are not equivalent. Note that the existing components already use Tailwind's own slate values (for example `slate-500` borders), which therefore differ slightly from Figma's.

### Fractional Figma values and normalized values (kept separate)

Figma exports fractional numbers. Two scale factors are visible. The "normalized" column is **inferred** and **pending designer confirmation**; it is not an approved implementation value.

| Property | Figma (as exported) | Inferred normalized | Scale factor |
| ----------------- | ------------------- | ------------------- | ------------ | --- |
| Body text | 14.274 px | 12 px | 1.1895 |
| Header brand text | 19.033 px | 16 px | 1.1895 |
| Heading | 23.791 px | 20 px | 1.1895 |
| Micro text | 11.895 px | 10 px | 1.1895 |
| Table header text | 13.085 px | 11 px | 1.1895 |
| Large radius | 9.516 px | 8 px | 1.1895 |
| Small radius | 4.758 px | 4 px | 1.1895 |
| Icon-rail tile | 42.188 px | 36 px | 1.1719 |
| Icon-rail icon | 23.438 px | 20 px | 1.1719 |
| Icon-rail radius | 9.375 px | 8 px | 1.1719 |

If the normalized values are right, the design body text is 12 px, which is smaller than the 14 px (`text-sm`) the current components use. That needs a designer decision, not an assumption.

### Accessibility: Figma values that must not be implemented as-is

Required levels are WCAG 2.2 AA: text contrast 4.5:1 (1.4.3), non-text contrast of 3:1 for the visible boundary of form controls and for focus indicators (1.4.11, 2.4.11). Ratios below are calculated from the hex values.

| Figma value               | Used for                                       | Ratio on white / `#f8fafc` | Requirement | Result  | Proposed accessible alternative (for designer review)   |
| ------------------------- | ---------------------------------------------- | -------------------------- | ----------- | ------- | ------------------------------------------------------- |
| `#94a3b8` text            | Table headers, placeholders, tagline, "SPACES" | 2.56 / 2.45                | 4.5:1       | Fails   | `#64748b` (4.76 / 4.55)                                 |
| `#e2e8f0` control border  | Search field, form inputs                      | 1.23 / 1.18                | 3:1         | Fails   | A darker control border such as `#7b8ba1` (3.47 / 3.32) |
| `#cbd5e1` checkbox border | Checkboxes                                     | 1.48 / 1.42                | 3:1         | Fails   | Same control border, `#7b8ba1`                          |
| Focus ring                | All interactive elements                       | not designed               | 3:1         | Missing | Brand blue `#0052ff` outline (5.75 / 5.50)              |

Passing values: `#64748b` text 4.76, `#334155` text 10.35, `#0052ff` on white 5.75. Decorative separators (such as `#e2e8f0` dividers) are not subject to the non-text requirement. Disabled controls are exempt, but the designer should still confirm their appearance. The proposed alternatives are suggestions for the designer to evaluate; none is approved or implemented.

### Font and icons

- **Font (installed):** self-hosted Inter through `@fontsource-variable/inter` **5.3.1** (SIL Open Font License 1.1) is installed and bundled locally by Vite, with no CDN. Only the **Latin** subset (one 48,256 byte file) is registered, because English is the only confirmed language; other scripts fall back to the system stack until a requirement is confirmed. It is registered under the `--font-ui` token with `font-display: swap`, and it is **not applied** to any page (Tailwind's default page font is unchanged), because applying it changes text metrics before the designer confirms sizes. The registration lives in `src/shared/styles/index.css`. Open items: language subsets, the type scale that must precede activation, and whether the deployed app needs a separate font license notice. Details: [Design system, section 12.2](design-system.md#122-inter-font-registered-not-applied).
- **Icons:** prefer the existing `lucide-react`. Final selection must match the approved Figma designs; custom SVGs only where justified.
- **Primary color:** `#0052ff` is approved and implemented as `--color-brand`, with hover, active and subtle companions, but no component uses them yet. Button restyling happens in Phase C and must keep the current behavior and accessibility.

## 13. Designer clarification questions

1. Are the 1.1895× and 1.1719× scale factors intentional? What are the intended base sizes, and is the design body text really 12 px?
2. Confirm `#0052ff` and define its hover, pressed, focus and disabled shades.
3. Can the `#94a3b8` text and `#e2e8f0` / `#cbd5e1` control borders be replaced with accessible values (see the table above)?
4. What are the focus, error, disabled, loading and hover states for buttons, inputs, selects, checkboxes, rows and navigation?
5. What are the tablet and mobile layouts, and how do the icon rail and secondary sidebar collapse?
6. Which icon set is used, and where are the exported logo and illustration assets?
7. What are the final status, priority and chip colors (hex values)?
8. Is dark mode in scope?
9. Which screens are final, and which are exploratory? Are the "Click up" and "From Asana" images reference-only?
10. What are the card radius, card shadow, modal and overlay specifications?
11. What are the AI, Layers, Analytics and Apps icon-rail destinations?
12. What do the authentication and onboarding layouts look like beyond the Login screen?

## 14. Roadmap relationship

This document covers Phase A and records the Phase A.1.1 to A.1.3 migrations and the Phase A.2 dependency enforcement of the design-system and layout roadmap. The confirmed design tokens and font foundation (Phase B.2.1) are recorded in [Design system](design-system.md), and the remaining designer confirmations are in section 13 and in that document's checklist. Later phases (tokens, restyling, shared layout, layout integration, regression tests, visual comparison, responsive and accessibility verification, documentation updates) each need their own approval, and the folder migration in section 11 is a separate approved step before any business module.
