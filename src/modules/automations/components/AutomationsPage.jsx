import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Database,
  Ellipsis,
  FolderInput,
  Link,
  Filter,
  FolderKanban,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Workflow,
  X,
  Zap,
} from 'lucide-react'
import { useCurrentUser } from '@/modules/auth'
import ProjectPickerPopover from '@/modules/automations/components/ProjectPickerPopover'
import WorkflowEditor from '@/modules/automations/components/WorkflowEditor'
import {
  describeAutomationError,
  useAutomationProjects,
  useAutomations,
  useDeleteAutomation,
  useResetAutomations,
  useSaveAutomation,
  useToggleAutomation,
} from '@/modules/automations/data/automationQueries'
import { hasAutomationSampleData } from '@/modules/automations/data/automationDb'
import {
  describeAction,
  describeTrigger,
  filterRules,
  moveDraftToProject,
  newId,
  summarize,
} from '@/modules/automations/model/automationCatalog'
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

// Sorts with their natural order (first click) and the label for each
// direction; clicking the same column header again reverses it, as in Asana.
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
  {
    id: 'runs',
    name: 'Runs',
    natural: 'descending',
    labels: ['Most', 'Fewest'],
  },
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

// A column header that sorts the table: first click sorts it, the next one
// reverses it.
function SortHeader({ label, by, sort, reverse, onSort, className = '' }) {
  const active = sort === by
  const direction = active ? sortDirection(by, reverse) : null
  const Icon = direction === 'ascending' ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={direction ?? 'none'} className={className}>
      <button
        type="button"
        onClick={() => onSort(by)}
        title={`Sort by ${label.toLowerCase()}`}
        className={`group/sort inline-flex items-center gap-1 rounded font-medium hover:text-fg ${active ? 'text-fg' : ''} ${FOCUS}`}
      >
        {label}
        <Icon
          aria-hidden="true"
          className={`size-3.5 ${active ? '' : 'opacity-0 group-hover/sort:opacity-60'}`}
        />
      </button>
    </th>
  )
}
const STATUSES = [
  { id: 'all', label: 'Any status' },
  { id: 'enabled', label: 'Active' },
  { id: 'paused', label: 'Paused' },
]

// Summary card, like Asana's "Automation runs" cards.
function Metric({ label, value, detail }) {
  return (
    <div className="flex min-h-32 flex-col rounded-xl border border-border bg-surface p-4">
      <p className="text-sm text-fg-secondary">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-auto pt-3 text-xs text-fg-muted">{detail}</p>
    </div>
  )
}

// An active filter, shown as a chip that clears it ("Filter: Owner ×").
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

// One line naming what the rule does: "Task is moved to QA → Assign to Meera Nair +1".
function stepsSummary(rule, project, projects) {
  const steps = rule.actions.map((a) => describeAction(a, project, projects))
  const first = steps[0] ?? ''
  const more = steps.length > 1 ? ` +${steps.length - 1} more` : ''
  return {
    short: `${describeTrigger(rule.trigger, project)} → ${first}${more}`,
    full: [
      `When: ${describeTrigger(rule.trigger, project)}`,
      ...steps.map((s, i) => `${i + 1}. ${s}`),
    ].join('\n'),
  }
}

// The address that opens this automation's editor (see AutomationsPage).
const automationLink = (id) => {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('automation', id)
  return url.toString()
}

const relative = (value) => (value ? formatRelative(value) : '—')

