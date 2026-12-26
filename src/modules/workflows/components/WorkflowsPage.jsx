import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Database,
  Ellipsis,
  Filter,
  FolderKanban,
  Link,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Waypoints,
  X,
} from 'lucide-react'
import { useCurrentUser } from '@/modules/auth'
import NodeIcon from '@/modules/workflows/components/NodeIcon'
import WorkflowBuilder from '@/modules/workflows/components/WorkflowBuilder'
import { toneOf } from '@/modules/workflows/components/nodeIcons'
import {
  describeWorkflowError,
  useDeleteWorkflow,
  useResetWorkflows,
  useSaveWorkflow,
  useToggleWorkflow,
  useWorkflowProjects,
  useWorkflows,
  usesAutomationBackend,
} from '@/modules/workflows/data/workflowQueries'
import { hasWorkflowSampleData } from '@/modules/workflows/data/workflowDb'
import { describeNode, nodeType } from '@/modules/workflows/model/nodeCatalog'
import {
  filterWorkflows,
  newId,
  projectsOfWorkflow,
  triggersOf,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'
import { formatRelative, formatShortDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import Menu from '@/shared/ui/Menu'
import Spinner from '@/shared/ui/Spinner'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const TOOLBAR_BUTTON = `inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm text-fg-secondary hover:bg-surface hover:text-fg ${FOCUS}`
const ICON_BUTTON = `inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg ${FOCUS}`

// Sorts, their natural order (first click) and the words for each direction;
// clicking the same column header again reverses it, as in Asana.
const SORTS = [
  {
    id: 'modified',
    name: 'Last modified',
    natural: 'descending',
    labels: ['Newest', 'Oldest'],
  },
  {
    id: 'newest',
    name: 'Creation time',
    natural: 'descending',
    labels: ['Newest', 'Oldest'],
  },
  {
    id: 'activity',
    name: 'Last activity',
    natural: 'descending',
    labels: ['Newest', 'Oldest'],
  },
  { id: 'name', name: 'Name', natural: 'ascending', labels: ['A–Z', 'Z–A'] },
]
const sortDef = (id) => SORTS.find((s) => s.id === id) ?? SORTS[0]
const sortLabel = (id, reverse) => {
  const def = sortDef(id)
  return `${def.name} (${def.labels[reverse ? 1 : 0]})`
}
const sortDirection = (id, reverse) => {
  const natural = sortDef(id).natural
  if (!reverse) return natural
  return natural === 'ascending' ? 'descending' : 'ascending'
}
const STATUSES = [
  { id: 'all', label: 'Any status' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Inactive' },
]

// A column header that sorts the table; a second click reverses it.
function SortHeader({ label, by, sort, reverse, onSort, className = '' }) {
  const active = sort === by
  const direction = active ? sortDirection(by, reverse) : null
  const Arrow = direction === 'ascending' ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={direction ?? 'none'} className={className}>
      <button
        type="button"
        onClick={() => onSort(by)}
        title={`Sort by ${label.toLowerCase()}`}
        className={`group/sort inline-flex items-center gap-1 rounded font-medium hover:text-fg ${active ? 'text-fg' : ''} ${FOCUS}`}
      >
        {label}
        <Arrow
          aria-hidden="true"
          className={`size-3.5 ${active ? '' : 'opacity-0 group-hover/sort:opacity-60'}`}
        />
      </button>
    </th>
  )
}

// Summary card, like the run cards on Asana's automations page.
function Metric({ label, value, detail }) {
  return (
    <div className="flex min-h-32 flex-col rounded-xl border border-border bg-surface p-4">
      <p className="text-sm text-fg-secondary">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-auto pt-3 text-xs text-fg-muted">{detail}</p>
    </div>
  )
}

// An active filter as a chip that clears it ("Status: Active ×").
function FilterChip({ label, onClear }) {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-md bg-brand-subtle pr-1 pl-2.5 text-sm font-medium text-brand">
      <Filter aria-hidden="true" className="size-3.5" />
      {label}
      <button
        type="button"
        aria-label={`Clear ${label}`}
        onClick={onClear}
        className={`inline-flex size-6 items-center justify-center rounded hover:bg-brand/10 ${FOCUS}`}
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </span>
  )
}

// The node icons of a workflow in a row, like n8n's list.
function NodeIcons({ workflow }) {
  const types = [...new Set(workflow.nodes.map((n) => n.type))]
  const shown = types.slice(0, 4)
  return (
    <span className="flex items-center gap-1" aria-hidden="true">
      {shown.map((type) => (
        <span
          key={type}
          title={nodeType(type)?.label}
          className={`inline-flex size-6 items-center justify-center rounded-md ${toneOf(nodeType(type)?.group)}`}
        >
          <NodeIcon type={type} className="size-3.5" />
        </span>
      ))}
      {types.length > shown.length && (
        <span className="text-xs text-fg-muted">
          +{types.length - shown.length}
        </span>
      )}
    </span>
  )
}

const workflowLink = (id) => {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('workflow', id)
  return url.toString()
}

const relative = (value) => (value ? formatRelative(value) : '—')

function WorkflowRow({
  workflow: w,
  ctx,
  projectName,
  onOpen,
  onActive,
  onDuplicate,
  onCopyLink,
  onDelete,
}) {
  const trigger = triggersOf(w)[0]
  const projectIds = projectsOfWorkflow(w)
  return (
    <tr className="border-b border-border last:border-b-0 hover:bg-page/60">
      <td className="py-3 pr-4 pl-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-fg-muted">
            <Waypoints aria-hidden="true" className="size-3.5" />
          </span>
          <div className="min-w-0">
            <button
              type="button"
              onClick={onOpen}
              className={`block max-w-full truncate text-left font-medium text-fg hover:underline ${FOCUS}`}
            >
              {w.name}
            </button>
            <p className="truncate text-xs text-fg-muted">
              {trigger ? describeNode(trigger, ctx) : 'No trigger yet'}
            </p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-4">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-page py-0.5 pr-2 pl-0.5 text-sm">
          <Avatar name={w.createdBy} size="sm" decorative />
          <span className="truncate">{w.createdBy}</span>
        </span>
      </td>
      <td className="py-3 pr-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm ${w.active ? 'bg-success-subtle text-success' : 'bg-page text-fg-muted'}`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${w.active ? 'bg-success' : 'bg-fg-muted'}`}
          />
          {w.active ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td className="hidden py-3 pr-4 min-[1800px]:table-cell">
        <div className="flex items-center gap-2">
          <NodeIcons workflow={w} />
          <span className="text-xs text-fg-muted">{w.nodes.length}</span>
        </div>
      </td>
      <td className="py-3 pr-4">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-page px-2 py-0.5 text-sm">
          <FolderKanban
            aria-hidden="true"
            className="size-3.5 shrink-0 text-fg-muted"
          />
          <span className="truncate">
            {projectIds.length ? projectName(projectIds[0]) : 'Whole workspace'}
          </span>
          {projectIds.length > 1 && (
            <span className="shrink-0 text-xs text-fg-muted">
              +{projectIds.length - 1}
            </span>
          )}
        </span>
      </td>
      <td className="py-3 pr-4 text-sm text-fg-secondary">
        <span className="block truncate">
          {w.lastRunAt
            ? `Ran ${formatRelative(w.lastRunAt)}`
            : 'Hasn’t run yet'}
        </span>
      </td>
      <td className="hidden py-3 pr-4 text-sm whitespace-nowrap text-fg-secondary 2xl:table-cell">
        {relative(w.updatedAt ?? w.createdAt)}
      </td>
      <td className="hidden py-3 pr-4 text-sm whitespace-nowrap text-fg-secondary 2xl:table-cell">
        {relative(w.createdAt)}
      </td>
      <td className="py-3 pr-2 text-right">
        <Menu
          label={`${w.name} actions`}
          items={[
            { id: 'open', label: 'Open', icon: Pencil, onSelect: onOpen },
            {
              id: 'link',
              label: 'Copy workflow link',
              icon: Link,
              onSelect: onCopyLink,
            },
            {
              id: 'duplicate',
              label: 'Duplicate',
              icon: Copy,
              onSelect: onDuplicate,
            },
            {
              id: 'toggle',
              label: w.active ? 'Deactivate' : 'Activate',
              icon: w.active ? Pause : Play,
              separatorBefore: true,
              onSelect: () => onActive(!w.active),
            },
            {
              id: 'delete',
              label: 'Delete',
              icon: Trash2,
              danger: true,
              separatorBefore: true,
              onSelect: onDelete,
            },
          ]}
          renderTrigger={(props) => (
            <button
              type="button"
              aria-label={`${w.name} actions`}
              className={ICON_BUTTON}
              {...props}
            >
              <Ellipsis aria-hidden="true" className="size-4" />
            </button>
          )}
        />
      </td>
    </tr>
  )
}

/**
 * The workflows of the workspace, laid out like Asana's Automations page:
 * filter, sort and search beside the title, summary cards, then a table with
 * sortable columns. Opening a workflow shows the n8n-style canvas editor.
 * With the automation backend (VITE_AUTOMATION_API_URL) workflows are saved
 * and run there; otherwise this is a preview on sample data where nothing
 * runs (see workflowQueries.js).
 */
function WorkflowsPage() {
  const { me } = useCurrentUser()
  const author = me?.user?.displayName || me?.user?.email || 'You'
  const projectsQuery = useWorkflowProjects()
  const listQuery = useWorkflows()
  const save = useSaveWorkflow(author)
  const toggle = useToggleWorkflow()
  const remove = useDeleteWorkflow()
  const reset = useResetWorkflows()

  const [owner, setOwner] = useState('anyone')
  const [projectId, setProjectId] = useState('')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [sort, setSort] = useState('modified')
  const [reverse, setReverse] = useState(false)
  const sortBy = (id) => {
    setReverse(id === sort ? !reverse : false)
    setSort(id)
  }
  const [notice, setNotice] = useState('')
  // { workflow } while the editor is open (workflow is null for a new one)
  const [builder, setBuilder] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data])
  const workflows = useMemo(() => listQuery.data ?? [], [listQuery.data])
  const visible = useMemo(
    () =>
      filterWorkflows(workflows, {
        search,
        status,
        projectId,
        owner: owner === 'me' ? author : '',
        sort,
        reverse,
      }),
    [workflows, search, status, projectId, owner, author, sort, reverse],
  )
  const ctx = useMemo(() => ({ projects }), [projects])
  const projectName = (id) =>
    projects.find((p) => p.id === id)?.name ?? 'Unknown project'

  const activeCount = workflows.filter((w) => w.active).length
  // the automation backend counts runs; in the sample store nothing runs
  const runCount = workflows.reduce((sum, w) => sum + (w.runCount ?? 0), 0)
  const nodeCount = workflows.reduce((sum, w) => sum + w.nodes.length, 0)
  const firstCreated = workflows
    .map((w) => String(w.createdAt ?? ''))
    .filter(Boolean)
    .sort()[0]
  const lastRun = workflows
    .map((w) => String(w.lastRunAt ?? ''))
    .filter(Boolean)
    .sort()
    .at(-1)

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  // A copied link (?workflow=<id>) opens that workflow once the list loads.
  const linkedId = useRef(
    new URLSearchParams(window.location.search).get('workflow'),
  )
  useEffect(() => {
    if (!linkedId.current || !workflows.length) return
    const found = workflows.find((w) => w.id === linkedId.current)
    linkedId.current = null
    const url = new URL(window.location.href)
    url.searchParams.delete('workflow')
    window.history.replaceState(window.history.state, '', url)
    if (found) setBuilder({ workflow: found })
  }, [workflows])

  const setActive = (workflow, active) => {
    if (active) {
      const { count } = validateWorkflow(workflow, projects)
      if (count) {
        setNotice(
          `“${workflow.name}” has ${count} issue${count === 1 ? '' : 's'}. Open it and fix them before activating.`,
        )
        return
      }
    }
    toggle.mutate({ id: workflow.id, active, version: workflow.version })
  }
  const duplicate = async (workflow) => {
    // fresh ids, the same structure
    const ids = new Map(workflow.nodes.map((n) => [n.id, newId('node')]))
    try {
      await save.mutateAsync({
        name: `${workflow.name} (copy)`.slice(0, 80),
        active: false,
        nodes: workflow.nodes.map((n) => ({ ...n, id: ids.get(n.id) })),
        connections: workflow.connections.map((c) => ({
          ...c,
          id: newId('conn'),
          from: ids.get(c.from),
          to: ids.get(c.to),
        })),
      })
      setNotice(`“${workflow.name}” duplicated`)
    } catch (err) {
      setNotice(describeWorkflowError(err))
    }
  }
  const copyLink = async (workflow) => {
    try {
      await navigator.clipboard.writeText(workflowLink(workflow.id))
      setNotice(`Link to “${workflow.name}” copied`)
    } catch {
      setNotice('The link could not be copied')
    }
  }
  const askDelete = (workflow) =>
    setConfirm({
      title: 'Delete workflow?',
      description: `“${workflow.name}” will be removed. This can’t be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => remove.mutateAsync(workflow.id),
    })
  const askReset = () =>
    setConfirm({
      title: 'Reset sample data?',
      description:
        'Every workflow you created, edited or deleted in this browser is replaced with the original samples.',
      confirmLabel: 'Reset',
      danger: true,
      onConfirm: () => reset.mutateAsync(),
    })

  // the browser's sample store (no backend): "Reset sample data" is offered
  const sampleData = !usesAutomationBackend && hasWorkflowSampleData()
  const loading = projectsQuery.isPending || listQuery.isPending
  const failed = projectsQuery.isError || listQuery.isError
  const filtered = Boolean(
    owner !== 'anyone' || projectId || status !== 'all' || search.trim(),
  )
  const clearFilters = () => {
    setOwner('anyone')
    setProjectId('')
    setStatus('all')
    setSearch('')
  }

  const filterItems = [
    {
      id: 'owner',
      label: 'Owner',
      children: [
        { id: 'anyone', label: 'Anyone' },
        { id: 'me', label: 'Me' },
      ].map((o) => ({
        id: `owner-${o.id}`,
        label: o.label,
        checked: owner === o.id,
        onSelect: () => setOwner(o.id),
      })),
    },
    {
      id: 'project',
      label: 'Used by',
      children: [{ id: '', name: 'All projects' }, ...projects].map((p) => ({
        id: `project-${p.id || 'all'}`,
        label: p.name,
        checked: projectId === p.id,
        onSelect: () => setProjectId(p.id),
      })),
    },
    {
      id: 'status',
      label: 'Status',
      children: STATUSES.map((s) => ({
        id: `status-${s.id}`,
        label: s.label,
        checked: status === s.id,
        onSelect: () => setStatus(s.id),
      })),
    },
  ]
  const sortProps = { sort, reverse, onSort: sortBy }

  let body
  if (loading) {
    body = (
      <div className="flex justify-center py-16">
        <Spinner label="Loading workflows" />
      </div>
    )
  } else if (failed) {
    body = (
      <ErrorState
        title="Workflows could not be loaded"
        onRetry={() => {
          projectsQuery.refetch()
          listQuery.refetch()
        }}
      />
    )
  } else if (!visible.length) {
    body = (
      <EmptyState
        icon={Waypoints}
        title={filtered ? 'No workflows match' : 'No workflows yet'}
        description={
          filtered
            ? 'Try another owner, project, status or search.'
            : 'Create a workflow: start with a trigger, then connect the steps that follow.'
        }
        className="border-0"
        actions={
          filtered ? (
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button onClick={() => setBuilder({ workflow: null })}>
              Create workflow
            </Button>
          )
        }
      />
    )
  } else {
    body = (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[52rem] table-fixed text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-fg-muted">
              <SortHeader
                label="Name"
                by="name"
                {...sortProps}
                className="py-2.5 pr-4 pl-4"
              />
              <th scope="col" className="w-36 py-2.5 pr-4 font-medium">
                Owner
              </th>
              <th scope="col" className="w-28 py-2.5 pr-4 font-medium">
                Status
              </th>
              <th
                scope="col"
                className="hidden w-36 py-2.5 pr-4 font-medium min-[1800px]:table-cell"
              >
                Nodes
              </th>
              <th scope="col" className="w-40 py-2.5 pr-4 font-medium">
                Used by
              </th>
              <SortHeader
                label="Last activity"
                by="activity"
                {...sortProps}
                className="w-40 py-2.5 pr-4"
              />
              <SortHeader
                label="Last modified"
                by="modified"
                {...sortProps}
                className="hidden w-28 py-2.5 pr-4 2xl:table-cell"
              />
              <SortHeader
                label="Created"
                by="newest"
                {...sortProps}
                className="hidden w-28 py-2.5 pr-4 2xl:table-cell"
              />
              <th scope="col" className="w-12 py-2.5 pr-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((w) => (
              <WorkflowRow
                key={w.id}
                workflow={w}
                ctx={ctx}
                projectName={projectName}
                onOpen={() => setBuilder({ workflow: w })}
                onActive={(active) => setActive(w, active)}
                onDuplicate={() => duplicate(w)}
                onCopyLink={() => copyLink(w)}
                onDelete={() => askDelete(w)}
              />
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const projectFilterName = projects.find((p) => p.id === projectId)?.name
  const statusName = STATUSES.find((s) => s.id === status)?.label

  return (
    <div className="min-h-full bg-page px-5 py-6 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-[96rem]">
        {/* Title row with filter, sort, search and create, like Asana. */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
          <h1 className="mr-auto text-2xl font-semibold tracking-tight">
            Workflows
          </h1>
          {owner === 'me' && (
            <FilterChip label="Owner: Me" onClear={() => setOwner('anyone')} />
          )}
          {projectId && (
            <FilterChip
              label={`Used by: ${projectFilterName ?? 'project'}`}
              onClear={() => setProjectId('')}
            />
          )}
          {status !== 'all' && (
            <FilterChip
              label={`Status: ${statusName}`}
              onClear={() => setStatus('all')}
            />
          )}
          <Menu
            label="Filter workflows"
            items={filterItems}
            renderTrigger={(props) => (
              <button type="button" className={TOOLBAR_BUTTON} {...props}>
                <Filter aria-hidden="true" className="size-4" />
                Filter
              </button>
            )}
          />
          <Menu
            label="Sort workflows"
            items={SORTS.map((s) => ({
              id: s.id,
              label: sortLabel(s.id, false),
              checked: sort === s.id && !reverse,
              onSelect: () => {
                setSort(s.id)
                setReverse(false)
              },
            }))}
            renderTrigger={(props) => (
              <button type="button" className={TOOLBAR_BUTTON} {...props}>
                <ArrowUpDown aria-hidden="true" className="size-4" />
                Sort: {sortLabel(sort, reverse)}
              </button>
            )}
          />
          {searchOpen || search ? (
            <label className="relative">
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-muted"
              />
              <input
                type="search"
                autoFocus
                aria-label="Search workflows"
                placeholder="Search workflows or nodes"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onBlur={() => setSearchOpen(false)}
                className={`h-8 w-56 rounded-md border border-border-control bg-surface pr-2 pl-8 text-sm text-fg placeholder:text-fg-muted ${FOCUS}`}
              />
            </label>
          ) : (
            <button
              type="button"
              aria-label="Search workflows"
              className={ICON_BUTTON}
              onClick={() => setSearchOpen(true)}
            >
              <Search aria-hidden="true" className="size-4" />
            </button>
          )}
          <Button
            onClick={() => setBuilder({ workflow: null })}
            disabled={loading || failed}
          >
            <Plus aria-hidden="true" className="size-4" />
            Create workflow
          </Button>
        </div>

        <div
          className={`mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-sm text-fg-secondary ${usesAutomationBackend ? 'bg-info-subtle' : 'bg-warning-subtle'}`}
        >
          <Database
            aria-hidden="true"
            className={`size-4 shrink-0 ${usesAutomationBackend ? 'text-info' : 'text-warning'}`}
          />
          <span className="min-w-0 flex-1">
            {usesAutomationBackend
              ? 'Connected to the workflow server: workflows are saved there and run there. Test runs use sample tasks, and email, Slack and web requests are recorded, not really sent yet.'
              : sampleData
                ? 'Frontend preview with sample data. Changes are saved in this browser only, and workflows don’t run until the workflow server is connected.'
                : 'The workflow server isn’t connected yet, so workflows are saved in this browser only and don’t run.'}
          </span>
          {sampleData && (
            <button
              type="button"
              onClick={askReset}
              disabled={loading}
              className={`rounded font-semibold text-fg underline-offset-2 hover:underline ${FOCUS}`}
            >
              Reset sample data
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Workflow runs"
            value={runCount}
            detail={
              firstCreated
                ? `Since ${formatShortDate(firstCreated.slice(0, 10))}`
                : 'No workflows yet'
            }
          />
          <Metric
            label="Workflows"
            value={workflows.length}
            detail={`${activeCount} active · ${workflows.length - activeCount} inactive`}
          />
          <Metric
            label="Nodes"
            value={nodeCount}
            detail="Steps across all workflows"
          />
          <Metric
            label="Last run"
            value={lastRun ? formatRelative(lastRun) : '—'}
            detail="Most recent workflow run"
          />
        </div>

        <div className="mt-6 rounded-xl border border-border bg-surface">
          {body}
        </div>
        <p
          role="status"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-fg px-3 py-2 text-sm text-surface shadow-lg transition-opacity ${notice ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          {notice}
        </p>
      </div>

      {builder && (
        <WorkflowBuilder
          workflow={builder.workflow}
          projects={projects}
          onSave={(input) => save.mutateAsync(input)}
          onClose={() => setBuilder(null)}
          describeError={describeWorkflowError}
          canRun={usesAutomationBackend}
        />
      )}
      <ConfirmDialog
        confirm={confirm}
        onClose={() => setConfirm(null)}
        describeError={describeWorkflowError}
      />
    </div>
  )
}

export default WorkflowsPage
