/**
 * A static, user-safe message block for permission and backend-dependency
 * states. (Errors with retry use the shared ErrorState.)
 */
function StatePanel({ title, children, role }) {
  return (
    <section
      role={role}
      className="rounded-lg border border-dashed border-border bg-surface p-6"
    >
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      <div className="mt-2 space-y-2 text-sm text-fg-muted">{children}</div>
    </section>
  )
}

export default StatePanel
