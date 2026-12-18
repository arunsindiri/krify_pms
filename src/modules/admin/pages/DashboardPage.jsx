import { Link } from 'react-router'
import {
  Archive,
  Briefcase,
  Layers,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  UsersRound,
} from 'lucide-react'
import { useMemberCounts, useTeams } from '@/modules/admin/api/adminQueries'
import { useProjectSummary } from '@/modules/admin/api/projectQueries'
import BackendPendingPanel from '@/modules/admin/components/BackendPendingPanel'
import { useWorkspaceSummary } from '@/modules/admin/api/workspaceQueries'
import ProjectsTable from '@/modules/admin/components/projects/ProjectsTable'
import SpacesOverview from '@/modules/admin/components/spaces/SpacesOverview'
import { summaryStat } from '@/modules/admin/lib/summaryStat'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import PageHeader from '@/modules/admin/components/PageHeader'
import SectionCard from '@/shared/ui/SectionCard'
import StatCard from '@/shared/ui/StatCard'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useCurrentUser } from '@/modules/auth'
import Button from '@/shared/ui/Button'

const PREVIEW_TEAMS = 5

function CardSkeleton({ rows = 3, label = 'Loading' }) {
  return (
    <div role="status" aria-busy="true" className="space-y-2.5 py-1">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-4 animate-pulse rounded bg-page"
          style={{ width: `${88 - i * 12}%` }}
        />
      ))}
    </div>
  )
}

