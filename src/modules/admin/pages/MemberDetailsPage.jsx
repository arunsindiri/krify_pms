import { Link, useParams, useSearchParams } from 'react-router'
import { Activity, Briefcase, Home, Layers, ShieldCheck } from 'lucide-react'
import BackendPendingPanel from '@/modules/admin/components/BackendPendingPanel'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import MemberActions from '@/modules/admin/components/MemberActions'
import MemberOverviewTab from '@/modules/admin/components/MemberOverviewTab'
import MemberPermissionsTab from '@/modules/admin/components/MemberPermissionsTab'
import MemberSpacesTab from '@/modules/admin/components/MemberSpacesTab'
import MemberProfileCard from '@/modules/admin/components/MemberProfileCard'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { useMemberDetails } from '@/modules/admin/lib/useMemberDetails'
import ErrorState from '@/shared/ui/ErrorState'
import BrandLoader from '@/shared/ui/BrandLoader'
import Tabs from '@/shared/ui/Tabs'

const TABS = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'spaces', label: 'Spaces', icon: Layers },
  { id: 'projects', label: 'Projects', icon: Briefcase },
  { id: 'permissions', label: 'Permissions', icon: ShieldCheck },
  { id: 'activity', label: 'Activity', icon: Activity },
]
const TAB_IDS = new Set(TABS.map((t) => t.id))

// What the three tabs without a backend API say in production.
const PENDING = {
  projects: {
    title: 'Assigned projects are not available yet',
    summary:
      'Project memberships (GET /project-members) can only be listed for one known project, and the backend has no project resource to list projects from.',
    needs: [
      'A project resource (GET /projects) for names, spaces and dates',
      'GET /project-members filtered by user without a project id, or GET /users/{id}/projects',
    ],
    available:
      'Project roles (GET /roles, project scope) and adding, changing and removing a project member once a project is known.',
  },
  activity: {
    title: 'Member activity is not available yet',
    summary: 'There is no activity or audit endpoint.',
    needs: ['GET /audit-log (org.audit.read exists) filterable by user'],
  },
}

function Breadcrumb() {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
      <Link
        to=".."
        relative="path"
        className="hover:text-brand hover:underline"
      >
        Members
      </Link>
      <span aria-hidden="true"> › </span>
      <span className="text-fg-secondary" aria-current="page">
        Member details
      </span>
    </nav>
  )
}

function Frame({ children }) {
  return (
    <div className="space-y-4 p-6 font-ui">
      <Breadcrumb />
      {children}
    </div>
  )
}

/**
 * Admin > Members > Member details (route members/:userId). Real data: the
 * user, their organisation role and the permission catalogue (see
 * useMemberDetails). The Spaces tab lists the user's spaces and roles (one
 * membership lookup per space: the backend cannot list by user). The Projects and Activity tabs need APIs that do
 * not exist; production shows the "backend API needed" state there, and the
 * development preview passes `samples` ({ spaces, projects, activity } nodes).
 */
function MemberDetailsPage({ samples }) {
  const { userId } = useParams()
  const [params, setParams] = useSearchParams()
  const tab = TAB_IDS.has(params.get('tab')) ? params.get('tab') : 'overview'
  const details = useMemberDetails(userId)
  const { userQuery, user } = details

  if (!details.canRead) {
    return (
      <Frame>
        <ForbiddenPanel what="see member details" />
      </Frame>
    )
  }
  if (userQuery.isPending) {
    return (
      <div className="flex min-h-48 items-center justify-center p-6">
        <BrandLoader size="md" label="Loading member" />
      </div>
    )
  }
  if (userQuery.isError) {
    const failure = describeAdminError(userQuery.error)
    const notFound = userQuery.error?.response?.status === 404
    return (
      <Frame>
        {failure.kind === 'forbidden' ? (
          <ForbiddenPanel what="see member details" />
        ) : (
          <ErrorState
            title={notFound ? 'Member not found' : 'Could not load this member'}
            message={
              notFound
                ? 'This member does not exist or is not visible to you.'
                : failure.message
            }
            onRetry={notFound ? undefined : () => userQuery.refetch()}
            headingLevel={1}
          />
        )}
      </Frame>
    )
  }

  const setTab = (id) =>
    setParams(id === 'overview' ? {} : { tab: id }, { replace: true })
  const pending = (id) =>
    samples?.[id] ?? <BackendPendingPanel {...PENDING[id]} />

  return (
    <Frame>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-fg">Member details</h1>
        <MemberActions
          user={user}
          membership={details.membership}
          roleName={details.role?.name}
          roles={details.roles}
          can={details.can}
        />
      </div>

      <MemberProfileCard user={user} roleName={details.role?.name} />

      <Tabs
        label="Member sections"
        tabs={TABS}
        value={tab}
        onChange={setTab}
        idPrefix="member"
      />
      <div
        role="tabpanel"
        id="member-panel"
        aria-labelledby={`member-tab-${tab}`}
        className="space-y-4"
      >
        {tab === 'overview' && (
          <MemberOverviewTab
            user={user}
            manager={details.manager}
            role={details.role}
          />
        )}
        {tab === 'permissions' && <MemberPermissionsTab role={details.role} />}
        {tab === 'spaces' &&
          (samples?.spaces ?? (
            <MemberSpacesTab user={user} canManage={details.can.manageSpaces} />
          ))}
        {(tab === 'projects' || tab === 'activity') && pending(tab)}
      </div>
    </Frame>
  )
}

export default MemberDetailsPage
