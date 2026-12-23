// DEVELOPMENT-ONLY sample-data source for the workspace screens, mounted inside
// the authenticated shell under `vite` (see app/providers/WorkspaceSourceProvider).
// Sign-in, roles and the Admin area are untouched. It simulates nothing of the
// server: edits live in the page and are lost on reload, and Add project says so.
//   VITE_WORKSPACE_DATA=api   turns it off (what production shows)
import { useMemo } from 'react'
import { WorkspaceSourceProvider } from '@/modules/workspace'
import { HOME_DATA } from '@/dev/workspace/homeFixtures'
import {
  DEFAULT_SPACE,
  SAMPLE_SPACES,
  projectById,
  spaceById,
} from '@/dev/workspace/mockWorkspace'
import useMockProject from '@/dev/workspace/useMockProject'
// the Automations screen uses its own sample projects and rules
import '@/dev/automations/registerSampleAutomations'
import '@/dev/workflows/registerSampleWorkflows'

const NOT_CREATED =
  'The backend has no project API yet, so nothing was created (sample data).'

function useSpaces() {
  return { spaces: SAMPLE_SPACES }
}

function useHome(spaceId) {
  const space = spaceById(spaceId) ?? DEFAULT_SPACE
  return {
    status: 'ready',
    space: { code: space.code, name: space.name },
    data: HOME_DATA,
  }
}

function useProject(projectId) {
  const found = projectById(projectId)
  // the hook is always called; an unknown id just does not use it
  const { gone, props } = useMockProject({
    project: found ?? { code: '', name: '' },
  })
  if (!found) return { status: 'not-found' }
  return { status: 'ready', gone, props }
}

const SOURCE = Object.freeze({
  kind: 'sample',
  useSpaces,
  useHome,
  useProject,
  onCreateProject: () => NOT_CREATED,
})

export default function MockWorkspaceSource({ children }) {
  const value = useMemo(() => SOURCE, [])
  return (
    <WorkspaceSourceProvider value={value}>{children}</WorkspaceSourceProvider>
  )
}
