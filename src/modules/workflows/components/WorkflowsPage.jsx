import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Copy,
  Database,
  Ellipsis,
  Pencil,
  Plus,
  Search,
  Trash2,
  Waypoints,
} from 'lucide-react'
import { useCurrentUser } from '@/modules/auth'
import WorkflowBuilder from '@/modules/workflows/components/WorkflowBuilder'
import NodeIcon from '@/modules/workflows/components/NodeIcon'
import { toneOf } from '@/modules/workflows/components/nodeIcons'
import {
  describeWorkflowError,
  useDeleteWorkflow,
  useResetWorkflows,
  useSaveWorkflow,
  useToggleWorkflow,
  useWorkflowProjects,
  useWorkflows,
} from '@/modules/workflows/data/workflowQueries'
import { hasWorkflowSampleData } from '@/modules/workflows/data/workflowDb'
import { describeNode, nodeType } from '@/modules/workflows/model/nodeCatalog'
import {
  filterWorkflows,
  newId,
  triggersOf,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'
import { formatRelative } from '@/shared/lib/format/date'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import Menu from '@/shared/ui/Menu'
import Spinner from '@/shared/ui/Spinner'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const CONTROL = `h-9 rounded-lg border border-border-control bg-surface px-3 text-sm text-fg ${FOCUS}`
const ICON_BUTTON = `inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg ${FOCUS}`

// The node icons of a workflow in a row, like n8n's list.
function NodeIcons({ workflow }) {
  const types = [...new Set(workflow.nodes.map((n) => n.type))]
  const shown = types.slice(0, 5)
  return (
    <span className="flex items-center gap-1" aria-hidden="true">
      {shown.map((type) => {
        return (
          <span
            key={type}
            title={nodeType(type)?.label}
            className={`inline-flex size-6 items-center justify-center rounded-md ${toneOf(nodeType(type)?.group)}`}
          >
            <NodeIcon type={type} className="size-3.5" />
          </span>
        )
      })}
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

function WorkflowsPage() {
  const { me } = useCurrentUser()
  const author = me?.user?.displayName || me?.user?.email || 'You'
  const projectsQuery = useWorkflowProjects()
  const listQuery = useWorkflows()
  const save = useSaveWorkflow(author)
  const toggle = useToggleWorkflow()
  const remove = useDeleteWorkflow()
  const reset = useResetWorkflows()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('updated')
  const [notice, setNotice] = useState('')
  // { workflow } while the editor is open (workflow is null for a new one)
  const [builder, setBuilder] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data])
  const workflows = useMemo(() => listQuery.data ?? [], [listQuery.data])
  const visible = useMemo(
    () => filterWorkflows(workflows, { search, status, sort }),
    [workflows, search, status, sort],
  )
  const ctx = useMemo(() => ({ projects }), [projects])
  const activeCount = workflows.filter((w) => w.active).length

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
    toggle.mutate({ id: workflow.id, active })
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

  const loading = projectsQuery.isPending || listQuery.isPending
  const failed = projectsQuery.isError || listQuery.isError
  const filtered = Boolean(search.trim() || status !== 'all')

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-6 py-6 font-ui">
      <header className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Workflows</h1>
          <p className="mt-1 text-sm text-fg-secondary">
            Connect a trigger to actions and logic on a canvas. Each workflow
            runs on its own when it is active.
          </p>
        </div>
        <Button onClick={() => setBuilder({ workflow: null })}>
          <Plus aria-hidden="true" className="mr-1.5 size-4" />
          Create workflow
        </Button>
      </header>

      {hasWorkflowSampleData() && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-info-subtle px-3 py-2 text-sm text-fg-secondary">
          <Database aria-hidden="true" className="size-4 text-info" />
          Sample data, saved in this browser only. Workflows don’t run yet: they
          need the workflow server.
          <button
            type="button"
            onClick={askReset}
            className={`font-medium text-brand hover:underline ${FOCUS}`}
          >
            Reset sample data
          </button>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative">
          <span className="sr-only">Search workflows</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
          />
          <input
            type="search"
            aria-label="Search workflows"
            placeholder="Search workflows or nodes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${CONTROL} w-72 pl-9`}
          />
        </label>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={CONTROL}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className={CONTROL}
        >
          <option value="updated">Sort by last updated</option>
          <option value="created">Sort by created</option>
          <option value="name">Sort by name</option>
        </select>
        <p className="ml-auto text-sm text-fg-muted">
          {workflows.length} workflow{workflows.length === 1 ? '' : 's'} ·{' '}
          {activeCount} active
        </p>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >
          {notice}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner label="Loading workflows" />
        </div>
      ) : failed ? (
        <ErrorState
          title="Workflows could not be loaded"
          onRetry={() => {
            projectsQuery.refetch()
            listQuery.refetch()
          }}
        />
      ) : !visible.length ? (
        <EmptyState
          icon={Waypoints}
          title={filtered ? 'No workflows match' : 'No workflows yet'}
          description={
            filtered
              ? 'Try another search or status.'
              : 'Create a workflow: start with a trigger, then add the steps that follow.'
          }
          actions={
            filtered ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setBuilder({ workflow: null })}>
                Create workflow
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[46rem] table-fixed text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-fg-muted">
                <th scope="col" className="py-2.5 pr-4 pl-4 font-medium">
                  Name
                </th>
                <th scope="col" className="w-44 py-2.5 pr-4 font-medium">
                  Nodes
                </th>
                <th scope="col" className="w-32 py-2.5 pr-4 font-medium">
                  Status
                </th>
                <th scope="col" className="w-36 py-2.5 pr-4 font-medium">
                  Last updated
                </th>
                <th scope="col" className="w-36 py-2.5 pr-4 font-medium">
                  Created by
                </th>
                <th scope="col" className="w-12 py-2.5 pr-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((w) => {
                const trigger = triggersOf(w)[0]
                return (
                  <tr
                    key={w.id}
                    className="border-b border-border last:border-b-0 hover:bg-page/60"
                  >
                    <td className="py-3 pr-4 pl-4">
                      <button
                        type="button"
                        onClick={() => setBuilder({ workflow: w })}
                        className={`block max-w-full truncate rounded text-left font-semibold text-fg hover:text-brand ${FOCUS}`}
                      >
                        {w.name}
                      </button>
                      <p className="mt-0.5 truncate text-xs text-fg-muted">
                        {trigger
                          ? describeNode(trigger, ctx)
                          : 'No trigger yet'}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <NodeIcons workflow={w} />
                        <span className="text-xs text-fg-muted">
                          {w.nodes.length}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <label className="inline-flex items-center gap-2 text-sm">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={w.active}
                          aria-label={`Active: ${w.name}`}
                          onClick={() => setActive(w, !w.active)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${FOCUS} ${w.active ? 'bg-success' : 'bg-border-control'}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`inline-block size-4 rounded-full bg-surface shadow-xs transition-transform ${w.active ? 'translate-x-4.5' : 'translate-x-0.5'}`}
                          />
                        </button>
                        <span
                          className={
                            w.active ? 'text-success' : 'text-fg-muted'
                          }
                        >
                          {w.active ? 'Active' : 'Inactive'}
                        </span>
                      </label>
                    </td>
                    <td className="py-3 pr-4 text-fg-secondary">
                      {w.updatedAt ? formatRelative(w.updatedAt) : '—'}
                    </td>
                    <td className="truncate py-3 pr-4 text-fg-secondary">
                      {w.createdBy}
                    </td>
                    <td className="py-3 pr-3">
                      <Menu
                        label={`${w.name} actions`}
                        items={[
                          {
                            id: 'open',
                            label: 'Open',
                            icon: Pencil,
                            onSelect: () => setBuilder({ workflow: w }),
                          },
                          {
                            id: 'duplicate',
                            label: 'Duplicate',
                            icon: Copy,
                            onSelect: () => duplicate(w),
                          },
                          {
                            id: 'link',
                            label: 'Copy link',
                            icon: Copy,
                            onSelect: () => copyLink(w),
                          },
                          {
                            id: 'delete',
                            label: 'Delete',
                            icon: Trash2,
                            danger: true,
                            separatorBefore: true,
                            onSelect: () => askDelete(w),
                          },
                        ]}
                        renderTrigger={(props) => (
                          <button
                            type="button"
                            className={ICON_BUTTON}
                            aria-label={`${w.name} actions`}
                            {...props}
                          >
                            <Ellipsis aria-hidden="true" className="size-4" />
                          </button>
                        )}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {builder && (
        <WorkflowBuilder
          workflow={builder.workflow}
          projects={projects}
          onSave={(input) => save.mutateAsync(input)}
          onClose={() => setBuilder(null)}
          describeError={describeWorkflowError}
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
