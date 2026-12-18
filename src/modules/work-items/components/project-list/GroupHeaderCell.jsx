import { MoreHorizontal, Plus } from 'lucide-react'
import InlineRenameText from '@/shared/ui/InlineRenameText'
import Menu from '@/shared/ui/Menu'

/**
 * Asana-style List View group header:
 * - Clickable section name for inline rename (Enter/blur saves, Escape cancels)
 * - Task count
 * - Hover/focus-revealed "+" Add task button and "⋯" Section actions menu
 */
function GroupHeaderCell({
  group,
  chipClass,
  canCreateTask,
  canManageSection,
  onRename,
  onAddTask,
  menuItems,
}) {
  const actionReveal =
    'inline-flex size-6 items-center justify-center rounded text-fg-muted opacity-0 transition-opacity hover:bg-surface hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100'

  return (
    <span className="inline-flex items-center gap-1.5">
      <InlineRenameText
        value={group.name}
        canEdit={canManageSection}
        onSave={onRename}
        label={`Rename section ${group.name}`}
        title="Click to rename section"
        displayClassName={`rounded-md px-2 py-0.5 text-xs font-semibold transition ${canManageSection ? 'hover:ring-1 hover:ring-brand/40' : ''} ${chipClass}`}
        inputClassName="w-44 rounded-md border border-brand bg-surface px-2 py-0.5 text-xs font-semibold text-fg focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60"
      />

      <span className="text-xs font-medium text-fg-muted">({group.count})</span>

      {canCreateTask && (
        <button
          type="button"
          data-grid-control=""
          aria-label={`Add task to ${group.name}`}
          title="Add task"
          onClick={(event) => {
            event.stopPropagation()
            onAddTask?.()
          }}
          className={`${actionReveal} hover:text-brand`}
        >
          <Plus className="size-3.5" aria-hidden="true" />
        </button>
      )}

      {menuItems.length > 0 && (
        <Menu
          label={`Section actions for ${group.name}`}
          items={menuItems}
          renderTrigger={(props) => (
            <button
              type="button"
              data-grid-control=""
              aria-label={`Section actions for ${group.name}`}
              title="Section actions"
              {...props}
              onClick={(event) => {
                event.stopPropagation()
                props.onClick?.(event)
              }}
              className={actionReveal}
            >
              <MoreHorizontal className="size-3.5" aria-hidden="true" />
            </button>
          )}
        />
      )}
    </span>
  )
}

export default GroupHeaderCell
