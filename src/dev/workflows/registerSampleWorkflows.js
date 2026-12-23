// DEVELOPMENT ONLY: importing this module gives the workflows screens their
// sample projects and workflows. It is imported by the development data
// sources (dev/workspace/MockWorkspaceSource and the workspace preview shell),
// which a production build never loads.
import { setWorkflowSampleData } from '@/modules/workflows'
import { SAMPLE_PROJECTS } from '@/dev/automations/sampleAutomations'
import { buildSampleWorkflows } from '@/dev/workflows/sampleWorkflows'

setWorkflowSampleData({
  projects: SAMPLE_PROJECTS,
  buildWorkflows: buildSampleWorkflows,
})
