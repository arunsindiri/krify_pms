/**
 * One horizontal bar split into colored `segments` (`{ label, value, color }`)
 * over a 0 to `max` axis with tick labels below.
 */
function StackedBar({ segments, max = 100, ticks = 10, label }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const marks = Array.from({ length: ticks + 1 }, (_, i) =>
    Math.round((max / ticks) * i),
  )
  return (
    <figure aria-label={label}>
      <div className="flex h-3 overflow-hidden rounded-sm bg-page">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <div
              key={s.label}
              role="img"
              aria-label={`${s.label}: ${s.value}`}
              style={{
                width: `${(s.value / Math.max(max, total)) * 100}%`,
                background: s.color,
              }}
            />
          ))}
      </div>
      <div
        aria-hidden="true"
        className="mt-2 flex justify-between text-xs text-fg-muted"
      >
        {marks.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </figure>
  )
}

export default StackedBar
