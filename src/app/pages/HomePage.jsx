import { Suspense, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
  useCreateProject,
  useSidebarSpaces,
} from '@/modules/admin'
import { isAdmin, useCurrentUser } from '@/modules/auth'
import {
  CreateProjectDialog,
  WorkspaceHome,
  useWorkspaceSource,
} from '@/modules/workspace'
import { normalizeApiError } from '@/shared/lib/api/apiError'
import BrandLoader from '@/shared/ui/BrandLoader'

function firstNameOf(user) {
  const name = user.displayName?.trim() || user.email.split('@')[0]
  return name.split(/\s+/)[0]
}

/**
 * The signed-in user's Home (the Overview dashboard, Figma 132:624), for "/"
 * and for a chosen space ("/spaces/:spaceId"). Reuses CreateProjectDialog and
 * useCreateProject so creating a project refreshes both the dashboard and sidebar.
 */
function HomePage() {
  const { me } = useCurrentUser()
  const { can } = useAdminPermissions()
  const { spaceId } = useParams()
  const navigate = useNavigate()
  const { status, space, data } = useWorkspaceSource().useHome(spaceId)
  const sidebarSpaces = useSidebarSpaces()
  const createProject = useCreateProject()
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const eligibleSpaces = useMemo(() => {
    const active = (sidebarSpaces.spaces ?? []).filter(
      (s) => s.status !== 'archived',
    )
    return spaceId ? active.filter((s) => s.id === spaceId) : active
  }, [sidebarSpaces.spaces, spaceId])

  if (!me) return null

  const canCreate =
    eligibleSpaces.length > 0 &&
    (isAdmin(me) || can(ADMIN_PERMISSIONS.SPACE_PROJECTS_CREATE))
  const organisation = me.organisation?.name ?? ''

  async function handleCreate(project) {
    setCreateError('')
    try {
      await createProject.mutateAsync(project)
      setCreating(false)
    } catch (err) {
      const normalized = normalizeApiError(err)
      if (normalized.status === 403) {
        setCreateError(
          'You do not have permission to create a project in this space.',
        )
      } else if (normalized.status === 409) {
        setCreateError('A project with this name already exists in this space.')
      } else {
        setCreateError('Could not create the project. Please try again.')
      }
    }
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-full w-full items-center justify-center p-6">
          <BrandLoader size="lg" label="Loading dashboard" />
        </div>
      }
    >
      <WorkspaceHome
        space={space ?? { code: organisation, name: organisation }}
        user={{ firstName: firstNameOf(me.user) }}
        data={data}
        status={status}
        onOpenProject={(project) => navigate(`/projects/${project.id}`)}
        onCreateProject={
          canCreate
            ? () => {
                setCreateError('')
                setCreating(true)
              }
            : undefined
        }
      />
      <CreateProjectDialog
        open={creating}
        onClose={() => {
          setCreating(false)
          setCreateError('')
        }}
        spaces={eligibleSpaces.map((s) => ({ id: s.id, name: s.name }))}
        defaultSpaceId={spaceId ?? eligibleSpaces[0]?.id}
        isSaving={createProject.isPending}
        error={createError}
        onCreate={handleCreate}
      />
    </Suspense>
  )
}

export default HomePage
