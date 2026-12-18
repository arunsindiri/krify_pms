import Spinner from '@/shared/ui/Spinner'

const TONES = {
  brand: 'bg-brand-subtle text-brand',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  neutral: 'bg-page text-fg-secondary',
}

/**
 * A summary figure with an icon tile. Give it `query` (a TanStack query whose
 * data is { count, capped }) for a loading, error-with-retry and ready state,
 * or a plain `value`.
 */
function StatCard({ label, icon: Icon, tone = 'brand', query, value, hint }) {
  let content
  if (query?.isPending) {
    content = <Spinner size="sm" label={`Loading ${label}`} />
  } else if (query?.isError) {
    content = (
      <button
        type="button"
        className="text-sm font-medium text-brand underline"
        onClick={() => query.refetch()}
      >
        Could not load. Retry
      </button>
    )
  } else {
    const shown = query
      ? `${query.data.count}${query.data.capped ? '+' : ''}`
      : value
    content = <span className="text-2xl font-bold text-fg">{shown}</span>
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm">
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}
        aria-hidden="true"
      >
        {Icon && <Icon className="size-5" />}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm text-fg-muted">{label}</p>
        <div className="min-h-8" aria-live="polite">
          {content}
        </div>
        {hint && <p className="text-xs text-fg-muted">{hint}</p>}
      </div>
    </div>
  )
}

export default StatCard