function RuleRow({
  rule,
  project,
  projects,
  onOpen,
  onToggle,
  onDuplicate,
  onCopyLink,
  onCopyToProject,
  onDelete,
}) {
  const summary = stepsSummary(rule, project, projects)
  return (
    <tr className="group border-b border-border last:border-b-0 hover:bg-page/60">
      <td className="py-3 pr-4 pl-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-fg-muted">
            <Zap aria-hidden="true" className="size-3.5" />
          </span>
          <div className="min-w-0">
            <button
              type="button"
              onClick={onOpen}
              className={`block max-w-full truncate text-left font-medium text-fg hover:underline ${FOCUS}`}
            >
              {rule.name}
            </button>
            <p className="truncate text-xs text-fg-muted" title={summary.full}>
              {summary.short}
            </p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-4">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-page py-0.5 pr-2 pl-0.5 text-sm">
          <Avatar name={rule.createdBy} size="sm" decorative />
          <span className="truncate">{rule.createdBy}</span>
        </span>
      </td>
      <td className="py-3 pr-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm ${rule.enabled ? 'bg-success-subtle text-success' : 'bg-page text-fg-muted'}`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${rule.enabled ? 'bg-success' : 'bg-fg-muted'}`}
          />
          {rule.enabled ? 'Active' : 'Paused'}
        </span>
      </td>
      <td className="py-3 pr-4">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-page px-2 py-0.5 text-sm">
          <FolderKanban
            aria-hidden="true"
            className="size-3.5 shrink-0 text-fg-muted"
          />
          <span className="truncate">{project?.name ?? 'Unknown project'}</span>
        </span>
      </td>
      <td className="py-3 pr-4 text-sm text-fg-secondary">
        <span className="block truncate">
          {rule.lastRunAt
            ? `Ran ${formatRelative(rule.lastRunAt)}`
            : 'Automation hasn’t run yet'}
        </span>
        <span className="block text-xs text-fg-muted">
          {rule.runCount ?? 0} runs
        </span>
      </td>
      <td className="hidden py-3 pr-4 text-sm whitespace-nowrap text-fg-secondary 2xl:table-cell">
        {relative(rule.updatedAt ?? rule.createdAt)}
      </td>
      <td className="hidden py-3 pr-4 text-sm whitespace-nowrap text-fg-secondary 2xl:table-cell">
        {relative(rule.createdAt)}
      </td>
      <td className="py-3 pr-2 text-right">
        <Menu
          label={`${rule.name} actions`}
          items={[
            { id: 'edit', label: 'Edit', icon: Pencil, onSelect: onOpen },
            {
              id: 'link',
              label: 'Copy automation link',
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
              id: 'copy-to-project',
              label: 'Copy to project',
              icon: FolderInput,
              children: projects
                .filter((p) => p.id !== rule.projectId)
                .map((p) => ({
                  id: `copy-${p.id}`,
                  label: p.name,
                  onSelect: () => onCopyToProject(p),
                })),
            },
            {
              id: 'toggle',
              label: rule.enabled ? 'Pause' : 'Turn on',
              icon: rule.enabled ? Pause : Play,
              separatorBefore: true,
              onSelect: () => onToggle(!rule.enabled),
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
              aria-label={`${rule.name} actions`}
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
 * Workspace automations, laid out like Asana's Automations page: filters,
 * sort and search beside the title, summary cards, then a table of rules that
 * react to task events in a project and run one or more actions. Frontend
 * preview on sample data (see automationDb.js): rules are stored in this
 * browser and are not executed.
 */
function AutomationsPage() {
  const { me } = useCurrentUser()
  const author = me?.user?.displayName || me?.user?.email || 'You'
  const projectsQuery = useAutomationProjects()
  const rulesQuery = useAutomations()
  const save = useSaveAutomation(author)
  const toggle = useToggleAutomation()
  const remove = useDeleteAutomation()
  const reset = useResetAutomations()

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
  // While the editor is open: { projectId } to create, { rule } to edit,
  // { copyOf } to duplicate.
  const [builder, setBuilder] = useState(null)
  // Creating starts with the "Choose project to watch" popover, anchored to
  // the button that opened it.
  const pickerAnchor = useRef(null)
  const [picking, setPicking] = useState(false)
  const getPickerAnchor = useCallback(() => pickerAnchor.current, [])
  const closePicker = useCallback(() => setPicking(false), [])
  const [confirm, setConfirm] = useState(null)

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data])
  const rules = useMemo(() => rulesQuery.data ?? [], [rulesQuery.data])
  const projectOf = useMemo(() => {
    const byId = new Map(projects.map((p) => [p.id, p]))
    return (id) => byId.get(id)
  }, [projects])
  const visible = useMemo(() => {
    const mine =
      owner === 'me' ? rules.filter((r) => r.createdBy === author) : rules
    return filterRules(
      mine,
      { projectId, status, search, sort, reverse },
      projectOf,
    )
  }, [
    rules,
    owner,
    author,
    projectId,
    status,
    search,
    sort,
    reverse,
    projectOf,
  ])
  const totals = summarize(rules)
  const firstCreated = rules
    .map((r) => String(r.createdAt ?? ''))
    .filter(Boolean)
    .sort()[0]
  const lastRun = rules
    .map((r) => String(r.lastRunAt ?? ''))
    .filter(Boolean)
    .sort()
    .at(-1)

  const filtered = Boolean(
    owner !== 'anyone' || projectId || status !== 'all' || search.trim(),
  )
  const clearFilters = () => {
    setOwner('anyone')
    setProjectId('')
    setStatus('all')
    setSearch('')
  }

  const openCreate = (event) => {
    pickerAnchor.current = event.currentTarget
    setPicking((open) => !open)
  }
  const pickProject = (id) => {
    setPicking(false)
    setBuilder({ projectId: id })
  }
  const copyOf = (rule) => ({
    ...rule,
    name: `${rule.name} (copy)`,
    actions: rule.actions.map((a) => ({ ...a, id: newId('act') })),
  })
  const duplicate = (rule) => setBuilder({ copyOf: copyOf(rule) })
  // Like Asana's "Copy to project": the same steps in another project, whose
  // sections and people replace this project's.
  const copyToProject = (rule, target) =>
    setBuilder({
      copyOf: { ...moveDraftToProject(copyOf(rule), target), name: rule.name },
    })
  const copyLink = async (rule) => {
    try {
      await navigator.clipboard.writeText(automationLink(rule.id))
      setNotice(`Link to “${rule.name}” copied`)
    } catch {
      setNotice('The link could not be copied')
    }
  }
  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  // A copied link (?automation=<id>) opens that automation's editor once the
  // rules are loaded, then the address goes back to the plain page.
  const linkedId = useRef(
    new URLSearchParams(window.location.search).get('automation'),
  )
  useEffect(() => {
    if (!linkedId.current || !rules.length) return
    const rule = rules.find((r) => r.id === linkedId.current)
    linkedId.current = null
    const url = new URL(window.location.href)
    url.searchParams.delete('automation')
    window.history.replaceState(window.history.state, '', url)
    if (rule) setBuilder({ rule })
  }, [rules])
  const askDelete = (rule) =>
    setConfirm({
      title: 'Delete automation?',
      description: `“${rule.name}” will stop and be removed. This can’t be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => remove.mutateAsync(rule.id),
    })
  const askReset = () =>
    setConfirm({
      title: 'Reset sample data?',
      description:
        'Every automation you created, edited or deleted in this browser is replaced with the original sample rules.',
      confirmLabel: 'Reset',
      danger: true,
      onConfirm: () => reset.mutateAsync(),
    })

  const sampleData = hasAutomationSampleData()
  const loading = projectsQuery.isPending || rulesQuery.isPending
  const failed = projectsQuery.isError || rulesQuery.isError

  const filterItems = [
    {
      id: 'owner',
      label: 'Owner',
      children: [
        { id: 'anyone', label: 'Anyone', value: 'anyone' },
        { id: 'me', label: 'Me', value: 'me' },
      ].map((o) => ({
        ...o,
        checked: owner === o.value,
        onSelect: () => setOwner(o.value),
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

  let body
  if (loading) {
    body = (
      <div className="flex min-h-60 items-center justify-center">
        <Spinner label="Loading automations" />
      </div>
    )
  } else if (failed) {
    body = (
      <ErrorState
        title="Automations could not be loaded"
        onRetry={() => {
          projectsQuery.refetch()
          rulesQuery.refetch()
        }}
      />
    )
  } else if (!visible.length) {
    body = (
      <EmptyState
        icon={Workflow}
        title={filtered ? 'No automations match' : 'No automations yet'}
        description={
          filtered
            ? 'Try another owner, project, status or search.'
            : 'Automate routine work: choose a trigger, then the actions that should follow.'
        }
        actions={
          <>
            {filtered && (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
            {projects.length > 0 && (
              <Button onClick={openCreate}>
                <Plus aria-hidden="true" className="size-4" />
                Create automation
              </Button>
            )}
          </>
        }
      />
    )
  } else {
    const sortProps = { sort, reverse, onSort: sortBy }
    body = (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] table-fixed text-left">
          <thead>
            <tr className="border-b border-border text-xs font-medium text-fg-muted">
              <SortHeader
                label="Name"
                by="name"
                {...sortProps}
                className="py-2.5 pr-4 pl-4"
              />
              <th scope="col" className="w-40 py-2.5 pr-4 font-medium">
                Owner
              </th>
              <th scope="col" className="w-28 py-2.5 pr-4 font-medium">
                Status
              </th>
              <th scope="col" className="w-40 py-2.5 pr-4 font-medium">
                Used by
              </th>
              <SortHeader
                label="Last activity"
                by="activity"
                {...sortProps}
                className="w-44 py-2.5 pr-4"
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
            {visible.map((rule) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                project={projectOf(rule.projectId)}
                projects={projects}
                onOpen={() => setBuilder({ rule })}
                onToggle={(enabled) => toggle.mutate({ id: rule.id, enabled })}
                onDuplicate={() => duplicate(rule)}
                onCopyLink={() => copyLink(rule)}
                onCopyToProject={(target) => copyToProject(rule, target)}
                onDelete={() => askDelete(rule)}
              />
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const projectName = projects.find((p) => p.id === projectId)?.name
  const statusName = STATUSES.find((s) => s.id === status)?.label

  return (
    <div className="min-h-full bg-page px-5 py-6 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        {/* Title row with filter, sort, search and create, like Asana. */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
          <h1 className="mr-auto text-2xl font-semibold tracking-tight">
            Automations
          </h1>
          {owner === 'me' && (
            <FilterChip label="Owner: Me" onClear={() => setOwner('anyone')} />
          )}
          {projectId && (
            <FilterChip
              label={`Used by: ${projectName ?? 'project'}`}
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
            label="Filter automations"
            items={filterItems}
            renderTrigger={(props) => (
              <button type="button" className={TOOLBAR_BUTTON} {...props}>
                <Filter aria-hidden="true" className="size-4" />
                Filter
              </button>
            )}
          />
          <Menu
            label="Sort automations"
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
                aria-label="Search automations"
                placeholder="Search automations"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onBlur={() => setSearchOpen(false)}
                className={`h-8 w-52 rounded-md border border-border-control bg-surface pr-2 pl-8 text-sm text-fg placeholder:text-fg-muted ${FOCUS}`}
              />
            </label>
          ) : (
            <button
              type="button"
              aria-label="Search automations"
              className={ICON_BUTTON}
              onClick={() => setSearchOpen(true)}
            >
              <Search aria-hidden="true" className="size-4" />
            </button>
          )}
          <Button
            onClick={openCreate}
            disabled={loading || failed || !projects.length}
          >
            <Plus aria-hidden="true" className="size-4" />
            Create automation
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-warning-subtle px-3 py-2 text-sm text-fg-secondary">
          <Database
            aria-hidden="true"
            className="size-4 shrink-0 text-warning"
          />
          <span className="min-w-0 flex-1">
            {sampleData
              ? 'Frontend preview with sample data. Changes are saved in this browser only, and rules don’t run until the automation backend is connected.'
              : 'The automation backend isn’t connected yet, so there are no projects to automate and rules don’t run.'}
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
            label="Automation runs"
            value={totals.runs}
            detail={
              firstCreated
                ? `Since ${formatShortDate(firstCreated.slice(0, 10))}`
                : 'No automations yet'
            }
          />
          <Metric
            label="Automations"
            value={totals.total}
            detail={`${totals.enabled} active · ${totals.total - totals.enabled} paused`}
          />
          <Metric
            label="Projects"
            value={totals.projects}
            detail="With at least one automation"
          />
          <Metric
            label="Last run"
            value={lastRun ? formatRelative(lastRun) : '—'}
            detail="Most recent automation run"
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

      {picking && (
        <ProjectPickerPopover
          getAnchor={getPickerAnchor}
          projects={projects}
          onPick={pickProject}
          onClose={closePicker}
        />
      )}
      {builder && (
        <WorkflowEditor
          rule={builder.rule}
          initialValues={builder.copyOf}
          projectId={builder.projectId}
          projects={projects}
          onClose={() => setBuilder(null)}
          onSubmit={(values) => save.mutateAsync(values)}
          describeError={describeAutomationError}
        />
      )}
      <ConfirmDialog
        confirm={confirm}
        onClose={() => setConfirm(null)}
        describeError={describeAutomationError}
      />
    </div>
  )
}

export default AutomationsPage