function MembersOverview({ counts }) {
  const rows = [
    {
      key: 'active',
      label: 'Active',
      bar: 'bg-success',
      icon: UserCheck,
      tone: 'bg-success-subtle text-success',
    },
    {
      key: 'invited',
      label: 'Invited',
      bar: 'bg-warning',
      icon: UserPlus,
      tone: 'bg-warning-subtle text-warning',
    },
    {
      key: 'deactivated',
      label: 'Deactivated',
      bar: 'bg-fg-muted',
      icon: UserX,
      tone: 'bg-page text-fg-secondary',
    },
  ]
  const ready = counts.total.data
  const total = ready?.count ?? 0
  if (counts.total.isError) {
    return (
      <p role="alert" className="text-sm text-danger">
        Member counts could not be loaded.
      </p>
    )
  }
  if (!ready) return <CardSkeleton rows={3} label="Loading member overview" />
  return (
    <div className="space-y-3">
      <div
        className="flex h-2.5 overflow-hidden rounded-full bg-border"
        aria-hidden="true"
      >
        {rows.map((r) => (
          <span
            key={r.key}
            className={r.bar}
            style={{
              width: total ? `${(counts[r.key].data.count / total) * 100}%` : 0,
            }}
          />
        ))}
      </div>
      <ul className="space-y-2">
        {rows.map((r) => {
          const n = counts[r.key].data.count
          return (
            <li
              key={r.key}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${r.tone}`}
            >
              <span className="flex items-center gap-2 font-medium">
                <r.icon className="size-4" aria-hidden="true" />
                {r.label}
              </span>
              <span className="font-semibold">
                {n}
                {total ? ` (${Math.round((n / total) * 100)}%)` : ''}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * Admin > Dashboard. Real data: member counts by status (GET /users), teams
 * (GET /teams), spaces with their member and project counts (GET /workspaces),
 * organisation from the session. Spaces, projects and activity
 * have no backend API yet: production shows the "backend API needed" state, and
 * the development preview passes its own `samples` node (labelled sample data).
 */
function DashboardPage({ samples }) {
  const { can } = useAdminPermissions()
  const { me } = useCurrentUser()
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)
  const canReadTeams = can(ADMIN_PERMISSIONS.TEAMS_READ)
  const counts = useMemberCounts({ enabled: canReadUsers })
  const teams = useTeams({ enabled: canReadTeams })
  const spaces = useWorkspaceSummary()
  const projectSummary = useProjectSummary()
  const canCreateSpace = can(ADMIN_PERMISSIONS.SPACES_CREATE)

  return (
    <div className="space-y-4 p-6 font-ui">
      <PageHeader
        title="Dashboard"
        description={
          me?.organisation
            ? `Overview of ${me.organisation.name}.`
            : 'Overview of members, spaces, projects and overall health.'
        }
      />

      {canReadUsers ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total members"
            icon={Users}
            tone="brand"
            query={counts.total}
          />
          <StatCard
            label="Active members"
            icon={UserCheck}
            tone="success"
            query={counts.active}
          />
          <StatCard
            label="Invited"
            icon={UserPlus}
            tone="warning"
            query={counts.invited}
            hint="Not signed in yet"
          />
          <StatCard
            label="Deactivated"
            icon={UserX}
            tone="danger"
            query={counts.deactivated}
          />
        </div>
      ) : (
        <ForbiddenPanel what="see member counts" />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Active spaces"
          icon={Layers}
          tone="brand"
          query={summaryStat(spaces, (s) => s.active)}
        />
        <StatCard
          label="Archived spaces"
          icon={Archive}
          tone="warning"
          query={summaryStat(spaces, (s) => s.archived)}
        />
        <StatCard
          label="Projects"
          icon={Briefcase}
          tone="success"
          query={summaryStat(spaces, (s) => s.projects)}
          hint="Across all spaces"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Members overview" className="lg:col-span-1">
          {canReadUsers ? (
            <MembersOverview counts={counts} />
          ) : (
            <ForbiddenPanel what="see member counts" />
          )}
        </SectionCard>
        <SectionCard
          title="Teams"
          className="lg:col-span-1"
          action={
            canReadTeams && (
              <span className="flex items-center gap-3 text-sm">
                {teams.teams.length > 0 && (
                  <span className="text-fg-muted">
                    {teams.teams.length}{' '}
                    {teams.teams.length === 1 ? 'team' : 'teams'}
                  </span>
                )}
                <Link
                  to="teams"
                  className="font-medium text-brand hover:underline"
                >
                  View all
                </Link>
              </span>
            )
          }
        >
          {!canReadTeams ? (
            <ForbiddenPanel what="see teams" />
          ) : teams.isPending ? (
            <CardSkeleton rows={3} label="Loading teams" />
          ) : teams.isError ? (
            <p role="alert" className="text-sm text-danger">
              Teams could not be loaded.{' '}
              <button
                type="button"
                className="font-medium underline"
                onClick={() => teams.refetch()}
              >
                Retry
              </button>
            </p>
          ) : teams.teams.length === 0 ? (
            <p className="text-sm text-fg-muted">No teams yet.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {teams.teams.slice(0, PREVIEW_TEAMS).map((team) => (
                <li key={team.id} className="py-2">
                  <Link
                    to={`teams/${encodeURIComponent(team.id)}`}
                    className="font-medium text-fg hover:text-brand hover:underline"
                  >
                    {team.name}
                  </Link>
                </li>
              ))}
              {teams.teams.length > PREVIEW_TEAMS && (
                <li className="py-2 text-xs text-fg-muted">
                  and {teams.teams.length - PREVIEW_TEAMS} more
                </li>
              )}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Quick actions" className="lg:col-span-1">
          <div className="grid gap-2">
            {can(ADMIN_PERMISSIONS.USERS_INVITE) ? (
              <Link to="members?invite=1" className="contents">
                <Button
                  variant="secondary"
                  className="w-full justify-start gap-2"
                  tabIndex={-1}
                >
                  <UserPlus className="size-4" aria-hidden="true" /> Invite
                  member
                </Button>
              </Link>
            ) : (
              <p className="text-sm text-fg-muted">
                You can browse members. Inviting needs an Org Admin.
              </p>
            )}
            {canCreateSpace ? (
              <Link to="spaces?create=1" className="contents">
                <Button
                  variant="secondary"
                  className="w-full justify-start gap-2"
                  tabIndex={-1}
                >
                  <Layers className="size-4" aria-hidden="true" /> Add space
                </Button>
              </Link>
            ) : (
              <p className="text-sm text-fg-muted">
                Adding a space needs an Org Admin.
              </p>
            )}
            {can(ADMIN_PERMISSIONS.TEAMS_MANAGE) && (
              <Link to="teams?create=1" className="contents">
                <Button
                  variant="secondary"
                  className="w-full justify-start gap-2"
                  tabIndex={-1}
                >
                  <UsersRound className="size-4" aria-hidden="true" /> Create
                  team
                </Button>
              </Link>
            )}
            <Link to="projects" className="contents">
              <Button
                variant="secondary"
                className="w-full justify-start gap-2"
                tabIndex={-1}
              >
                <Briefcase className="size-4" aria-hidden="true" /> Manage
                projects
              </Button>
            </Link>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Spaces overview"
        action={
          <Link
            to="spaces"
            className="text-sm font-medium text-brand hover:underline"
          >
            View all
          </Link>
        }
      >
        {spaces.isPending ? (
          <CardSkeleton rows={3} label="Loading spaces" />
        ) : spaces.isError ? (
          <p role="alert" className="text-sm text-danger">
            Spaces could not be loaded.{' '}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => spaces.refetch()}
            >
              Retry
            </button>
          </p>
        ) : (
          <SpacesOverview workspaces={spaces.summary.workspaces} />
        )}
      </SectionCard>

      <SectionCard
        title="Projects overview"
        action={
          <Link
            to="projects"
            className="text-sm font-medium text-brand hover:underline"
          >
            View all
          </Link>
        }
      >
        {projectSummary.isPending ? (
          <CardSkeleton rows={4} label="Loading projects" />
        ) : projectSummary.isError ? (
          <p role="alert" className="text-sm text-danger">
            Projects could not be loaded.{' '}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => projectSummary.refetch()}
            >
              Retry
            </button>
          </p>
        ) : (
          <ProjectsTable
            projects={projectSummary.summary.items.slice(0, 5)}
            spacesById={
              new Map(spaces.summary.workspaces.map((w) => [w.id, w]))
            }
            showSpace
            emptyTitle="No projects yet"
            emptyDescription="Create a project from Projects or a Space."
          />
        )}
      </SectionCard>

      {samples ?? (
        <BackendPendingPanel
          title="Recent activity is not available yet"
          summary="An audit-log endpoint does not exist yet, so nothing is shown here."
          needs={[
            'An activity feed (org.audit.read exists, but there is no audit endpoint)',
          ]}
        />
      )}
    </div>
  )
}

export default DashboardPage
