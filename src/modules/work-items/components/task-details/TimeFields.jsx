import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import {
  formatDuration,
  parseDuration,
  startTimer,
  stopTimer,
} from '@/modules/work-items/model/taskTime'

/** Minutes since an ISO time, refreshed every 30 seconds while `since` is set. */
function useElapsed(since) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!since) return undefined
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [since])
  return since ? Math.max(0, (now - new Date(since)) / 60000) : 0
}

/** The estimated time, edited as text ("16h", "1h 30m"). */
export function EstimateField({ details, onChange }) {
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const shown =
    draft ??
    (details.estimateMinutes == null
      ? ''
      : formatDuration(details.estimateMinutes))
  function commit() {
    if (draft === null) return
    const result = parseDuration(draft)
    if (result.error) {
      setError(result.error)
      return
    }
    setError('')
    setDraft(null)
    onChange({ estimateMinutes: result.value })
  }
  return (
    <div>
      <input
        aria-label="Estimated time"
        aria-invalid={Boolean(error)}
        placeholder="e.g. 2h 30m"
        value={shown}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
          if (event.key === 'Escape') {
            setDraft(null)
            setError('')
          }
        }}
        className="min-h-8 w-32 rounded px-1 py-1 font-semibold placeholder:font-normal placeholder:text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
      />
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/** Start and stop the timer; the total is the tracked time plus the running one. */
export function TimeTracker({ details, onChange }) {
  const running = Boolean(details.timerStartedAt)
  const elapsed = useElapsed(details.timerStartedAt)
  const total = details.trackedMinutes + elapsed
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={running ? 'Stop timer' : 'Start timer'}
        onClick={() =>
          onChange(running ? stopTimer(details) : startTimer(details))
        }
        className="inline-flex min-h-8 items-center gap-2 rounded-full pr-2 text-sm hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-page">
          {running ? (
            <Pause className="size-3.5" aria-hidden="true" />
          ) : (
            <Play className="size-3.5" aria-hidden="true" />
          )}
        </span>
        {running ? 'Stop' : 'Start'}
      </button>
      {total > 0 && (
        <span className="text-sm text-fg-muted" aria-live="off">
          {formatDuration(total)} tracked
        </span>
      )}
    </div>
  )
}
