import { useCallback, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  CircleCheck,
  Copy,
  Database,
  FolderKanban,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Workflow,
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
  newId,
  summarize,
} from '@/modules/automations/model/automationCatalog'
import { formatRelative } from '@/shared/lib/format/date'
import Badge from '@/shared/ui/Badge'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import Spinner from '@/shared/ui/Spinner'

const CONTROL =
  'h-9 rounded-lg border border-border-control bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const ICON_BUTTON =
  'inline-flex size-8 items-center justify-center rounded-lg text-fg-muted hover:bg-page hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

function Metric({ icon: Icon, label, value, detail }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between text-sm text-fg-muted">
        {label}
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand-subtle text-brand">
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 text-xs text-fg-muted">{detail}</p>
    </div>
  )
}

function Switch({ checked, label, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60 ${checked ? 'bg-brand' : 'bg-border-control'}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block size-4 rounded-full bg-surface shadow-xs transition-transform ${checked ? 'translate-x-4.5' : 'translate-x-0.5'}`}
      />
    </button>
  )
}

function Step({ children, tone }) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-md px-2 py-0.5 text-xs font-medium ${tone === 'trigger' ? 'bg-brand-subtle text-brand' : 'bg-page text-fg-secondary'}`}
    >
      <span className="truncate">{children}</span>
    </span>
  )
}

function RuleRow({
  rule,
  project,
  projects,
  onToggle,
  onEdit,
  onDuplicate,
  onDelete,
}) {
  const lastRun = rule.lastRunAt
    ? `Last ran ${formatRelative(rule.lastRunAt)}`
    : 'Not run yet'
  return (
    <li className="flex flex-wrap items-start gap-4 px-5 py-4">
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-page text-brand">
        <Workflow aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold break-words">{rule.name}</h3>
          <Badge variant={rule.enabled ? 'success' : 'neutral'}>
            {rule.enabled ? 'On' : 'Paused'}
          </Badge>
          <Badge variant="brand">{project?.name ?? 'Unknown project'}</Badge>
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-1.5"
          aria-label="Rule steps"
        >
          <Step tone="trigger">
            When: {describeTrigger(rule.trigger, project)}
          </Step>
          {rule.actions.map((action, i) => (
            <span key={action.id} className="inline-flex items-center gap-1.5">
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 text-fg-muted"
              />
              <Step>
                {rule.actions.length > 1 ? `${i + 1}. ` : ''}
                {describeAction(action, project, projects)}
              </Step>
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-muted">
          {rule.createdBy} · {rule.runCount ?? 0} runs · {lastRun}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Switch
          checked={rule.enabled}
          label={`${rule.enabled ? 'Pause' : 'Turn on'} ${rule.name}`}
          onChange={onToggle}
        />
        <button
          type="button"
          className={`${ICON_BUTTON} ml-2`}
          aria-label={`Edit ${rule.name}`}
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          className={ICON_BUTTON}
          aria-label={`Duplicate ${rule.name}`}
          onClick={onDuplicate}
        >
          <Copy aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          className={`${ICON_BUTTON} hover:bg-danger-subtle hover:text-danger`}
          aria-label={`Delete ${rule.name}`}
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </div>
    </li>
  )
}

/**
 * Workspace automations: rules that react to task events in a project and run
 * one or more actions. Frontend preview on sample data (see automationDb.js):
 * rules are stored in this browser and are not executed.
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

  const [projectId, setProjectId] = useState('')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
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
  const visible = useMemo(
    () => filterRules(rules, { projectId, status, search, sort }, projectOf),
    [rules, projectId, status, search, sort, projectOf],
  )
  const totals = summarize(
    projectId ? rules.filter((r) => r.projectId === projectId) : rules,
  )
  const filtered = Boolean(projectId || status !== 'all' || search.trim())
  const clearFilters = () => {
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
  const duplicate = (rule) =>
    setBuilder({
      copyOf: {
        ...rule,
        name: `${rule.name} (copy)`,
        actions: rule.actions.map((a) => ({ ...a, id: newId('act') })),
      },
    })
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
            ? 'Try another project, status or search.'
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
    body = (
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {visible.map((rule) => (
          <RuleRow
            key={rule.id}
            rule={rule}
            project={projectOf(rule.projectId)}
            projects={projects}
            onToggle={(enabled) => toggle.mutate({ id: rule.id, enabled })}
            onEdit={() => setBuilder({ rule })}
            onDuplicate={() => duplicate(rule)}
            onDelete={() => askDelete(rule)}
          />
        ))}
      </ul>
    )
  }

  return (
    <div className="min-h-full bg-page px-5 py-7 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-subtle text-brand">
              <Workflow aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Automations
              </h1>
              <p className="text-sm text-fg-muted">
                Rules that keep project work moving: when something happens, the
                actions follow.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {sampleData && (
              <Button variant="secondary" onClick={askReset} disabled={loading}>
                <RotateCcw aria-hidden="true" className="size-4" />
                Reset sample data
              </Button>
            )}
            <Button
              onClick={openCreate}
              disabled={loading || failed || !projects.length}
            >
              <Plus aria-hidden="true" className="size-4" />
              Create automation
            </Button>
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-lg bg-warning-subtle px-3 py-2 text-sm text-fg-secondary">
          <Database
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-warning"
          />
          {sampleData
            ? 'Frontend preview with sample data. Changes are saved in this browser only, and rules don’t run until the automation backend is connected.'
            : 'The automation backend isn’t connected yet, so there are no projects to automate and rules don’t run.'}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            icon={Workflow}
            label="Automations"
            value={totals.total}
            detail={projectId ? 'In this project' : 'Across all projects'}
          />
          <Metric
            icon={CircleCheck}
            label="Turned on"
            value={totals.enabled}
            detail={`${totals.total - totals.enabled} paused`}
          />
          <Metric
            icon={Zap}
            label="Runs"
            value={totals.runs}
            detail="Sample statistics"
          />
          <Metric
            icon={FolderKanban}
            label="Projects"
            value={totals.projects}
            detail="With at least one rule"
          />
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-lg font-semibold">Rules</h2>
          <label className="relative">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
            />
            <input
              type="search"
              aria-label="Search automations"
              placeholder="Search rules"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${CONTROL} w-48 pl-9`}
            />
          </label>
          <select
            aria-label="Project"
            className={CONTROL}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            className={CONTROL}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">Any status</option>
            <option value="enabled">On</option>
            <option value="paused">Paused</option>
          </select>
          <select
            aria-label="Sort"
            className={CONTROL}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="name">Name</option>
            <option value="runs">Most runs</option>
          </select>
        </div>

        <div className="mt-4">{body}</div>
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
