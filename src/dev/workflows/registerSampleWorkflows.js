// DEVELOPMENT ONLY: importing this module gives the workflows screens their
// sample projects and workflows. It is imported by the development data
// sources (dev/workspace/MockWorkspaceSource and the workspace preview shell),
// which a production build never loads.
import { setWorkflowSampleData } from '@/modules/workflows'
import { SAMPLE_PROJECTS, SAMPLE_TASKS } from '@/dev/workflows/sampleProjects'
import { buildSampleWorkflows } from '@/dev/workflows/sampleWorkflows'

setWorkflowSampleData({
  projects: SAMPLE_PROJECTS,
  tasks: SAMPLE_TASKS,
  buildWorkflows: buildSampleWorkflows,
})
