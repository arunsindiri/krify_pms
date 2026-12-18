// Public interface of the workspace module (the user's workspace screens).
// Everything outside the module imports it only through this file.
import { lazy } from 'react'

// The Home dashboard is lazy (it pulls in the DataGrid and the charts), so the
// application shell, which only needs CreateProjectDialog, does not load it.
export const WorkspaceHome = lazy(
  () => import('@/modules/workspace/components/WorkspaceHome'),
)
export {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  filterProjects,
  NO_HOME_DATA,
  greetingFor,
} from '@/modules/workspace/model/homeData'
export { default as CreateProjectDialog } from '@/modules/workspace/components/CreateProjectDialog'
export {
  API_WORKSPACE_SOURCE,
  WorkspaceSourceProvider,
  useWorkspaceSource,
} from '@/modules/workspace/data/workspaceSource'
