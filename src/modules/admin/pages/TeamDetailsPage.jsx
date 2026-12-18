import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Home, Pencil, Trash2, Users } from 'lucide-react'
import { useTeam, useTeamMembers } from '@/modules/admin/api/teamQueries'
import { useUsersByIds } from '@/modules/admin/api/workspaceQueries'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import InfoList from '@/modules/admin/components/InfoList'
import TeamActionDialogs from '@/modules/admin/components/teams/TeamActionDialogs'
import TeamMembersSection from '@/modules/admin/components/teams/TeamMembersSection'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useCurrentUser } from '@/modules/auth'
import { formatDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'
import Badge from '@/shared/ui/Badge'
import Button from '@/shared/ui/Button'
import ErrorState from '@/shared/ui/ErrorState'
import SectionCard from '@/shared/ui/SectionCard'
import BrandLoader from '@/shared/ui/BrandLoader'
import Tabs from '@/shared/ui/Tabs'

const TABS = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'members', label: 'Members', icon: Users },
]
const TAB_IDS = new Set(TABS.map((t) => t.id))

function Frame({ current, children }) {
  return (
    <div className="space-y-4 p-6 font-ui">
      <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
        <Link
          to=".."
          relative="path"
          className="hover:text-brand hover:underline"
        >
          Teams
        </Link>
        <span aria-hidden="true"> › </span>
        <span className="text-fg-secondary" aria-current="page">
          {current}
        </span>
      </nav>
      {children}
    </div>
  )
}

/**
 * Team details screen (mounted at /admin/teams/:teamId and /teams/:teamId):
 * - Overview and Members tabs
 * - Edit and Delete team for org.teams.manage
 * - Add and Remove members for org.teams.manage or the team lead
 */
function TeamDetailsPage() {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { me } = useCurrentUser()
  const { can } = useAdminPermissions()

  const canRead = can(ADMIN_PERMISSIONS.TEAMS_READ)
  const canManage = can(ADMIN_PERMISSIONS.TEAMS_MANAGE)
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)

  const tab = TAB_IDS.has(params.get('tab')) ? params.get('tab') : 'overview'
  const setTab = (id) =>
    setParams(id === 'overview' ? {} : { tab: id }, { replace: true })

  const query = useTeam(teamId, { enabled: canRead })
  const team = query.data
  const membersCountQuery = useTeamMembers(
    teamId,
    { pageSize: 200 },
    { enabled: canRead && Boolean(team) },
  )
  const lead = useUsersByIds(team?.leadId ? [team.leadId] : [], {
    enabled: canReadUsers && Boolean(team?.leadId),
  })

  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')

  if (!canRead) {
    return (
      <Frame current="Team details">
        <ForbiddenPanel what="see team details" />
      </Frame>
    )
  }

  if (query.isPending) {
    return (
      <Frame current="Team details">
        <div className="flex min-h-48 items-center justify-center p-6">
          <BrandLoader size="md" label="Loading team" />
        </div>
      </Frame>
    )
  }

  if (query.isError) {
    const failure = describeAdminError(query.error)
    const notFound = query.error?.response?.status === 404
    return (
      <Frame current="Team details">
        {failure.kind === 'forbidden' ? (
          <ForbiddenPanel what="see this team" />
        ) : (
          <ErrorState
            title={notFound ? 'Team not found' : 'Could not load this team'}
            message={
              notFound
                ? 'This team does not exist or is no longer available.'
                : failure.message
            }
            onRetry={notFound ? undefined : () => query.refetch()}
            headingLevel={1}
          />
        )}
      </Frame>
    )
  }

  const isLead = Boolean(me?.user?.id && team.leadId === me.user.id)
  const canManageMembers = canManage || isLead
  const leadUser = team.leadId ? lead.byId.get(team.leadId) : null
  const memberCountLabel = membersCountQuery.isPending
    ? 'Loading…'
    : membersCountQuery.isError
      ? '—'
      : `${membersCountQuery.members.length}${membersCountQuery.hasMore ? '+' : ''}`

  return (
    <Frame current={team.name}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-fg">{team.name}</h1>
            {isLead && <Badge variant="brand">You lead this team</Badge>}
          </div>
          <p className="text-sm text-fg-secondary">
            Team membership is separate from space and project access roles.
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => setTarget({ kind: 'edit', team })}
            >
              <Pencil className="size-3.5" aria-hidden="true" /> Edit team
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5 text-danger hover:bg-danger/10"
              onClick={() => setTarget({ kind: 'delete', team })}
            >
              <Trash2 className="size-3.5" aria-hidden="true" /> Delete team
            </Button>
          </div>
        )}
      </div>

      {notice && (
        <p role="status" className="text-sm text-fg-secondary">
          {notice}
        </p>
      )}

      <Tabs
        label="Team sections"
        tabs={TABS}
        value={tab}
        onChange={setTab}
        idPrefix="team"
      />

      <div
        role="tabpanel"
        id="team-panel"
        aria-labelledby={`team-tab-${tab}`}
        className="space-y-4"
      >
        {tab === 'overview' && (
          <SectionCard title="Team details">
            <InfoList
              items={[
                { label: 'Team name', value: team.name },
                {
                  label: 'Team lead',
                  value: team.leadId ? (
                    leadUser ? (
                      <span className="inline-flex items-center gap-2">
                        <Avatar
                          name={displayName(leadUser)}
                          size="sm"
                          decorative
                        />
                        <span>{displayName(leadUser)}</span>
                      </span>
                    ) : (
                      team.leadId
                    )
                  ) : (
                    'Unassigned'
                  ),
                },
                { label: 'Members', value: memberCountLabel },
                { label: 'Created', value: formatDate(team.createdAt) || '—' },
                { label: 'Updated', value: formatDate(team.updatedAt) || '—' },
              ]}
            />
          </SectionCard>
        )}

        {tab === 'members' && (
          <TeamMembersSection
            team={team}
            canManageMembers={canManageMembers}
            canReadUsers={canReadUsers}
            onNotice={setNotice}
          />
        )}
      </div>

      <TeamActionDialogs
        target={target}
        onClose={() => setTarget(null)}
        onDone={(message, kind) => {
          if (kind === 'delete') {
            navigate('..', { relative: 'path', replace: true })
          } else {
            setNotice(message)
          }
        }}
      />
    </Frame>
  )
}

export default TeamDetailsPage
