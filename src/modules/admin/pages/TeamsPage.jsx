import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { UserCheck, UserMinus, UsersRound } from 'lucide-react'
import { useTeams, useTeamSummary } from '@/modules/admin/api/teamQueries'
import { useUsersByIds } from '@/modules/admin/api/workspaceQueries'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import PageHeader from '@/modules/admin/components/PageHeader'
import TeamActionDialogs from '@/modules/admin/components/teams/TeamActionDialogs'
import TeamsTable from '@/modules/admin/components/teams/TeamsTable'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { summaryStat } from '@/modules/admin/lib/summaryStat'
import { useDebouncedValue } from '@/modules/admin/lib/useDebouncedValue'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Pagination from '@/shared/ui/Pagination'
import StatCard from '@/shared/ui/StatCard'

/**
 * Teams list screen (mounted at /admin/teams and /teams):
 * - Search by name (filter[name][contains])
 * - Cursor pagination
 * - Summary StatCards from GET /v1/teams
 * - Create, Edit, and Delete for org.teams.manage
 */
function TeamsPage() {
  const { can } = useAdminPermissions()
  const [searchParams, setSearchParams] = useSearchParams()
  const canRead = can(ADMIN_PERMISSIONS.TEAMS_READ)
  const canManage = can(ADMIN_PERMISSIONS.TEAMS_MANAGE)
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim())
  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const wantsCreate = canManage && searchParams.get('create') === '1'
  const activeTarget = target ?? (wantsCreate ? { kind: 'create' } : null)
  const closeDialog = () => {
    setTarget(null)
    if (searchParams.has('create')) {
      const next = new URLSearchParams(searchParams)
      next.delete('create')
      setSearchParams(next, { replace: true })
    }
  }

  const pager = useCursorPagination({ resetKey: debouncedSearch })
  const list = useTeams(
    {
      search: debouncedSearch,
      cursor: pager.cursor,
      pageSize: pager.pageSize,
    },
    { enabled: canRead },
  )
  const summary = useTeamSummary({ enabled: canRead })
  const leadIds = useMemo(
    () => list.teams.map((t) => t.leadId).filter(Boolean),
    [list.teams],
  )
  const leads = useUsersByIds(leadIds, { enabled: canRead && canReadUsers })

  const gridStatus =
    list.isError && !list.data ? 'error' : list.isPending ? 'loading' : 'ready'
  const failure = list.isError ? describeAdminError(list.error) : null

  return (
    <div className="space-y-4 p-6 font-ui">
      <PageHeader
        title="Teams"
        description="Organize members into teams across your organisation."
        actions={
          canManage && (
            <Button onClick={() => setTarget({ kind: 'create' })}>
              Add team
            </Button>
          )
        }
      />

      {!canRead || failure?.kind === 'forbidden' ? (
        <ForbiddenPanel what="see teams" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Total teams"
              icon={UsersRound}
              tone="brand"
              query={summaryStat(summary, (s) => s.total)}
            />
            <StatCard
              label="With team lead"
              icon={UserCheck}
              tone="success"
              query={summaryStat(summary, (s) => s.withLead)}
            />
            <StatCard
              label="Unassigned lead"
              icon={UserMinus}
              tone="warning"
              query={summaryStat(summary, (s) => s.withoutLead)}
            />
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm">
            <div className="w-full max-w-xs">
              <Input
                label="Search teams"
                type="search"
                placeholder="Team name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {search && (
              <Button variant="ghost" size="sm" onClick={() => setSearch('')}>
                Clear
              </Button>
            )}
          </div>

          {notice && (
            <p role="status" className="text-sm text-fg-secondary">
              {notice}
            </p>
          )}

          <TeamsTable
            teams={list.teams}
            leads={leads.byId}
            status={gridStatus}
            onRetry={() => list.refetch()}
            onEdit={
              canManage
                ? (team) => setTarget({ kind: 'edit', team })
                : undefined
            }
            onDelete={
              canManage
                ? (team) => setTarget({ kind: 'delete', team })
                : undefined
            }
            emptyMessage={
              debouncedSearch ? 'No teams match your search.' : 'No teams yet.'
            }
          />

          {list.data && (pager.canPrevious || list.hasMore) && (
            <Pagination
              {...paginationProps(pager, list.data, list.isFetching)}
              itemLabel="teams"
            />
          )}

          <TeamActionDialogs
            target={activeTarget}
            onClose={closeDialog}
            onDone={(message) => setNotice(message)}
          />
        </>
      )}
    </div>
  )
}

export default TeamsPage
