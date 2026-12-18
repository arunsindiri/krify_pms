import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Archive, Briefcase, Layers, Users } from 'lucide-react'
import { WORKSPACE_STATUS } from '@/modules/admin/api/workspaceApi'
import {
  useUsersByIds,
  useWorkspaceSummary,
  useWorkspaces,
} from '@/modules/admin/api/workspaceQueries'
import ForbiddenPanel from '@/modules/admin/components/ForbiddenPanel'
import PageHeader from '@/modules/admin/components/PageHeader'
import SpaceActionDialogs from '@/modules/admin/components/spaces/SpaceActionDialogs'
import SpacesTable from '@/modules/admin/components/spaces/SpacesTable'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { summaryStat } from '@/modules/admin/lib/summaryStat'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import { useDebouncedValue } from '@/modules/admin/lib/useDebouncedValue'
import { paginationProps } from '@/shared/lib/pagination/paginationProps'
import { useCursorPagination } from '@/shared/lib/pagination/useCursorPagination'
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Pagination from '@/shared/ui/Pagination'
import Select from '@/shared/ui/Select'
import StatCard from '@/shared/ui/StatCard'

const STATUS_OPTIONS = [
  [WORKSPACE_STATUS.ACTIVE, 'Active'],
  [WORKSPACE_STATUS.ARCHIVED, 'Archived'],
  [WORKSPACE_STATUS.ALL, 'All'],
]

/**
 * Admin > Spaces, on the backend's workspaces API: list with search, status
 * filter and cursor paging; add, edit, archive, restore and delete according
 * to the signed-in user's permissions. Projects per space are counts only:
 * there is no project list API yet.
 */
function SpacesPage() {
  const { can } = useAdminPermissions()
  const [searchParams, setSearchParams] = useSearchParams()
  const canCreate = can(ADMIN_PERMISSIONS.SPACES_CREATE)
  const canUpdate = can(ADMIN_PERMISSIONS.SPACE_UPDATE)
  const canDelete = can(ADMIN_PERMISSIONS.SPACE_DELETE)
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(WORKSPACE_STATUS.ACTIVE)
  const debouncedSearch = useDebouncedValue(search.trim())
  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const wantsCreate = canCreate && searchParams.get('create') === '1'
  const activeTarget = target ?? (wantsCreate ? { kind: 'create' } : null)
  const closeDialog = () => {
    setTarget(null)
    if (searchParams.has('create')) {
      const next = new URLSearchParams(searchParams)
      next.delete('create')
      setSearchParams(next, { replace: true })
    }
  }

  const pager = useCursorPagination({
    resetKey: `${debouncedSearch}|${status}`,
  })
  const list = useWorkspaces({
    search: debouncedSearch,
    status,
    cursor: pager.cursor,
    pageSize: pager.pageSize,
  })
  const summary = useWorkspaceSummary()
  const ownerIds = useMemo(
    () => list.workspaces.map((w) => w.ownerId),
    [list.workspaces],
  )
  const owners = useUsersByIds(ownerIds, { enabled: canReadUsers })

  const gridStatus =
    list.isError && !list.data ? 'error' : list.isPending ? 'loading' : 'ready'
  const filtered =
    Boolean(debouncedSearch) || status !== WORKSPACE_STATUS.ACTIVE
  const failure = list.isError ? describeAdminError(list.error) : null

  return (
    <div className="space-y-4 p-6 font-ui">
      <PageHeader
        title="Spaces"
        description="Organize work into spaces and manage who can access them."
        actions={
          canCreate && (
            <Button onClick={() => setTarget({ kind: 'create' })}>
              Add space
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active spaces"
          icon={Layers}
          tone="brand"
          query={summaryStat(summary, (s) => s.active)}
        />
        <StatCard
          label="Archived spaces"
          icon={Archive}
          tone="warning"
          query={summaryStat(summary, (s) => s.archived)}
        />
        <StatCard
          label="Memberships"
          icon={Users}
          tone="success"
          query={summaryStat(summary, (s) => s.members)}
          hint="Across all spaces"
        />
        <StatCard
          label="Projects"
          icon={Briefcase}
          tone="brand"
          query={summaryStat(summary, (s) => s.projects)}
          hint="Across all spaces"
        />
      </div>

      {failure?.kind === 'forbidden' ? (
        <ForbiddenPanel what="see spaces" />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm">
            <div className="w-full max-w-xs">
              <Input
                label="Search spaces"
                type="search"
                placeholder="Name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {notice && (
            <p role="status" className="text-sm text-fg-secondary">
              {notice}
            </p>
          )}

          <SpacesTable
            spaces={list.workspaces}
            owners={owners.byId}
            status={gridStatus}
            onRetry={() => list.refetch()}
            onEdit={
              canUpdate
                ? (space) => setTarget({ kind: 'edit', space })
                : undefined
            }
            onArchive={
              canUpdate
                ? (space) => setTarget({ kind: 'archive', space })
                : undefined
            }
            onRestore={
              canUpdate
                ? (space) => setTarget({ kind: 'restore', space })
                : undefined
            }
            onDelete={
              canDelete
                ? (space) => setTarget({ kind: 'delete', space })
                : undefined
            }
          />
          {gridStatus === 'ready' &&
            list.workspaces.length === 0 &&
            !filtered && (
              <p className="text-sm text-fg-muted">
                There are no spaces yet.
                {canCreate ? ' Add the first one to get started.' : ''}
              </p>
            )}
          {gridStatus === 'ready' && (
            <Pagination
              {...paginationProps(pager, {
                count: list.workspaces.length,
                nextCursor: list.nextCursor,
                isLoading: list.isPlaceholderData,
                itemLabel: 'spaces',
              })}
            />
          )}
        </>
      )}

      <SpaceActionDialogs
        target={activeTarget}
        onClose={closeDialog}
        onDone={(message) => setNotice(message)}
      />
    </div>
  )
}

export default SpacesPage
