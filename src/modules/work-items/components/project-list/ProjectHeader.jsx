import { Link } from 'react-router'
import { ChevronDown, Settings2, Star } from 'lucide-react'
import Avatar from '@/shared/ui/Avatar'
import Button from '@/shared/ui/Button'
import InlineRenameText from '@/shared/ui/InlineRenameText'
import Menu from '@/shared/ui/Menu'

/** Breadcrumb with the project name, its menu and favorite star; members and Share on the right. */
function ProjectHeader({
  project,
  menuItems,
  onFavorite,
  onShare,
  onCustomize,
  canRename = false,
  onRename,
}) {
  const members = project.members ?? []
  const spaceLabel = project.spaceName || project.code
  const spaceMark = spaceLabel.trim().slice(0, 2).toUpperCase()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-fg">
        <span
          className="flex size-6 items-center justify-center rounded bg-brand text-xs font-semibold text-fg-inverse"
          aria-hidden="true"
        >
          {spaceMark}
        </span>
        {project.spaceTo ? (
          <Link
            to={project.spaceTo}
            className="text-fg-secondary hover:text-brand hover:underline"
          >
            {spaceLabel}
          </Link>
        ) : (
          <span className="text-fg-secondary">{spaceLabel}</span>
        )}
        <span aria-hidden="true" className="text-fg-muted">
          ›
        </span>
        <h1 className="text-lg font-bold">
          <InlineRenameText
            value={project.name}
            canEdit={Boolean(canRename && onRename)}
            onSave={onRename}
            label="Rename project"
            title="Click to rename project"
            showHoverIcon
            displayClassName="rounded px-1.5 py-0.5 hover:bg-page"
            inputClassName="w-60 rounded-md border border-brand bg-surface px-2 py-0.5 text-lg font-bold text-fg focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60"
          />
        </h1>
        <Menu
          label="Project actions"
          items={menuItems}
          renderTrigger={(props) => (
            <button
              type="button"
              aria-label="Project actions"
              className="rounded p-1 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
              {...props}
            >
              <ChevronDown className="size-4" aria-hidden="true" />
            </button>
          )}
        />
        <button
          type="button"
          aria-label={
            project.favorite ? 'Remove from favorites' : 'Add to favorites'
          }
          aria-pressed={Boolean(project.favorite)}
          onClick={onFavorite}
          className="rounded p-1 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Star
            className={`size-4 ${project.favorite ? 'fill-warning text-warning' : ''}`}
            aria-hidden="true"
          />
        </button>
      </nav>
      <div className="flex items-center gap-3">
        {members.length > 0 && (
          <span
            className="flex items-center"
            aria-label={`${members.length} members`}
          >
            <span className="flex -space-x-1.5">
              {members.slice(0, 2).map((name) => (
                <Avatar
                  key={name}
                  name={name}
                  size="md"
                  className="ring-2 ring-surface"
                />
              ))}
            </span>
            {members.length > 2 && (
              <span className="ml-1.5 text-xs font-medium text-fg-secondary">
                +{members.length - 2}
              </span>
            )}
          </span>
        )}
        <Button onClick={onShare}>Share</Button>
        <Button variant="secondary" className="gap-2" onClick={onCustomize}>
          <Settings2 className="size-4" aria-hidden="true" /> Customize
        </Button>
      </div>
    </div>
  )
}

export default ProjectHeader
