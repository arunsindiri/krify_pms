import { useLocation } from 'react-router'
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
// The Workflow pages are previewed at /__preview/automations and /__preview/workflows.
const PREVIEW_WORKFLOW_PATHS = {
  automations: '/__preview/automations',
  workflows: '/__preview/workflows',
}
const USER = { name: 'Preview Member', role: 'Member' }
const NOT_CREATED =
  'The backend has no project API yet, so nothing was created (preview only).'

export default function WorkspacePreviewShell() {
  const { pathname } = useLocation()
  const inWorkflow = Object.values(PREVIEW_WORKFLOW_PATHS).includes(
    pathname.replace(/\/$/, ''),
  )
  const nav = buildAppNavigation({
    isAdmin: false,
    inAdmin: false,
    inWorkflow,
    workflowPaths: PREVIEW_WORKFLOW_PATHS,
  })
  return (
    <AdminPreviewRuntime scenario="default">
      <MainLayout
        {...nav}
        secondaryNav={
          inWorkflow ? undefined : (
            <WorkspaceNav
              inAdmin={false}
              projectsOf={projectsOf}
              onCreateProject={() => NOT_CREATED}
            />
          )
        }
        user={USER}
        onAccountClick={() => {}}
      />
    </AdminPreviewRuntime>
  )
}
