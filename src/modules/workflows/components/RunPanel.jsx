import { RotateCcw, Square, X } from 'lucide-react'
import {
  describeWorkflowError,
  useCancelRun,
  useDecideStep,
  useRetryRun,
  useWorkflowRun,
  useWorkflowRuns,
} from '@/modules/workflows/data/workflowQueries'
import { formatDateTime, formatRelative } from '@/shared/lib/format/date'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

const STATUS = {
  queued: { label: 'Queued', tone: 'bg-info-subtle text-info' },
  running: { label: 'Running', tone: 'bg-info-subtle text-info' },
  waiting: { label: 'Waiting', tone: 'bg-warning-subtle text-warning' },
  succeeded: { label: 'Succeeded', tone: 'bg-success-subtle text-success' },
  failed: { label: 'Failed', tone: 'bg-danger-subtle text-danger' },
  canceled: { label: 'Canceled', tone: 'bg-page text-fg-muted' },
  skipped: { label: 'Skipped', tone: 'bg-page text-fg-muted' },
}

export function StatusPill({ status }) {
  const s = STATUS[status] ?? { label: status, tone: 'bg-page text-fg-muted' }
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] font-semibold ${s.tone}`}
    >
      {s.label}
    </span>
  )
}

function duration(ms) {
  if (ms === null || ms === undefined) return ''
  if (ms < 1000) return `${ms} ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`
  return `${Math.round(ms / 60000)} min`
}

const runDuration = (run) =>
  run.startedAt && run.finishedAt
    ? new Date(run.finishedAt) - new Date(run.startedAt)
    : null

function Json({ label, value }) {
  if (value === null || value === undefined) return null
  return (
    <details className="mt-1">
      <summary className={`cursor-pointer text-xs text-fg-secondary ${FOCUS}`}>
        {label}
      </summary>
      <pre className="mt-1 max-h-48 overflow-auto rounded-md bg-page p-2 text-[11px] leading-4 text-fg">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  )
}

/** The question of an "Ask for approval" step, and its buttons or answer. */
function Approval({ step, disabled, onDecide }) {
  const { question, approved, decidedBy } = step.output ?? {}
  if (typeof approved === 'boolean')
    return (
      <p className="mt-1 text-sm text-fg-secondary">
        {question} <strong>{approved ? 'Approved' : 'Rejected'}</strong>
        {decidedBy && ` by ${decidedBy}`}
      </p>
    )
  return (
    <div className="mt-2 rounded-md bg-warning-subtle px-3 py-2">
      <p className="text-sm text-fg">{question}</p>
      {step.status === 'waiting' && (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecide(true)}
            className={`h-8 rounded-md bg-brand px-3 text-sm font-semibold text-fg-inverse hover:bg-brand-hover disabled:opacity-60 ${FOCUS}`}
          >
            Approve
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecide(false)}
            className={`h-8 rounded-md border border-border-control bg-surface px-3 text-sm font-semibold text-fg-secondary hover:bg-page disabled:opacity-60 ${FOCUS}`}
          >
            Reject
          </button>
        </div>
      )}
    </div>
  )
}

function RunDetail({ workflowId, runId, onSelectRun }) {
  const runQuery = useWorkflowRun(workflowId, runId)
  const cancel = useCancelRun()
  const retry = useRetryRun()
  const decide = useDecideStep()
  const run = runQuery.data
  if (runQuery.isPending)
    return <p className="p-4 text-sm text-fg-muted">Loading the run…</p>
  if (runQuery.isError)
    return (
      <p role="alert" className="p-4 text-sm text-danger">
        {describeWorkflowError(runQuery.error)}
      </p>
    )
  const actionError = cancel.error ?? retry.error ?? decide.error
  return (
    <div className="min-w-0 flex-1 overflow-auto p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={run.status} />
        <span className="text-sm text-fg-secondary">
          {formatDateTime(run.createdAt)}
          {runDuration(run) !== null && ` · ${duration(runDuration(run))}`}
        </span>
        {run.status === 'waiting' && run.resumeAt && (
          <span className="text-xs text-fg-muted">
            Goes on {formatRelative(run.resumeAt)}
          </span>
        )}
        <span className="ml-auto flex gap-2">
          {(run.status === 'queued' || run.status === 'waiting') && (
            <button
              type="button"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate({ workflowId, runId })}
              className={`inline-flex h-7 items-center gap-1 rounded-md border border-border-control px-2 text-xs font-semibold text-fg-secondary hover:bg-page ${FOCUS}`}
            >
              <Square aria-hidden="true" className="size-3" />
              Cancel run
            </button>
          )}
          {(run.status === 'failed' || run.status === 'canceled') && (
            <button
              type="button"
              disabled={retry.isPending}
              onClick={() =>
                retry.mutate(
                  { workflowId, runId },
                  { onSuccess: (next) => onSelectRun(next.id) },
                )
              }
              className={`inline-flex h-7 items-center gap-1 rounded-md border border-border-control px-2 text-xs font-semibold text-fg-secondary hover:bg-page ${FOCUS}`}
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              Retry
            </button>
          )}
        </span>
      </div>
      {actionError && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {describeWorkflowError(actionError)}
        </p>
      )}
      {run.error && run.status === 'failed' && (
        <p className="mt-2 rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          {run.error}
        </p>
      )}
      <Json label="Trigger data" value={run.triggerData} />

      {run.status === 'queued' && (
        <p className="mt-3 text-sm text-fg-muted">
          Waiting for the worker to pick it up…
        </p>
      )}
      <ol aria-label="Steps" className="mt-3 space-y-2">
        {run.steps.map((step) => (
          <li
            key={step.sequence}
            className="rounded-lg border border-border px-3 py-2"
          >
            <div className="flex items-center gap-2">
              <span className="w-5 text-xs text-fg-muted tabular-nums">
                {step.sequence}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">
                {step.nodeName}
              </span>
              {step.outputBranch && step.outputBranch !== 'main' && (
                <span className="text-xs text-fg-muted">
                  → {step.outputBranch}
                </span>
              )}
              <StatusPill status={step.status} />
            </div>
            {step.error && (
              <p className="mt-1 text-sm text-danger">{step.error}</p>
            )}
            {step.nodeType === 'logic.approval' && (
              <Approval
                step={step}
                disabled={decide.isPending}
                onDecide={(approved) =>
                  decide.mutate({
                    workflowId,
                    runId,
                    sequence: step.sequence,
                    approved,
                  })
                }
              />
            )}
            <Json label="Output" value={step.output} />
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * The runs of a saved workflow (n8n's Executions): the list, and the steps
 * of the selected run with what each node received and sent on.
 */
function RunPanel({ workflowId, selectedRunId, onSelectRun, onClose }) {
  const runsQuery = useWorkflowRuns(workflowId)
  const runs = runsQuery.data ?? []
  return (
    <section
      aria-label="Executions"
      className="flex h-[45%] min-h-56 shrink-0 flex-col border-t border-border bg-surface"
    >
      <header className="flex items-center gap-2 border-b border-border px-3 py-2">
        <h2 className="text-sm font-semibold text-fg">Executions</h2>
        <span className="text-xs text-fg-muted">
          Test runs use sample tasks.
        </span>
        <button
          type="button"
          aria-label="Close executions"
          onClick={onClose}
          className={`ml-auto inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-page hover:text-fg ${FOCUS}`}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </header>
      <div className="flex min-h-0 flex-1">
        <ul
          aria-label="Runs"
          className="w-64 shrink-0 overflow-auto border-r border-border"
        >
          {runsQuery.isPending && (
            <li className="p-3 text-sm text-fg-muted">Loading…</li>
          )}
          {runsQuery.isError && (
            <li role="alert" className="p-3 text-sm text-danger">
              {describeWorkflowError(runsQuery.error)}
            </li>
          )}
          {runsQuery.isSuccess && !runs.length && (
            <li className="p-3 text-sm text-fg-muted">
              No runs yet. Press Run to try the workflow.
            </li>
          )}
          {runs.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                aria-current={run.id === selectedRunId ? 'true' : undefined}
                onClick={() => onSelectRun(run.id)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-page ${run.id === selectedRunId ? 'bg-brand-subtle' : ''} ${FOCUS}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-fg">
                    {formatRelative(run.createdAt)}
                  </span>
                  <span className="block truncate text-xs text-fg-muted">
                    {run.retryOf ? 'Retry · ' : ''}
                    {run.stepCount} step{run.stepCount === 1 ? '' : 's'}
                    {run.durationMs !== null &&
                      ` · ${duration(run.durationMs)}`}
                  </span>
                </span>
                <StatusPill status={run.status} />
              </button>
            </li>
          ))}
        </ul>
        {selectedRunId ? (
          <RunDetail
            key={selectedRunId}
            workflowId={workflowId}
            runId={selectedRunId}
            onSelectRun={onSelectRun}
          />
        ) : (
          <p className="p-4 text-sm text-fg-muted">
            Choose a run to see its steps.
          </p>
        )}
      </div>
    </section>
  )
}

export default RunPanel
