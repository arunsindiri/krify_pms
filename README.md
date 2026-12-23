# Krify PMS — Frontend

Frontend for **Krify PMS**, a Project Management System.

**Status:** the frontend foundation plus the first screens, built on the backend's real contract where it exists.

- **In place:** routing with route-level lazy loading, centralized Axios client, TanStack Query, error handling, the design-token foundation and shared UI (Button, Dialog, Menu, Tabs, DataGrid and more), the responsive application shell, the **Login page** with Google sign-in and an HttpOnly cookie session ([docs/google-sign-in.md](docs/google-sign-in.md)), **role-based landing** (an Org Admin lands in the Admin area), and the `work-items` module (TaskGrid).
- **Admin area** (`/admin`, Org Admin only): Dashboard, Members, Member details, Spaces and Space details (with members) on real endpoints; Projects states the missing backend API ([docs/admin-screens.md](docs/admin-screens.md)).
- **Project List** (Figma node 139:48) exists only as a development preview with fixture data, because the backend has no project or task API ([docs/work-items.md](docs/work-items.md)).
- **Development previews** (`/__preview/*`, absent from production builds) run the real screens on contract-based fixtures while no backend is reachable.
- **Automations** (`/automations`, Asana-style rules) and **Workflows** (`/workflows`, an n8n-style canvas of connected nodes) are frontend only: they are stored in the browser and do not run until a backend exists.
- **Not done yet:** live validation against the deployed backend (no domain yet), business screens beyond the above, the administrator-contact link of the login page, and the APIs listed as pending in the docs. The foundation is not claimed to be production-ready.

## Tech stack

Sign-in and the Admin area are built on the backend's API. Screens whose API does not exist yet (projects, automations, workflows) run on development sample data, kept in the browser (`localStorage`) where they can be edited.

**Application**

| Area                 | Technology                                       | Used for                                                                             |
| -------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Language             | JavaScript (JSX)                                 | All source code (no TypeScript)                                                      |
| UI                   | React 19                                         | Components and screens                                                               |
| Build and dev server | Vite 8                                           | Development server and production builds                                             |
| Styling              | Tailwind CSS v4                                  | Styling through Krify's design tokens (`src/shared/styles/theme.css`)                |
| Icons and font       | Lucide React, Inter (self-hosted)                | Icons; the application font                                                          |
| Routing              | React Router 8                                   | Pages and route-level lazy loading                                                   |
| Server data          | TanStack Query (+ Devtools)                      | Loading, caching and saving data                                                     |
| App state            | Redux Toolkit, React Redux                       | Shared application state                                                             |
| HTTP                 | Axios                                            | Central API client for the backend                                                   |
| Large lists          | TanStack Virtual                                 | Virtualized rows in the DataGrid                                                     |
| Drag and drop        | @dnd-kit                                         | Reordering in the project screens                                                    |
| Workflow canvas      | Own code (`src/shared/ui/useCanvasView.js`), SVG | Pan, pinch and zoom, node dragging and connection lines in Automations and Workflows |
| Dialogs              | Native `<dialog>` element                        | Modal dialogs and the full-screen editors                                            |

**Quality**

| Tool                                                        | Used for                 |
| ----------------------------------------------------------- | ------------------------ |
| Vitest, React Testing Library, jsdom                        | Unit and component tests |
| Playwright (Chrome)                                         | Checks in a real browser |
| ESLint (with React Hooks rules and architecture boundaries) | Linting                  |
| Prettier                                                    | Formatting               |

**Hosting and deployment**

| Tool                                                  | Used for                                                                                                             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Git and GitHub                                        | Source code; `main` is live, `dev` is the work branch                                                                |
| GitHub Actions (`.github/workflows/deploy-pages.yml`) | Builds and deploys on every push                                                                                     |
| GitHub Pages, custom domain                           | Demo build (`npm run build:demo`): `main` at https://pms.6281401.xyz/, `dev` at https://pms.6281401.xyz/preview/dev/ |

## Requirements

- Node.js `>=22.22.0`
- npm `>=10`

## Quick start

```bash
npm ci                       # reproducible install from package-lock.json
cp .env.example .env.local   # VITE_API_BASE_URL=/api; set API_PROXY_TARGET when the backend is available (and VITE_GOOGLE_CLIENT_ID)
npm run dev                  # http://localhost:5173
```

