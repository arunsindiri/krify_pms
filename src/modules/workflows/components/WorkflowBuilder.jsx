import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  CircleCheck,
  CircleX,
  Clock,
  History,
  LoaderCircle,
  Play,
  Copy,
  Maximize2,
  Minus,
  Network,
  Plus,
  Trash2,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import {
  describeNode,
  nodeType,
  outputsOf,
} from '@/modules/workflows/model/nodeCatalog'
import {
  NAME_MAX,
  NODE_WIDTH,
  addNode,
  bounds,
  canConnect,
  connect,
  duplicateNode,
  emptyWorkflow,
  handlePoint,
  isTrigger,
  moveNode,
  nodeById,
  nodeHeight,
  removeConnection,
  removeNode,
  renameNode,
  tidyUp,
  triggersOf,
  updateConfig,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'
import NodePicker from '@/modules/workflows/components/NodePicker'
import NodeSettings from '@/modules/workflows/components/NodeSettings'
import NodeIcon from '@/modules/workflows/components/NodeIcon'
import RunPanel from '@/modules/workflows/components/RunPanel'
import { stepStatusByNode } from '@/modules/workflows/model/runSteps'
import {
  describeWorkflowError,
  useStartRun,
  useWorkflowRun,
} from '@/modules/workflows/data/workflowQueries'
import { toneOf } from '@/modules/workflows/components/nodeIcons'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import { ZOOM_MAX, ZOOM_MIN, useCanvasView } from '@/shared/ui/useCanvasView'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const TOOL_BUTTON = `inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-page hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`
const NODE_TOOL = `inline-flex size-7 items-center justify-center rounded-md bg-surface text-fg-muted shadow-xs ring-1 ring-border hover:text-fg ${FOCUS}`
const ZOOM_FACTOR = 1.2
const GRID = 20
const DRAG_THRESHOLD = 4
const snap = (v) => Math.round(v / GRID) * GRID
// straight start of a connection from a labelled output, room for its label
const labelLead = (label) =>
  label ? Math.min(96, Math.max(44, label.length * 7 + 22)) : 0
// one length for every output of a node, so their + buttons line up
const outputsLead = (outputs) =>
  Math.max(0, ...outputs.map((o) => labelLead(o.label)))

const snapshot = (wf) =>
  JSON.stringify({
    name: wf.name,
    active: wf.active,
    nodes: wf.nodes,
    connections: wf.connections,
  })

// The curve of a connection from an output (a) to an input (b). A labelled
// output (true / false…) starts with a short straight line under its label.
function edgeCurve(start, b, lead = 0) {
  const a = { x: start.x + lead, y: start.y }
  // forward: a gentle S; backward (a loop): a wide curve
  const dx =
    b.x > a.x ? Math.max(20, (b.x - a.x) / 2) : Math.max(80, (a.x - b.x) / 2)
  const c1 = { x: a.x + dx, y: a.y }
  const c2 = { x: b.x - dx, y: b.y }
  const straight = lead
    ? `M ${start.x} ${start.y} L ${a.x} ${a.y} `
    : `M ${a.x} ${a.y} `
  return {
    d: `${straight}C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`,
    mid: {
      x: (a.x + 3 * c1.x + 3 * c2.x + b.x) / 8,
      y: (a.y + 3 * c1.y + 3 * c2.y + b.y) / 8,
    },
  }
}

// One node on the canvas: drag it to move it, click it to open its
// settings, drag from an output circle to connect it, or click the circle
// (or the + at the end of a free output) to add the next node.
function CanvasNode({
  node,
  ctx,
  zoom,
  selected,
  issues,
  connectedOutputs,
  dropTarget,
  onSelect,
  onMove,
  onDelete,
  onDuplicate,
  onAddAfter,
  onStartConnect,
  runStatus,
}) {
  const def = nodeType(node.type)
  const trigger = isTrigger(node)
  const outputs = outputsOf(node)
  const height = nodeHeight(node)
  const lead = outputsLead(outputs)
  const drag = useRef(null)
  const suppressClick = useRef(false)

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.stopPropagation()
    drag.current = {
      px: e.clientX,
      py: e.clientY,
      x: node.position.x,
      y: node.position.y,
      moved: false,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.px
    const dy = e.clientY - d.py
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
    d.moved = true
    onMove(node.id, { x: snap(d.x + dx / zoom), y: snap(d.y + dy / zoom) })
  }
  const onPointerUp = () => {
    if (drag.current?.moved) suppressClick.current = true
    drag.current = null
  }

  const label = `${node.name}: ${describeNode(node, ctx)}`
  return (
    <div
      data-node-id={node.id}
      className="group/node absolute focus-within:z-20 hover:z-20"
      style={{
        left: node.position.x,
        top: node.position.y,
        width: NODE_WIDTH,
        height,
      }}
    >
      {/* Tools above the node (n8n shows them on hover) */}
      <div
        className={`absolute -top-9 right-0 flex gap-1 ${selected ? '' : 'opacity-0 group-hover/node:opacity-100 group-focus-within/node:opacity-100'}`}
      >
        <button
          type="button"
          aria-label={`Duplicate ${node.name}`}
          title="Duplicate"
          className={NODE_TOOL}
          onClick={() => onDuplicate(node.id)}
        >
          <Copy aria-hidden="true" className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Delete ${node.name}`}
          title="Delete"
          className={NODE_TOOL}
          onClick={() => onDelete(node.id)}
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
        </button>
      </div>

      {!trigger && (
        <span
          aria-hidden="true"
          data-node-input={node.id}
          className={`absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rounded-sm border-2 bg-surface ${dropTarget ? 'border-brand bg-brand' : 'border-fg-muted'}`}
        />
      )}

      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false
            return
          }
          onSelect(node.id)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault()
            onDelete(node.id)
          }
        }}
        className={`flex h-full w-full cursor-pointer items-center gap-3 border bg-surface px-3 text-left shadow-sm transition-shadow hover:shadow-md ${trigger ? 'rounded-l-[2.25rem] rounded-r-xl pl-4' : 'rounded-xl'} ${selected ? 'border-brand ring-2 ring-brand/30' : issues.length ? 'border-danger' : dropTarget ? 'border-brand' : 'border-border-control'} ${FOCUS}`}
      >
        <span
          aria-hidden="true"
          className={`relative inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${toneOf(def?.group)}`}
        >
          <NodeIcon type={node.type} className="size-5" />
          {trigger && (
            <Zap className="absolute -top-1.5 -left-1.5 size-4 rounded-full bg-surface fill-warning p-0.5 text-warning" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-fg">
            {node.name}
          </span>
          <span className="block truncate text-xs text-fg-muted">
            {describeNode(node, ctx)}
          </span>
        </span>
        {issues.length > 0 && (
          <TriangleAlert
            aria-hidden="true"
            className="size-4 shrink-0 text-danger"
          />
        )}
      </button>
      {issues.length > 0 && (
        <span className="sr-only">{`${issues.length} issue${issues.length === 1 ? '' : 's'}`}</span>
      )}
      {runStatus && <RunBadge status={runStatus} />}

      {outputs.map((output, i) => {
        const y = (height * (i + 1)) / (outputs.length + 1)
        const free = !connectedOutputs.has(output.id)
        const name = `Add a node after ${node.name}${output.label ? ` (${output.label})` : ''}`
        return (
          <div
            key={output.id}
            className="absolute left-full flex items-center"
            style={{ top: y, transform: 'translateY(-50%)' }}
          >
            <button
              type="button"
              aria-label={name}
              title="Click to add a node, or drag to connect"
              onPointerDown={(e) => onStartConnect(e, node, i, output.id)}
              onClick={(e) => {
                if (e.currentTarget.dataset.dragged === 'true') {
                  e.currentTarget.dataset.dragged = ''
                  return
                }
                onAddAfter(node.id, output.id)
              }}
              className={`-ml-1.5 size-3 shrink-0 cursor-crosshair rounded-full border-2 border-fg-muted bg-surface hover:scale-150 hover:border-brand ${FOCUS}`}
            />
            {output.label && (
              <span
                className="pointer-events-none absolute left-3 -translate-y-3.5 truncate rounded bg-page px-1 text-[11px] leading-4 whitespace-nowrap text-fg-secondary"
                style={{ maxWidth: lead - 6 }}
              >
                {output.label}
              </span>
            )}
            {free && (
              <>
                <span
                  aria-hidden="true"
                  className="ml-0.5 h-px bg-border-control"
                  // a labelled output's + sits after its label
                  style={{
                    width: lead ? lead + 8 : 32,
                  }}
                />
                <span
                  aria-hidden="true"
                  // keep the press from starting a canvas pan, which
                  // captures the pointer and swallows the click
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onAddAfter(node.id, output.id)}
                  className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md border border-border-control bg-surface text-fg-muted hover:border-brand hover:text-brand"
                >
                  <Plus className="size-3.5" />
                </span>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

// How a node did in the run shown in Executions.
const RUN_BADGES = {
  succeeded: { Icon: CircleCheck, tone: 'text-success', label: 'Ran' },
  failed: { Icon: CircleX, tone: 'text-danger', label: 'Failed' },
  waiting: { Icon: Clock, tone: 'text-warning', label: 'Waiting' },
  running: { Icon: LoaderCircle, tone: 'text-info', label: 'Running' },
  skipped: { Icon: CircleX, tone: 'text-fg-muted', label: 'Skipped' },
}
function RunBadge({ status }) {
  const badge = RUN_BADGES[status]
  if (!badge) return null
  const { Icon, tone, label } = badge
  return (
    <span
      title={`${label} in this run`}
      className={`pointer-events-none absolute -top-2 -right-2 inline-flex size-5 items-center justify-center rounded-full bg-surface shadow-sm ring-1 ring-border ${tone}`}
    >
      <Icon
        aria-hidden="true"
        className={`size-4 ${status === 'running' ? 'animate-spin' : ''}`}
      />
      <span className="sr-only">{`${label} in this run`}</span>
    </span>
  )
}

/**
 * The n8n-style workflow editor: a full-screen canvas of nodes and
 * connections, with the node list and node settings in a side panel.
 *
 * @param {object} props
 * @param {object | null} props.workflow The workflow to edit, or null for a new one.
 * @param {object[]} props.projects
 * @param {(input: object) => Promise<object>} props.onSave Resolves to the saved workflow.
 * @param {() => void} props.onClose
 * @param {(error: unknown) => string} [props.describeError]
 * @param {boolean} [props.canRun] Saved workflows can be run (automation backend)
 */
function WorkflowBuilder({
  workflow,
  projects,
  onSave,
  onClose,
  describeError,
  canRun = false,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const [draft, setDraft] = useState(() =>
    workflow
      ? {
          name: workflow.name,
          active: workflow.active,
          nodes: workflow.nodes,
          connections: workflow.connections,
        }
      : emptyWorkflow(),
  )
  const [savedId, setSavedId] = useState(workflow?.id ?? null)
  // the version the backend has; sent with each save (sample store: none)
  const [version, setVersion] = useState(workflow?.version)
  // Executions panel: open or not, and the run it shows
  const [runsOpen, setRunsOpen] = useState(false)
  const [selectedRunId, setSelectedRunId] = useState(null)
  const startRun = useStartRun()
  const shownRun = useWorkflowRun(
    canRun && runsOpen ? savedId : null,
    selectedRunId,
  ).data
  const runStatuses = useMemo(() => stepStatusByNode(shownRun), [shownRun])
  const [baseline, setBaseline] = useState(() => snapshot(draft))
  const [selectedId, setSelectedId] = useState(null)
  // { mode, from?, output?, edgeId?, position?, subtitle? } while adding a node
  const [picker, setPicker] = useState(() =>
    workflow?.nodes.length ? null : { mode: 'trigger' },
  )
  const [connecting, setConnecting] = useState(null)
  const [hoverEdge, setHoverEdge] = useState(null)
  const hoverTimer = useRef(null)
  const [message, setMessage] = useState(null) // { tone: 'error'|'ok', text }
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const contentRef = useRef(null)
  const draftRef = useRef(draft)
  useEffect(() => {
    draftRef.current = draft
  })
  const {
    viewportRef,
    view,
    panning,
    zoomBy,
    reset: fitView,
    reveal,
    toContent,
    consumeDrag,
    handlers: canvasHandlers,
  } = useCanvasView(contentRef, {
    getBounds: () => bounds(draftRef.current.nodes),
  })

  // Opening or closing Executions changes the canvas height: fit the nodes
  // into the new size.
  const fitViewRef = useRef(fitView)
  useEffect(() => {
    fitViewRef.current = fitView
  })
  const firstLayout = useRef(true)
  useEffect(() => {
    if (firstLayout.current) {
      firstLayout.current = false
      return undefined
    }
    const frame = requestAnimationFrame(() => fitViewRef.current())
    return () => cancelAnimationFrame(frame)
  }, [runsOpen])

  const ctx = useMemo(() => ({ projects }), [projects])
  const issues = useMemo(
    () => validateWorkflow(draft, projects),
    [draft, projects],
  )
  const dirty = snapshot(draft) !== baseline

  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])
  useEffect(() => {
    if (message?.tone !== 'ok') return undefined
    const timer = setTimeout(() => setMessage(null), 5000)
    return () => clearTimeout(timer)
  }, [message])

  const update = (next) => {
    setDraft(next)
    if (message?.tone === 'error') setMessage(null)
  }
  const select = (id) => {
    setSelectedId(id)
    setPicker(null)
  }
  const requestClose = () => {
    if (!dirty) {
      onCloseRef.current?.()
      return
    }
    setConfirm({
      title: 'Leave without saving?',
      description: 'Your changes to this workflow will be lost.',
      confirmLabel: 'Leave without saving',
      danger: true,
      onConfirm: () => onCloseRef.current?.(),
    })
  }

  // ── Adding and connecting nodes ──────────────────────────────────────
  const openPicker = (next) => {
    setSelectedId(null)
    setPicker(next)
  }
  const addAfter = (from, output) => {
    const node = nodeById(draft, from)
    const label = outputsOf(node).find((o) => o.id === output)?.label
    openPicker({
      mode: 'step',
      from,
      output,
      subtitle: `After “${node.name}”${label ? ` (${label})` : ''}`,
    })
  }
  const addBetween = (edge) => {
    const a = nodeById(draft, edge.from)
    const b = nodeById(draft, edge.to)
    openPicker({
      mode: 'step',
      edgeId: edge.id,
      subtitle: `Between “${a.name}” and “${b.name}”`,
    })
  }
  const addFloating = () => {
    const el = viewportRef.current
    const r = el?.getBoundingClientRect()
    const centre = toContent(
      (r?.left ?? 0) + (r?.width ?? 0) / 2,
      (r?.top ?? 0) + (r?.height ?? 0) / 2,
    )
    openPicker({
      mode: triggersOf(draft).length ? 'any' : 'trigger',
      position: { x: snap(centre.x - NODE_WIDTH / 2), y: snap(centre.y - 36) },
    })
  }
  const revealNode = (workflow, id) => {
    const node = nodeById(workflow, id)
    if (!node) return
    requestAnimationFrame(() =>
      reveal({
        ...node.position,
        width: NODE_WIDTH + 64,
        height: nodeHeight(node),
      }),
    )
  }
  const pick = (type, preset) => {
    const { workflow: next, nodeId } = addNode(draft, type, {
      ...picker,
      preset,
    })
    update(next)
    setPicker(null)
    setSelectedId(nodeId)
    revealNode(next, nodeId)
  }

  const startConnect = (e, node, index, output) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.stopPropagation()
    const button = e.currentTarget
    const start = handlePoint(node, 'output', index)
    const origin = { x: e.clientX, y: e.clientY }
    let moved = false
    setConnecting({ from: node.id, output, start, end: start })
    const onMove = (ev) => {
      if (
        !moved &&
        Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) <
          DRAG_THRESHOLD
      )
        return
      moved = true
      setConnecting(
        (c) => c && { ...c, end: toContent(ev.clientX, ev.clientY) },
      )
    }
    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      setConnecting(null)
      if (!moved) return // a click: the button's onClick adds a node
      button.dataset.dragged = 'true'
      setTimeout(() => {
        button.dataset.dragged = ''
      }, 0)
      const hit = document
        .elementFromPoint?.(ev.clientX, ev.clientY)
        ?.closest?.('[data-node-id]')
      const to = hit?.getAttribute('data-node-id')
      const current = draftRef.current
      if (to && canConnect(current, node.id, output, to)) {
        update(connect(current, node.id, output, to))
        return
      }
      if (!to) {
        // dropped on empty canvas: add a node there, like n8n
        const at = toContent(ev.clientX, ev.clientY)
        const label = outputsOf(node).find((o) => o.id === output)?.label
        openPicker({
          mode: 'step',
          from: node.id,
          output,
          position: { x: snap(at.x), y: snap(at.y - 36) },
          subtitle: `After “${node.name}”${label ? ` (${label})` : ''}`,
        })
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const deleteNode = (id) => {
    update(removeNode(draft, id))
    if (selectedId === id) setSelectedId(null)
  }
  const duplicate = (id) => {
    const { workflow: next, nodeId } = duplicateNode(draft, id)
    update(next)
    if (nodeId) {
      select(nodeId)
      revealNode(next, nodeId)
    }
  }

  const showEdge = (id) => {
    clearTimeout(hoverTimer.current)
    setHoverEdge(id)
  }
  const hideEdge = () => {
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setHoverEdge(null), 150)
  }
  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  // ── Saving and activating ────────────────────────────────────────────
  const firstIssueNode = () =>
    draft.nodes.find((n) => issues.nodes[n.id]?.length)?.id
  const showIssues = (text) => {
    setMessage({ tone: 'error', text })
    const id = firstIssueNode()
    if (id) select(id)
  }
  const toggleActive = () => {
    if (!draft.active && issues.count) {
      showIssues(
        `Fix ${issues.count} issue${issues.count === 1 ? '' : 's'} before activating this workflow.`,
      )
      return
    }
    update({ ...draft, active: !draft.active })
  }
  async function save() {
    if (saving) return
    if (draft.active && issues.count) {
      showIssues(
        `This workflow is active. Fix ${issues.count} issue${issues.count === 1 ? '' : 's'}, or turn it off, before saving.`,
      )
      return
    }
    const name = draft.name.trim() || 'My workflow'
    const next = { ...draft, name }
    setSaving(true)
    try {
      const saved = await onSave({
        ...(savedId ? { id: savedId, version } : {}),
        ...next,
      })
      setSavedId(saved?.id ?? savedId)
      setVersion(saved?.version)
      setDraft(next)
      setBaseline(snapshot(next))
      setMessage({ tone: 'ok', text: 'Workflow saved' })
      return saved
    } catch (err) {
      setMessage({
        tone: 'error',
        text: describeError?.(err) ?? 'The workflow could not be saved.',
      })
      return null
    } finally {
      setSaving(false)
    }
  }

  // Runs the workflow once with sample data (saving it first), and shows
  // the run in Executions.
  async function run() {
    if (saving || startRun.isPending) return
    if (issues.count) {
      showIssues(
        `Fix ${issues.count} issue${issues.count === 1 ? '' : 's'} before running this workflow.`,
      )
      return
    }
    let id = savedId
    if (dirty || !id) {
      const saved = await save()
      if (!saved) return
      id = saved.id
    }
    try {
      const started = await startRun.mutateAsync({ workflowId: id })
      setSelectedRunId(started.id)
      setRunsOpen(true)
    } catch (err) {
      setMessage({ tone: 'error', text: describeWorkflowError(err) })
    }
  }

  const selected = selectedId ? nodeById(draft, selectedId) : null
  const connectedOutputs = useMemo(() => {
    const map = new Map()
    for (const c of draft.connections) {
      if (!map.has(c.from)) map.set(c.from, new Set())
      map.get(c.from).add(c.output)
    }
    return map
  }, [draft.connections])
  const NONE = useMemo(() => new Set(), [])

  const edges = draft.connections
    .map((c) => {
      const a = nodeById(draft, c.from)
      const b = nodeById(draft, c.to)
      if (!a || !b) return null
      const outputs = outputsOf(a)
      const index = outputs.findIndex((o) => o.id === c.output)
      if (index === -1) return null
      return {
        ...c,
        a,
        b,
        ...edgeCurve(
          handlePoint(a, 'output', index),
          handlePoint(b, 'input'),
          outputsLead(outputs),
        ),
      }
    })
    .filter(Boolean)

  const panelOpen = Boolean(picker || selected)

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (picker) setPicker(null)
        else if (selectedId) setSelectedId(null)
        else requestClose()
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault()
          save()
        }
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-surface p-0 font-ui text-fg open:flex"
    >
      <h1 id={titleId} className="sr-only">
        {workflow ? 'Edit workflow' : 'Create workflow'}
      </h1>

      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-3 py-2">
        <button
          type="button"
          aria-label="Back to workflows"
          title="Back to workflows"
          className={TOOL_BUTTON}
          onClick={requestClose}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </button>
        <input
          aria-label="Workflow name"
          placeholder="My workflow"
          value={draft.name}
          maxLength={NAME_MAX}
          onChange={(e) => update({ ...draft, name: e.target.value })}
          className={`h-9 w-72 max-w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 text-sm font-semibold text-fg placeholder:text-fg-muted hover:border-border-control ${FOCUS}`}
        />
        {issues.count > 0 && (
          <button
            type="button"
            onClick={() =>
              showIssues(issues.workflow[0] ?? 'Fix the highlighted nodes.')
            }
            className={`inline-flex h-7 items-center gap-1.5 rounded-full bg-danger-subtle px-2.5 text-xs font-semibold text-danger ${FOCUS}`}
          >
            <TriangleAlert aria-hidden="true" className="size-3.5" />
            {issues.count} issue{issues.count === 1 ? '' : 's'}
          </button>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-fg-muted" aria-live="polite">
            {saving
              ? 'Saving…'
              : dirty
                ? 'Unsaved changes'
                : savedId
                  ? 'Saved'
                  : ''}
          </span>
          <label className="inline-flex items-center gap-2 text-sm text-fg-secondary">
            {draft.active ? 'Active' : 'Inactive'}
            <button
              type="button"
              role="switch"
              aria-checked={draft.active}
              aria-label="Active"
              onClick={toggleActive}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${FOCUS} ${draft.active ? 'bg-success' : 'bg-border-control'}`}
            >
              <span
                aria-hidden="true"
                className={`inline-block size-4 rounded-full bg-surface shadow-xs transition-transform ${draft.active ? 'translate-x-4.5' : 'translate-x-0.5'}`}
              />
            </button>
          </label>
          {canRun && savedId && (
            <button
              type="button"
              aria-pressed={runsOpen}
              onClick={() => setRunsOpen(!runsOpen)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-fg-secondary hover:bg-page hover:text-fg ${runsOpen ? 'bg-page text-fg' : ''} ${FOCUS}`}
            >
              <History aria-hidden="true" className="size-4" />
              Executions
            </button>
          )}
          {canRun && (
            <Button
              variant="secondary"
              onClick={run}
              disabled={saving || startRun.isPending}
            >
              <Play aria-hidden="true" className="mr-1.5 size-4" />
              {startRun.isPending ? 'Starting…' : 'Run'}
            </Button>
          )}
          <Button
            onClick={save}
            disabled={saving || (!dirty && Boolean(savedId))}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div
            ref={viewportRef}
            role="region"
            aria-label="Workflow canvas"
            className={`relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden bg-page select-none ${panning ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{
              backgroundImage:
                'radial-gradient(var(--color-border) 1.2px, transparent 1.2px)',
              backgroundSize: `${GRID * view.z}px ${GRID * view.z}px`,
              backgroundPosition: `${view.x}px ${view.y}px`,
            }}
            {...canvasHandlers}
            onScroll={(e) => {
              e.currentTarget.scrollLeft = 0
              e.currentTarget.scrollTop = 0
            }}
            onClick={(e) => {
              if (consumeDrag()) return
              if (e.target.closest('button, input, textarea, select, a')) return
              if (e.target.closest('[data-node-id]')) return
              setSelectedId(null)
            }}
          >
            <div
              ref={contentRef}
              className="absolute top-0 left-0 size-px will-change-transform"
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
                transformOrigin: '0 0',
              }}
            >
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 overflow-visible"
                width="1"
                height="1"
              >
                {edges.map((edge) => (
                  <g key={edge.id}>
                    <path
                      d={edge.d}
                      fill="none"
                      strokeWidth="2"
                      className={
                        hoverEdge === edge.id
                          ? 'stroke-brand'
                          : 'stroke-fg-muted'
                      }
                    />
                    <path
                      d={edge.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="18"
                      style={{ pointerEvents: 'stroke' }}
                      onPointerEnter={() => showEdge(edge.id)}
                      onPointerLeave={hideEdge}
                    />
                  </g>
                ))}
                {connecting && (
                  <path
                    d={edgeCurve(connecting.start, connecting.end).d}
                    fill="none"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                    className="stroke-brand"
                  />
                )}
              </svg>

              {/* Add a node in the middle of a connection, or delete it */}
              {edges.map((edge) => (
                <div
                  key={edge.id}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 gap-1 focus-within:opacity-100 ${hoverEdge === edge.id ? 'opacity-100' : 'opacity-0'}`}
                  style={{ left: edge.mid.x, top: edge.mid.y }}
                  onPointerEnter={() => showEdge(edge.id)}
                  onPointerLeave={hideEdge}
                >
                  <button
                    type="button"
                    aria-label={`Add a node between ${edge.a.name} and ${edge.b.name}`}
                    title="Add a node here"
                    className={NODE_TOOL}
                    onClick={() => addBetween(edge)}
                  >
                    <Plus aria-hidden="true" className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete connection from ${edge.a.name} to ${edge.b.name}`}
                    title="Delete connection"
                    className={NODE_TOOL}
                    onClick={() => update(removeConnection(draft, edge.id))}
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
              ))}

              {draft.nodes.map((node) => (
                <CanvasNode
                  key={node.id}
                  node={node}
                  ctx={ctx}
                  zoom={view.z}
                  selected={node.id === selectedId}
                  issues={issues.nodes[node.id] ?? []}
                  connectedOutputs={connectedOutputs.get(node.id) ?? NONE}
                  dropTarget={Boolean(
                    connecting &&
                    canConnect(
                      draft,
                      connecting.from,
                      connecting.output,
                      node.id,
                    ),
                  )}
                  onSelect={select}
                  onMove={(id, position) =>
                    update(moveNode(draft, id, position))
                  }
                  onDelete={deleteNode}
                  onDuplicate={duplicate}
                  runStatus={runsOpen ? runStatuses.get(node.id) : undefined}
                  onAddAfter={addAfter}
                  onStartConnect={startConnect}
                />
              ))}

              {!draft.nodes.length && (
                <button
                  type="button"
                  onClick={() => openPicker({ mode: 'trigger' })}
                  className={`absolute flex w-60 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border-control bg-surface/70 px-6 py-8 text-center hover:border-brand hover:text-brand ${FOCUS}`}
                  style={{ left: 0, top: 0 }}
                >
                  <Plus aria-hidden="true" className="size-8" />
                  <span className="text-sm font-semibold">Add first step</span>
                  <span className="text-xs text-fg-muted">
                    Choose the trigger that starts this workflow
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={addFloating}
              className={`absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-lg border border-border-control bg-surface px-3 py-1.5 text-sm font-semibold text-fg-secondary shadow-xs hover:border-brand hover:text-brand ${FOCUS}`}
            >
              <Plus aria-hidden="true" className="size-4" />
              Add node
            </button>

            <div className="absolute bottom-4 left-4 z-10 flex cursor-default items-center gap-1 rounded-lg border border-border bg-surface p-1 shadow-xs">
              <button
                type="button"
                className={TOOL_BUTTON}
                aria-label="Fit to view"
                title="Fit to view"
                onClick={fitView}
              >
                <Maximize2 aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                className={TOOL_BUTTON}
                aria-label="Zoom in"
                disabled={view.z >= ZOOM_MAX}
                onClick={() => zoomBy(ZOOM_FACTOR)}
              >
                <Plus aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                className={TOOL_BUTTON}
                aria-label="Zoom out"
                disabled={view.z <= ZOOM_MIN}
                onClick={() => zoomBy(1 / ZOOM_FACTOR)}
              >
                <Minus aria-hidden="true" className="size-4" />
              </button>
              <span
                aria-live="polite"
                className="w-10 text-center text-[11px] text-fg-muted tabular-nums"
              >
                {Math.round(view.z * 100)}%
              </span>
              <button
                type="button"
                className={TOOL_BUTTON}
                aria-label="Tidy up"
                title="Tidy up: line the nodes up"
                disabled={draft.nodes.length < 2}
                onClick={() => {
                  const next = tidyUp(draft)
                  draftRef.current = next
                  update(next)
                  requestAnimationFrame(fitView)
                }}
              >
                <Network aria-hidden="true" className="size-4 -rotate-90" />
              </button>
            </div>

            <p className="pointer-events-none absolute right-4 bottom-4 hidden text-xs text-fg-muted lg:block">
              Drag nodes to move them · Drag from a ● to connect · Ctrl + scroll
              to zoom
            </p>

            {message && (
              <p
                role={message.tone === 'error' ? 'alert' : 'status'}
                className={`absolute top-4 left-1/2 z-20 flex w-fit max-w-[calc(100%-2rem)] -translate-x-1/2 cursor-default items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-lg ${message.tone === 'error' ? 'border-danger bg-danger-subtle text-danger' : 'border-success bg-success-subtle text-success'}`}
              >
                {message.tone === 'error' ? (
                  <TriangleAlert
                    aria-hidden="true"
                    className="size-5 shrink-0"
                  />
                ) : (
                  <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
                )}
                {message.text}
              </p>
            )}
          </div>
          {canRun && runsOpen && savedId && (
            <RunPanel
              workflowId={savedId}
              selectedRunId={selectedRunId}
              onSelectRun={setSelectedRunId}
              onClose={() => setRunsOpen(false)}
            />
          )}
        </div>

        {panelOpen && (
          <aside
            aria-label="Node panel"
            className="flex w-[24rem] max-w-[85vw] shrink-0 flex-col border-l border-border bg-surface"
          >
            {picker ? (
              <NodePicker
                mode={picker.mode}
                subtitle={picker.subtitle}
                onPick={pick}
                onClose={() => setPicker(null)}
              />
            ) : (
              <NodeSettings
                key={selected.id}
                workflow={draft}
                node={selected}
                projects={projects}
                issues={issues.nodes[selected.id] ?? []}
                onConfig={(config) =>
                  update(updateConfig(draft, selected.id, config))
                }
                onRename={(name) => {
                  const result = renameNode(draft, selected.id, name)
                  if (!result.error) update(result.workflow)
                  return result.error
                }}
                onDuplicate={() => duplicate(selected.id)}
                onDelete={() => deleteNode(selected.id)}
                onClose={() => setSelectedId(null)}
              />
            )}
          </aside>
        )}
      </div>

      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </dialog>
  )
}

export default WorkflowBuilder
