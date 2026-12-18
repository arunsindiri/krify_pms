import { useId } from 'react'

/** A titled card: the building block of every Admin screen. */
function SectionCard({
  title,
  description,
  action,
  sample,
  children,
  className,
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={`rounded-xl border border-border bg-surface p-4 shadow-sm ${className ?? ''}`}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={id} className="text-base font-semibold text-fg">
            {title}
          </h2>
          {description && (
            <p className="text-sm text-fg-muted">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {sample && (
            <span className="rounded-full border border-warning/25 bg-warning-subtle px-2 py-0.5 text-xs font-medium text-warning">
              Sample data
            </span>
          )}
          {action}
        </div>
      </div>
      {children}
    </section>
  )
}

export default SectionCard
