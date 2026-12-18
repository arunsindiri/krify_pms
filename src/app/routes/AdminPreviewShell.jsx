import { useSearchParams } from 'react-router'
import MainLayout from '@/app/layouts/MainLayout'
import WorkspaceNav from '@/app/layouts/WorkspaceNav'
import { buildAppNavigation } from '@/app/layouts/appNavigation'
import AdminPreviewRuntime from '@/dev/admin/AdminPreviewRuntime'
import { projectsOf, readPreviewScenario } from '@/dev/admin/previewScenario'

// Development only (lazy and DEV-gated in AppRoutes, so it never ships): the
// real MainLayout and workspace navigation tree on the Admin fixture backend,
// without a sign-in. The Admin screens are its child route.
const PATH = '/__preview/admin'
const NAV = buildAppNavigation({
  isAdmin: true,
  inAdmin: true,
  adminPath: PATH,
})
const USER = { name: 'Preview Admin', role: 'Org Admin' }

export default function AdminPreviewShell() {
  const [params] = useSearchParams()
  const { key, scenario, permissions, samples } = readPreviewScenario(params)
  return (
    <AdminPreviewRuntime
      key={key}
      scenario={scenario}
      permissions={permissions}
    >
      <MainLayout
        {...NAV}
        secondaryNav={
          <WorkspaceNav
            inAdmin
            adminPath={PATH}
            projectsOf={samples ? projectsOf : undefined}
          />
        }
        user={USER}
        onAccountClick={() => {}}
      />
    </AdminPreviewRuntime>
  )
}
