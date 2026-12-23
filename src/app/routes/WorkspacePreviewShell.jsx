import MainLayout from '@/app/layouts/MainLayout'
import WorkspaceNav from '@/app/layouts/WorkspaceNav'
import { buildAppNavigation } from '@/app/layouts/appNavigation'
import AdminPreviewRuntime from '@/dev/admin/AdminPreviewRuntime'
import { projectsOf } from '@/dev/admin/previewScenario'
import '@/dev/automations/registerSampleAutomations'
import '@/dev/workflows/registerSampleWorkflows'

// Development only (lazy and DEV-gated in AppRoutes, so it never ships): the
// real MainLayout and workspace navigation tree on the fixture Spaces API, so
// the user workspace previews (Home, project views) show the real shell. There
// is no sign-in. Add project opens Create Project, which says honestly that
// nothing is created: the backend has no project API.
const NAV = buildAppNavigation({ isAdmin: false, inAdmin: false })
const USER = { name: 'Preview Member', role: 'Member' }
const NOT_CREATED =
  'The backend has no project API yet, so nothing was created (preview only).'

export default function WorkspacePreviewShell() {
  return (
    <AdminPreviewRuntime scenario="default">
      <MainLayout
        {...NAV}
        secondaryNav={
          <WorkspaceNav
            inAdmin={false}
            projectsOf={projectsOf}
            onCreateProject={() => NOT_CREATED}
          />
        }
        user={USER}
        onAccountClick={() => {}}
      />
    </AdminPreviewRuntime>
  )
}
