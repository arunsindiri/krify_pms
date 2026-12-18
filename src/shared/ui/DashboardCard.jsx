import { useId } from 'react'
import { Info, MoreHorizontal } from 'lucide-react'
import Menu from '@/shared/ui/Menu'

/**
 * A dashboard card (Figma Home): a bold title, an optional info mark with a
 * tooltip, an optional action (a link such as "View All") or a "…" menu, and
 * the content. A generic container: what it shows is the caller's.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.info] Tooltip text of the (i) mark.
 * @param {import('react').ReactNode} [props.action] Shown at the right of the title.
 * @param {{ id: string, label: string, onSelect: () => void }[]} [props.menuItems] A "…" menu (when no `action`).
 * @param {import('react').ReactNode} props.children
 * @param {string} [props.className]
 */
function DashboardCard({
  title,
  info,
  action,
  menuItems,
  children,
  className = '',
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={`rounded-2xl border border-border bg-surface p-5 shadow-sm ${className}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2
          id={id}
          className="flex items-center gap-2 text-sm font-semibold text-fg"
        >
          {title}
          {info && (
            <span title={info} className="text-fg-muted">
              <Info className="size-3.5" aria-hidden="true" />
              <span className="sr-only">{info}</span>
            </span>
          )}
        </h2>
        {action ??
          (menuItems?.length > 0 && (
            <Menu
              label={`${title} options`}
              items={menuItems}
              renderTrigger={(props) => (
                <button
                  type="button"
                  aria-label={`${title} options`}
                  className="rounded p-0.5 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
                  {...props}
                >
                  <MoreHorizontal className="size-4" aria-hidden="true" />
                </button>
              )}
            />
          ))}
      </div>
      {children}
    </section>
  )
}

export default DashboardCard
