const SIZE = 120
const STROKE = 14
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * A donut chart with a centre label. `segments` are `{ label, value, color }`
 * (`color` is a CSS color or token such as `var(--color-success)`); the
 * accessible description lists each segment. Pure SVG, no library.
 */
function DonutChart({ segments, centerValue, centerLabel, label }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  let offset = 0
  const description = segments.map((s) => `${s.label} ${s.value}`).join(', ')
  return (
    <div className="relative size-30 shrink-0">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`${label}: ${description}`}
        className="size-full -rotate-90"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={STROKE}
        />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => {
              const length = (s.value / total) * CIRCUMFERENCE
              const circle = (
                <circle
                  key={s.label}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                  strokeDashoffset={-offset}
                />
              )
              offset += length
              return circle
            })}
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        aria-hidden="true"
      >
        <span className="text-2xl leading-none font-bold text-fg">
          {centerValue}
        </span>
        <span className="mt-1 text-xs text-fg-secondary">{centerLabel}</span>
      </div>
    </div>
  )
}

export default DonutChart
