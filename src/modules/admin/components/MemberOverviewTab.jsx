import { Link } from 'react-router'
import { useTeams } from '@/modules/admin/api/teamQueries'
import InfoList from '@/modules/admin/components/InfoList'
import RoleBadge from '@/modules/admin/components/RoleBadge'
import StatusBadge from '@/modules/admin/components/StatusBadge'
import { displayName } from '@/modules/admin/lib/format'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import SectionCard from '@/shared/ui/SectionCard'
import Spinner from '@/shared/ui/Spinner'

/** Personal information, role and access, teams led, and skills, from the user record. */
function MemberOverviewTab({ user, manager, role }) {
  const { can } = useAdminPermissions()
  const canReadTeams = can(ADMIN_PERMISSIONS.TEAMS_READ)
  const teamsLed = useTeams(
    { leadId: user.id, pageSize: 50 },
    { enabled: canReadTeams && Boolean(user?.id) },
  )

  let reportsTo = ''
  if (manager) reportsTo = displayName(manager)
  else if (user.managerId) reportsTo = 'Loading…'
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SectionCard title="Personal information">
        <InfoList
          items={[
            { label: 'Full name', value: displayName(user) },
            { label: 'Email address', value: user.email },
            { label: 'Job title', value: user.jobTitle },
            { label: 'Time zone', value: user.timezone },
            { label: 'Reports to', value: reportsTo },
            { label: 'Status', value: <StatusBadge status={user.status} /> },
          ]}
        />
      </SectionCard>
      <SectionCard title="Role & access">
        <InfoList
          items={[
            {
              label: 'Organization role',
              value: <RoleBadge name={role?.name} />,
            },
            {
              label: 'Permissions',
              value: role
                ? `${role.permissions.length} organization permissions`
                : '',
            },
            { label: 'Login method', value: 'Google sign-in' },
          ]}
        />
      </SectionCard>
      {canReadTeams && (
        <SectionCard title="Teams led" className="lg:col-span-2">
          {teamsLed.isPending ? (
            <Spinner size="sm" label="Loading teams" />
          ) : teamsLed.isError ? (
            <p className="text-sm text-danger">
              Could not load teams led by this member.
            </p>
          ) : teamsLed.teams.length === 0 ? (
            <p className="text-sm text-fg-muted">
              Not assigned as lead of any team.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {teamsLed.teams.map((team) => (
                <li key={team.id}>
                  <Link
                    to={`/admin/teams/${encodeURIComponent(team.id)}`}
                    className="inline-flex items-center rounded-full border border-border bg-page px-3 py-1 text-sm font-medium text-fg hover:border-brand hover:text-brand"
                  >
                    {team.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}
      {user.skills?.length > 0 && (
        <SectionCard title="Skills" className="lg:col-span-2">
          <ul className="flex flex-wrap gap-2">
            {user.skills.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-border bg-page px-3 py-1 text-sm text-fg-secondary"
              >
                {skill}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  )
}

export default MemberOverviewTab
