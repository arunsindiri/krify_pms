/**
 * A thin horizontal progress bar. `value` is 0 to 100; `label` is its
 * accessible name. The color is a token class (default brand).
 */
function ProgressBar({ value, label, tone = 'bg-brand', className = '' }) {
  const percent = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={`h-1.5 overflow-hidden rounded-full bg-border ${className}`}
    >
      <div
        className={`h-full rounded-full ${tone}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}

export default ProgressBar
