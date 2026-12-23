import { lazy, Suspense } from 'react'
import { Outlet, Route, Routes } from 'react-router'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import AuthenticatedLayout from '@/app/layouts/AuthenticatedLayout'
import MainLayout from '@/app/layouts/MainLayout'
import HomePage from '@/app/pages/HomePage'
import NotFoundPage from '@/app/pages/NotFoundPage'
import { AdminPages, TeamDetailsPage, TeamsPage } from '@/modules/admin'
import { AutomationsPage } from '@/modules/automations'
import { WorkflowsPage } from '@/modules/workflows'
import { RequireAdmin, RoleHome, SignInPage } from '@/modules/auth'
import BrandLoader from '@/shared/ui/BrandLoader'

// The project screens (TaskGrid, board, task details) are a lazy chunk, so the
// login page and the entry bundle do not load them.
const ProjectPage = lazy(() => import('@/app/pages/ProjectPage'))

// Development-only component preview (Phase 2.1). `import.meta.env.DEV` is
// replaced by `false` in a production build, so this lazy import, its route and
// everything under src/dev are removed from the bundle (checked by a test that
// runs a real production build). There is no flag or URL that enables it in
// production.
const DevPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/dev/preview/PreviewPage'))
  : null
// The same development-only gate applies to the application shell preview: the
// real MainLayout without the sign-in guard, for developing screens while the
// backend is unavailable. It does not touch the guarded production routes.
// Admin preview (/__preview/admin): the real MainLayout with the Admin
// navigation, without the sign-in guard, for reviewing the layout while
// the backend is unavailable. It creates no session: the user is only a
// presentational, clearly synthetic label for the header (not auth state), and
// the real /admin routes stay behind the authentication and admin checks. The
// DEV gate is replaced by `false` in a production build, so none of this ships.
const ShellPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/dev/shell/ShellPreviewPage'))
  : null
const AdminPreviewShell = import.meta.env.DEV
  ? lazy(() => import('@/app/routes/AdminPreviewShell'))
  : null
const WorkspacePreviewShell = import.meta.env.DEV
  ? lazy(() => import('@/app/routes/WorkspacePreviewShell'))
  : null
const AdminPreviewApp = import.meta.env.DEV
  ? lazy(() => import('@/dev/admin/AdminPreviewApp'))
  : null
const ProjectListPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/dev/project-list/ProjectListPreviewPage'))
  : null
const HomePreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/dev/workspace/HomePreviewPage'))
  : null
const DataGridPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/dev/data-grid/DataGridPreviewPage'))
  : null

// The Admin screens and their routes live in the admin module (AdminPages, a
// lazy chunk), so the route list exists once and the login page never loads
// them. The index and splat routes hand every /admin path to the module (a
// splat route alone does not match its parent's exact path).
const ROUTE_FALLBACK = (
  <div className="flex min-h-full w-full items-center justify-center p-6">
    <BrandLoader size="lg" label="Loading" />
  </div>
)
const ADMIN_PREVIEW_PAGES = import.meta.env.DEV ? (
  <Suspense fallback={ROUTE_FALLBACK}>
    <AdminPreviewApp />
  </Suspense>
) : null
const ADMIN_PAGES = (
  <Suspense fallback={ROUTE_FALLBACK}>
    <AdminPages />
  </Suspense>
)

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthenticatedLayout />}>
        <Route
          path={ROUTE_PATHS.HOME}
          element={
            <RoleHome adminPath={ROUTE_PATHS.ADMIN}>
              <HomePage />
            </RoleHome>
          }
        />
        <Route path={ROUTE_PATHS.SPACE} element={<HomePage />} />
        <Route
          path={ROUTE_PATHS.AUTOMATIONS}
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <AutomationsPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTE_PATHS.WORKFLOWS}
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <WorkflowsPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTE_PATHS.TEAMS}
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <TeamsPage />
            </Suspense>
          }
        />
        <Route
          path={`${ROUTE_PATHS.TEAMS}/:teamId`}
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <TeamDetailsPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTE_PATHS.PROJECT}
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <ProjectPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTE_PATHS.ADMIN}
          element={
            <RequireAdmin>
              <Outlet />
            </RequireAdmin>
          }
        >
          <Route index element={ADMIN_PAGES} />
          <Route path="*" element={ADMIN_PAGES} />
        </Route>
      </Route>
      <Route path={ROUTE_PATHS.LOGIN} element={<SignInPage />} />
      {import.meta.env.DEV && (
        <Route
          path="/__preview"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <DevPreviewPage />
            </Suspense>
          }
        />
      )}
      {import.meta.env.DEV && (
        <Route
          path="/__preview/admin"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <AdminPreviewShell />
            </Suspense>
          }
        >
          <Route index element={ADMIN_PREVIEW_PAGES} />
          <Route path="*" element={ADMIN_PREVIEW_PAGES} />
        </Route>
      )}
      {import.meta.env.DEV && (
        <Route path="/__preview/shell" element={<MainLayout />}>
          <Route
            index
            element={
              <Suspense fallback={ROUTE_FALLBACK}>
                <ShellPreviewPage />
              </Suspense>
            }
          />
        </Route>
      )}
      {import.meta.env.DEV && (
        <Route
          path="/__preview/home"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <WorkspacePreviewShell />
            </Suspense>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={ROUTE_FALLBACK}>
                <HomePreviewPage />
              </Suspense>
            }
          />
        </Route>
      )}
      {import.meta.env.DEV && (
        <Route
          path="/__preview/project-list"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <WorkspacePreviewShell />
            </Suspense>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={ROUTE_FALLBACK}>
                <ProjectListPreviewPage />
              </Suspense>
            }
          />
        </Route>
      )}
      {import.meta.env.DEV && (
        <Route
          path="/__preview/automations"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <WorkspacePreviewShell />
            </Suspense>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={ROUTE_FALLBACK}>
                <AutomationsPage />
              </Suspense>
            }
          />
        </Route>
      )}
      {import.meta.env.DEV && (
        <Route
          path="/__preview/workflows"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <WorkspacePreviewShell />
            </Suspense>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={ROUTE_FALLBACK}>
                <WorkflowsPage />
              </Suspense>
            }
          />
        </Route>
      )}
      {import.meta.env.DEV && (
        <Route
          path="/__preview/data-grid"
          element={
            <Suspense fallback={ROUTE_FALLBACK}>
              <DataGridPreviewPage />
            </Suspense>
          }
        />
      )}
      <Route path={ROUTE_PATHS.NOT_FOUND} element={<NotFoundPage />} />
    </Routes>
  )
}

export default AppRoutes
