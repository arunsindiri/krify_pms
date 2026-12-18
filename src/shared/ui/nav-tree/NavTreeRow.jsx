import { ChevronRight, MoreHorizontal } from 'lucide-react'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus'
const ICON_BUTTON = `inline-flex size-6 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-brand disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`

function Mark({ node }) {
  if (node.mark) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex size-5 shrink-0 items-center justify-center rounded text-xs font-semibold text-fg-inverse ${node.markClass ?? 'bg-brand'}`}
      >
        {node.mark}
      </span>
    )
  }
  const Icon = node.icon
  return Icon ? <Icon aria-hidden="true" className="size-4 shrink-0" /> : null
}

/**
 * One row of the tree: a chevron (expand or collapse), the name (a link, a
 * button or a plain toggle) and, on hover or focus, the node's actions and a
 * More menu. Presentational; see NavTree for the contract.
 */
function NavTreeRow({
  node,
  level,
  parentId,
  isOpen,
  isActive,
  isTabStop,
  linkComponent: LinkComponent,
  onToggle,
  onFocusItem,
  onOpenMenu,
}) {
  const hasChildren = Boolean(node.children) || node.expandable
  const actions = node.actions ?? []
  const hasMenu = (node.menu?.length ?? 0) > 0
  const slots = actions.length + (hasMenu ? 1 : 0)
  const treeItemProps = {
    role: 'treeitem',
    'aria-level': level,
    'aria-expanded': hasChildren ? isOpen : undefined,
    'aria-current': isActive ? 'page' : undefined,
    'aria-disabled': node.disabled || undefined,
    'data-node-id': node.id,
    'data-parent-id': parentId ?? undefined,
    tabIndex: isTabStop ? 0 : -1,
    title: node.hint ?? node.label,
    onFocus: () => onFocusItem(node.id),
  }
  const padding = slots ? (slots === 1 ? 'pr-8' : 'pr-14') : 'pr-2'
  const base = `flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-lg py-1 pl-1.5 text-left text-sm font-medium ${padding} ${FOCUS}`
  const tone = node.disabled
    ? 'cursor-not-allowed text-fg-muted'
    : isActive
      ? 'bg-brand-subtle text-brand'
      : 'text-fg-secondary hover:bg-page'
  const content = (
    <>
      <Mark node={node} />
      <span className="min-w-0 flex-1 truncate">{node.label}</span>
      {node.badge != null && (
        <span className="shrink-0 text-xs font-normal text-fg-muted">
          {node.badge}
        </span>
      )}
    </>
  )

  let main
  if (node.to && !node.disabled) {
    main = (
      <LinkComponent
        to={node.to}
        state={node.state}
        className={`${base} ${tone}`}
        {...treeItemProps}
      >
        {content}
      </LinkComponent>
    )
  } else if (node.onSelect && !node.disabled) {
    main = (
      <button
        type="button"
        onClick={node.onSelect}
        className={`${base} ${tone}`}
        {...treeItemProps}
      >
        {content}
      </button>
    )
  } else {
    // a group heading (toggles) or an unavailable entry (does nothing)
    main = (
      <div
        onClick={
          hasChildren && !node.disabled ? () => onToggle(node.id) : undefined
        }
        className={`${base} ${tone} ${hasChildren && !node.disabled ? 'cursor-pointer' : ''}`}
        {...treeItemProps}
      >
        {content}
      </div>
    )
  }

  return (
    <div className="group/node relative flex items-center">
      {hasChildren ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${node.label}`}
          aria-expanded={isOpen}
          onClick={() => onToggle(node.id)}
          className={`inline-flex size-5 shrink-0 items-center justify-center rounded text-fg-muted hover:bg-page ${FOCUS}`}
        >
          <ChevronRight
            aria-hidden="true"
            className={`size-3.5 transition-transform duration-150 motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`}
          />
        </button>
      ) : (
        <span aria-hidden="true" className="inline-block size-5 shrink-0" />
      )}
      {main}
      {slots > 0 && (
        <span className="absolute top-1/2 right-1 flex -translate-y-1/2 gap-0.5 opacity-0 transition-opacity duration-100 group-focus-within/node:opacity-100 group-hover/node:opacity-100 motion-reduce:transition-none">
          {actions.map((action) => {
            const Icon = action.icon
            const props = {
              'aria-label': action.label,
              title: action.hint ?? action.label,
              tabIndex: isTabStop ? 0 : -1,
              className: ICON_BUTTON,
            }
            const icon = <Icon aria-hidden="true" className="size-4" />
            if (action.to && !action.disabled) {
              return (
                <LinkComponent key={action.id} to={action.to} {...props}>
                  {icon}
                </LinkComponent>
              )
            }
            return (
              <button
                key={action.id}
                type="button"
                disabled={action.disabled || !action.onSelect}
                onClick={action.onSelect}
                {...props}
              >
                {icon}
              </button>
            )
          })}
          {hasMenu && (
            <button
              type="button"
              data-more=""
              aria-label={`More actions for ${node.label}`}
              aria-haspopup="menu"
              tabIndex={isTabStop ? 0 : -1}
              onClick={(event) => onOpenMenu(node, event.currentTarget)}
              className={ICON_BUTTON}
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </button>
          )}
        </span>
      )}
    </div>
  )
}

export default NavTreeRow
