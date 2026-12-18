// DEVELOPMENT ONLY: importing this module gives the automations screens their
// sample projects and rules. It is imported by the development data sources
// (dev/workspace/MockWorkspaceSource and the workspace preview shell), which a
// production build never loads.
import { setAutomationSampleData } from '@/modules/automations'
import {
  SAMPLE_PROJECTS,
  buildSampleRules,
} from '@/dev/automations/sampleAutomations'

setAutomationSampleData({
  projects: SAMPLE_PROJECTS,
  buildRules: buildSampleRules,
})
