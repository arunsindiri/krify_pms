// Public interface of the workflows module (n8n-style workflow builder).
// Everything outside the module imports it only through this file. The page is
// lazy, so the shell does not load the editor or the sample data.
import { lazy } from 'react'

export const WorkflowsPage = lazy(
  () => import('@/modules/workflows/components/WorkflowsPage'),
)
// Development code hands the local store its sample data (there is no backend).
export { setWorkflowSampleData } from '@/modules/workflows/data/workflowDb'