`VITE_*` variables are bundled into the browser build and are public; never put secrets in them. `API_PROXY_TARGET` is server-side only. The `/api` base URL is a **development** proxy setup (see the [Development guide](docs/development-guide.md#development-api-proxy)); staging and production need a reverse proxy.

## Common commands

| Command                 | Description                      |
| ----------------------- | -------------------------------- |
| `npm run dev`           | Start the dev server             |
| `npm run build`         | Production build to `dist/`      |
| `npm run preview`       | Preview the production build     |
| `npm run lint`          | Run ESLint                       |
| `npm run format:check`  | Check formatting                 |
| `npm test`              | Run the test suite once          |
| `npm run test:coverage` | Run tests with a coverage report |

The full list of scripts is in the [Development guide](docs/development-guide.md#scripts).

## Documentation

| Document                                           | Contents                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Architecture](docs/architecture.md)               | Target Modular Monolith architecture, dependency rules, migration plan (conventions only)                                                                                                                                                                                                                                         |
| [Design system](docs/design-system.md)             | Design tokens and specification: semantic colors, the Inter registration and the restyled shared UI components (Phase C); the application header and both sidebars, integrated into `MainLayout` as the responsive application shell (Phases D.1 to E); the Login page, its Figma verification and known differences (section 20) |
| [Frontend foundation](docs/frontend-foundation.md) | Current structure, conventions, per-area reference, roadmap, open decisions                                                                                                                                                                                                                                                       |
| [Development guide](docs/development-guide.md)     | Setup, environment variables, scripts, workflow, troubleshooting                                                                                                                                                                                                                                                                  |
| [Google Sign-In](docs/google-sign-in.md)           | Frontend integration with Google Identity Services: setup, SDK lifecycle, security, proposed backend layers, Figma differences                                                                                                                                                                                                    |
| [Testing guide](docs/testing-guide.md)             | Running and writing tests, coverage baseline, limitations                                                                                                                                                                                                                                                                         |

## Project structure

The source is physically organized into `src/app/` (composition: entry point, providers, routes, layouts, pages, store) and `src/shared/` (reusable infrastructure and UI), following the approved Modular Monolith. The `modules` layer has its first module, `auth`, which holds the public login page (`/login`; no authentication is implemented yet); no other business modules exist. ESLint enforces the basic dependency boundaries (`shared` must not import `app`, modules or test code; infrastructure must not import UI); module public-interface and cycle-detection enforcement are deferred. See [Architecture](docs/architecture.md) and [Development guide](docs/development-guide.md#project-structure).

## Testing

About 1,200 tests in 115 files run with Vitest and React Testing Library; the coverage baseline over `src/` is measured but no threshold is enforced. Tests run in jsdom, so real-browser layout and styling are verified manually. Details and limits are in the [Testing guide](docs/testing-guide.md).

## Known limitations

- **Authentication is pending.** The Login page is UI only and the Google SDK integration is not enabled. Still needed: a Google Cloud OAuth client (client ID and authorized origins), the backend authentication contract and API function, the credential handler that submits the ID token, the post-login redirect, session handling, route guards, and a verified administrator-contact destination (until then "Contact your administrator" is plain text, not a link).
- No business features or backend integration.
- Login fidelity: it matches the Figma frame closely at 1920 by 1200 (measured), but text widths differ by up to about 2 percent because the page uses the centralized `Inter Variable` build rather than Figma's Inter; the tablet and mobile layouts are provisional (Figma has no variants). Details: [Design system, section 20](docs/design-system.md#20-implemented-in-phase-11-login-page-modulesauth).
- No end-to-end test suite or monitoring. The only deployment is the GitHub Pages demo (see Tech stack).
- Production hosting must serve `index.html` for unknown paths (SPA fallback); see [Routing](docs/frontend-foundation.md#production-hosting-spa-fallback-required).
- Open decisions (final architecture, API contracts, auth, design system, repository and CI/CD strategy) are listed in the [Frontend foundation](docs/frontend-foundation.md#team-lead-review-summary).

## Troubleshooting

See the [Development guide](docs/development-guide.md#troubleshooting). If the dev server shows a stale-dependency error such as `Invalid hook call`, restart it with `npm run dev -- --force` and hard-reload the tab.
