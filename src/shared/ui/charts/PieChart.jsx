const R = 50

/**
 * A pie chart: `slices` are `{ label, value, color }`. Each slice is an SVG
 * path; the accessible name lists them. Labels with percentages are the
 * caller's (see the legend in the screen).
 */
function PieChart({ slices, label }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  let angle = -Math.PI / 2
  const point = (a) => [R + R * Math.cos(a), R + R * Math.sin(a)]
  const description = slices.map((s) => `${s.label} ${s.value}`).join(', ')
  return (
    <svg
      viewBox={`0 0 ${R * 2} ${R * 2}`}
      role="img"
      aria-label={`${label}: ${description}`}
      className="size-full"
    >
      {total > 0 &&
        slices
          .filter((s) => s.value > 0)
          .map((s) => {
            if (s.value === total)
              return <circle key={s.label} cx={R} cy={R} r={R} fill={s.color} />
            const sweep = (s.value / total) * Math.PI * 2
            const [x1, y1] = point(angle)
            const [x2, y2] = point(angle + sweep)
            const path = `M${R},${R} L${x1},${y1} A${R},${R} 0 ${sweep > Math.PI ? 1 : 0} 1 ${x2},${y2} Z`
            angle += sweep
            return (
              <path
                key={s.label}
                d={path}
                fill={s.color}
                stroke="var(--color-surface)"
                strokeWidth="1"
              />
            )
          })}
    </svg>
  )
}

export default PieChart
