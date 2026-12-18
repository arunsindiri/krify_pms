const HEADING_TAGS = { 1: 'h1', 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' }

/**
 * Reusable, presentation-only empty state for screens, cards, and panels.
 *
 * @param {object} props
 * @param {import('react').ComponentType<{ className?: string }>} [props.icon]
 * @param {import('react').ReactNode} props.title
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} [props.actions]
 * @param {1|2|3|4|5|6} [props.headingLevel]
 * @param {boolean} [props.compact]
 * @param {string} [props.className]
 */
function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  headingLevel = 2,
  compact = false,
  className,
}) {
  const Heading = HEADING_TAGS[headingLevel] ?? 'h2'
  const classes = [
    'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface text-center',
    compact ? 'px-5 py-6' : 'px-6 py-10',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {Icon && (
        <span
          aria-hidden="true"
          className={`mb-3 inline-flex items-center justify-center rounded-full bg-page text-fg-muted ${compact ? 'size-9' : 'size-11'}`}
        >
          <Icon className={compact ? 'size-4' : 'size-5'} />
        </span>
      )}
      <Heading
        className={`font-semibold text-fg ${compact ? 'text-sm' : 'text-base'}`}
      >
        {title}
      </Heading>
      {description && (
        <p className="mt-1 max-w-md text-sm text-fg-muted">{description}</p>
      )}
      {actions && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {actions}
        </div>
      )}
    </div>
  )
}

export default EmptyState
