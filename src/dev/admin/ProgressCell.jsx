/** Percentage with a thin bar (sample-data tables). */
function ProgressCell({ value }) {
  return (
    <span className="flex w-full items-center gap-2">
      <span className="w-9 text-xs font-medium text-fg-secondary">
        {value}%
      </span>
      <span
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
        aria-hidden="true"
      >
        <span
          className="block h-full rounded-full bg-brand"
          style={{ width: `${value}%` }}
        />
      </span>
    </span>
  )
}

export default ProgressCell
