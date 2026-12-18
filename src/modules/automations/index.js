// Public interface of the automations module (workspace automation rules).
// Everything outside the module imports it only through this file. The page is
// lazy, so the shell does not load the rule builder or the sample data.
import { lazy } from 'react'

export const AutomationsPage = lazy(
  () => import('@/modules/automations/components/AutomationsPage'),
)
// Development code hands the local store its sample data (there is no backend).
export { setAutomationSampleData } from '@/modules/automations/data/automationDb'
