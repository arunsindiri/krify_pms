import { Link } from 'react-router'
import {
  ChevronDown,
  ChevronUp,
  Link2,
  MoreHorizontal,
  Share2,
  X,
} from 'lucide-react'
import Menu from '@/shared/ui/Menu'

const ICON_BUTTON =
  'rounded-lg p-2 text-fg-secondary hover:bg-page disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-focus'

/**
 * The dialog's top bar (Figma "ModalHeader"): previous and next task, a
 * divider, the breadcrumb (project tile and code, then the project; parents of
 * a subtask follow, each opening that task); on the right a compact preview
 * indicator (click for the full note), Share, copy link, the task actions menu,
 * a divider and close.
 */
function DetailsHeader({
  project,
  parents,
  titleFieldId,
  menuItems,
  preview,
  prev,
  next,
  onOpen,
  onShare,
  onCopyLink,
  onClose,
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex items-center">
          <button
            type="button"
            aria-label="Previous task"
            disabled={!prev}
            onClick={() => prev && onOpen(prev.id)}
            className={ICON_BUTTON}
          >
            <ChevronUp className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next task"
            disabled={!next}
            onClick={() => next && onOpen(next.id)}
            className={ICON_BUTTON}
          >
            <ChevronDown className="size-4" aria-hidden="true" />
          </button>
        </span>
        <span aria-hidden="true" className="h-4 w-px bg-border" />
        <nav aria-label="Task breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-2 overflow-hidden text-sm text-fg-secondary">
            <li className="flex shrink-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded bg-emerald-600 text-xs font-semibold text-fg-inverse"
              >
                {(project.spaceName || project.code)
                  .trim()
                  .slice(0, 1)
                  .toUpperCase()}
              </span>
              {project.spaceTo ? (
                <Link
                  to={project.spaceTo}
                  onClick={onClose}
                  className="hover:text-brand hover:underline"
                >
                  {project.spaceName || project.code}
                </Link>
              ) : (
                <span>{project.spaceName || project.code}</span>
              )}
            </li>
            <li className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true">/</span>
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-brand"
              />
              <span className="truncate font-semibold text-fg">
                {project.name}
              </span>
            </li>
            {parents.map((parent) => (
              <li key={parent.id} className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => onOpen(parent.id)}
                  className="truncate rounded hover:underline focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {String(parent.values[titleFieldId] ?? '')}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {preview && (
          <button
            type="button"
            aria-expanded={preview.open}
            aria-controls="task-preview-note"
            onClick={preview.onToggle}
            className="mr-1 rounded-full border border-warning/30 bg-warning-subtle px-2 py-0.5 text-xs font-medium text-warning focus-visible:outline-2 focus-visible:outline-focus"
          >
            Preview · not saved
          </button>
        )}
        <button
          type="button"
          onClick={onShare}
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Share2 className="size-4" aria-hidden="true" />
          Share
        </button>
        <button
          type="button"
          aria-label="Copy link"
          onClick={onCopyLink}
          className={ICON_BUTTON}
        >
          <Link2 className="size-4" aria-hidden="true" />
        </button>
        <Menu
          label="Task actions"
          items={menuItems}
          renderTrigger={(props) => (
            <button
              type="button"
              aria-label="Task actions"
              className={ICON_BUTTON}
              {...props}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          )}
        />
        <span aria-hidden="true" className="mx-2 h-4 w-px bg-border" />
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className={ICON_BUTTON}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}

export default DetailsHeader
