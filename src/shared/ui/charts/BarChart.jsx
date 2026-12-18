/**
 * A vertical bar chart: `bars` are `{ label, value, color }`; the axis runs
 * from 0 to `max` in `ticks` steps with light grid lines. Pure SVG-free
 * markup (flex and percentages) so it scales with its container.
 */
function BarChart({ bars, max = 20, ticks = 4, label }) {
  const steps = Array.from({ length: ticks + 1 }, (_, i) =>
    Math.round((max / ticks) * (ticks - i)),
  )
  return (
    <figure aria-label={label} className="flex gap-3">
      <ol
        aria-hidden="true"
        className="flex h-44 flex-col justify-between pb-0 text-xs text-fg-muted"
      >
        {steps.map((s) => (
          <li key={s} className="-translate-y-1.5 text-right leading-3">
            {s}
          </li>
        ))}
      </ol>
      <div className="min-w-0 flex-1">
        <div className="relative flex h-44 items-end justify-around border-b border-border">
          <div
            aria-hidden="true"
            className="absolute inset-0 flex flex-col justify-between"
          >
            {steps.map((s) => (
              <div key={s} className="border-t border-border/70" />
            ))}
          </div>
          {bars.map((bar) => (
            <div
              key={bar.label}
              className="relative z-10 flex w-14 flex-col items-center justify-end"
              style={{ height: '100%' }}
            >
              <span className="mb-1 text-sm font-semibold text-fg">
                {bar.value}
              </span>
              <div
                role="img"
                aria-label={`${bar.label}: ${bar.value}`}
                className="w-full rounded-t-sm"
                style={{
                  height: `${Math.min(100, (bar.value / max) * 100)}%`,
                  background: bar.color,
                }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-around text-sm text-fg-secondary">
          {bars.map((bar) => (
            <span key={bar.label} className="w-14 text-center leading-4">
              {bar.label}
            </span>
          ))}
        </div>
      </div>
    </figure>
  )
}

export default BarChart
