import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import { ShareProjectDialog } from '@/modules/admin'
import { useWorkspaceSource } from '@/modules/workspace'
import { ProjectListScreen, useTaskGridView } from '@/modules/work-items'
import ErrorState from '@/shared/ui/ErrorState'
import BrandLoader from '@/shared/ui/BrandLoader'

const VIEWS = ['overview', 'list', 'board', 'calendar']

function ProjectContent({ projectId, view }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const source = useWorkspaceSource()
  const result = source.useProject(projectId)
  const [fallbackView, setFallbackView] = useTaskGridView(
    result.props?.fields ?? [],
  )
  const [shareOpen, setShareOpen] = useState(false)

  if (result.status === 'loading') {
    return (
      <div className="flex min-h-full w-full items-center justify-center p-6">
        <BrandLoader size="lg" label="Loading project" />
      </div>
    )
  }
  if (result.status === 'error') {
    return (
      <div className="p-6">
        <ErrorState
          headingLevel={1}
          title="Could not load project"
          message="There was a problem loading this project from the server."
        />
      </div>
    )
  }
  if (result.status === 'unavailable' || result.status === 'not-found') {
    const missing = result.status === 'not-found'
    return (
      <div className="p-6">
        <ErrorState
          headingLevel={1}
          title={
            missing ? 'Project not found' : 'Projects are not available yet'
          }
          message={
            missing
              ? 'This project does not exist or you do not have access to it.'
              : 'The project list needs the backend project and task APIs, which are not connected yet.'
          }
        />
        <Link
          to={ROUTE_PATHS.HOME}
          className="mt-4 inline-block text-sm font-semibold text-brand"
        >
          Back to Home
        </Link>
      </div>
    )
  }
  if (result.gone) {
    return (
      <p role="status" className="p-6 font-ui text-fg-secondary">
        {result.gone} (sample data: nothing is stored).
      </p>
    )
  }
  const canShareApi =
    source.kind === 'api' && Boolean(result.props?.project?.id)

  return (
    <>
      <ProjectListScreen
        {...result.props}
        view={result.props.view ?? fallbackView}
        onViewChange={result.props.onViewChange ?? setFallbackView}
        activeView={view}
        onActiveViewChange={(next) =>
          navigate(`/projects/${projectId}/${next}`)
        }
        defaultOpenItemId={params.get('task')}
        onShare={canShareApi ? () => setShareOpen(true) : undefined}
      />
      {canShareApi && (
        <ShareProjectDialog
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          project={result.props.project}
          canManage={Boolean(result.props.canManageMembers)}
          readOnly={Boolean(result.props.readOnly)}
        />
      )}
    </>
  )
}

/**
 * "/projects/:projectId/:view?": a project's screens (Overview, List, Board).
 * The data and the edit callbacks come from the workspace source; this page only
 * routes. Keyed by project so each project starts from its own state.
 */
function ProjectPage() {
  const { projectId, view } = useParams()
  return (
    <ProjectContent
      key={projectId}
      projectId={projectId}
      view={VIEWS.includes(view) ? view : 'list'}
    />
  )
}

export default ProjectPage
