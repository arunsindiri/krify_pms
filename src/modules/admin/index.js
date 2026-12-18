// Public interface of the admin module. Everything outside the module imports
// it only through this file. The pages are lazy (one chunk, loaded when the
// Admin area opens); the navigation and permission codes are small and eager.
import { lazy } from 'react'

export { buildAdminNav } from '@/modules/admin/adminNav'
export { ADMIN_PERMISSIONS } from '@/modules/admin/lib/permissions'
export const AdminPages = lazy(() => import('@/modules/admin/AdminPages'))
export const TeamsPage = lazy(() => import('@/modules/admin/pages/TeamsPage'))
export const TeamDetailsPage = lazy(
  () => import('@/modules/admin/pages/TeamDetailsPage'),
)
export { default as ShareProjectDialog } from '@/modules/admin/components/projects/ShareProjectDialog'
export {
  useSidebarSpaces,
  useWorkspace,
  useWorkspaces,
} from '@/modules/admin/api/workspaceQueries'
export {
  useCreateProject,
  useProject,
  useProjects,
  useSidebarProjects,
  useUpdateProject,
} from '@/modules/admin/api/projectQueries'
export {
  useCreateProjectGroup,
  useCreateStatusDefinition,
  useDeleteProjectGroup,
  useDeleteStatusDefinition,
  useMoveProjectGroup,
  useMoveStatusDefinition,
  useProjectGroups,
  useStatusDefinitions,
  useUpdateProjectGroup,
  useUpdateStatusDefinition,
} from '@/modules/admin/api/projectConfigQueries'
export { describeAdminError } from '@/modules/admin/lib/adminErrors'
export { useAdminPermissions } from '@/modules/admin/lib/permissions'
