import { lazy, Suspense } from 'react'
import Spinner from '@/shared/ui/Spinner'

// Where the workspace screens get their data (see modules/workspace/data).
// Production: the API source (the default of the context), nothing to render.
// Under `vite` only: the clearly identified sample-data source, so the screens
// can be developed in the real authenticated routes while the backend has no
// dashboard, project or task API. `VITE_WORKSPACE_DATA=api` turns it off to see
// exactly what production shows. Both conditions are compile-time constants, so
// a production build drops this import and everything under src/dev (checked
// by devPreviewExclusion.test). It sits inside RequireAuth: it grants nothing
// and bypasses no sign-in.
const MockWorkspaceSource =
  import.meta.env.DEV && import.meta.env.VITE_WORKSPACE_DATA !== 'api'
    ? lazy(() => import('@/dev/workspace/MockWorkspaceSource'))
    : null

function WorkspaceSource({ children }) {
  if (!MockWorkspaceSource) return children
  return (
    <Suspense fallback={<Spinner label="Loading sample workspace" />}>
      <MockWorkspaceSource>{children}</MockWorkspaceSource>
    </Suspense>
  )
}

export default WorkspaceSource
