import { Plus } from 'lucide-react'
import { Link } from 'react-router'

// Secondary Sidebar (Phase D.3): the contextual navigation column from the
// Figma "SecondaryWorkspaceSidebar" (nodes 132:683 and 200:24). Presentational
// only: the consumer supplies the headings, items, destinations, actions and
// which link is current. It is not rendered by MainLayout yet, and the parent
// layout owns its height, positioning and visibility. The heading stays in
// place; the navigation area below it scrolls on its own only when the height
// it is given is too short, and scroll-py-1 keeps the focus ring visible when
// a focused item is scrolled into view.
//
// The approved product direction removes the standalone Inbox, so there is no
// Inbox row (Figma still draws one). There is no expand or collapse control
// because Figma shows none: space children are always listed.

const ROW_CLASSES =
  'flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

// Row heights from the 1:1 Figma frame (200:24): 36 px items, 32 px space row
// (it has the 20 px tile), 28 px nested rows. They are minimums, so long text
// wraps and the row grows.
const ROW_SIZE_CLASSES = 'min-h-9 py-1.5'
const SPACE_ROW_SIZE_CLASSES = 'min-h-8 py-1'
const NESTED_ROW_SIZE_CLASSES = 'min-h-7 py-1'

const INTERACTIVE_CLASSES =
  'text-fg-secondary hover:bg-page active:bg-brand-subtle'

const CURRENT_CLASSES = 'bg-brand-subtle text-brand'

const UNAVAILABLE_CLASSES = 'cursor-not-allowed text-fg-muted'

const ACTION_CLASSES =
  'absolute top-1/2 right-1.5 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-fg-secondary hover:bg-page active:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/**
 * @typedef {object} SecondarySidebarAction
 * @property {string} label Accessible name (the button shows a plus icon only).
 * @property {() => void} onClick Called when activated. Without it the action is not rendered.
 */

/**
 * @typedef {object} SecondarySidebarItem
 * @property {string} id Stable identifier (key and `activeId`).
 * @property {string} label Visible text. Long text wraps.
 * @property {import('react').ComponentType<{ className?: string, 'aria-hidden'?: string }>} [icon] Icon component, for example from lucide-react.
 * @property {string} [mark] Short text shown in a brand-colored tile instead of an icon (the space initial).
 * @property {string} [to] Route path. Renders a link.
 * @property {unknown} [state] Router location state passed with the link.
 * @property {() => void} [onClick] UI action. Renders a button. Ignored when `to` is set.
 * @property {boolean} [disabled] Marks the item unavailable.
 * @property {SecondarySidebarAction} [action] Plus button at the end of the row. It is a separate control, independent of this row's `to`, `onClick` and `disabled`: `disabled` blocks only the row. Omit `action` to make it unavailable.
 * @property {SecondarySidebarItem[]} [children] One nested level (the projects of a space). Children of children are ignored.
 */

function RowContent({ item }) {
  const { icon: Icon, mark, label } = item
  return (
    <>
      {mark && (
        <span
          aria-hidden="true"
          className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-brand text-xs font-semibold text-fg-inverse"
        >
          {mark}
        </span>
      )}
      {!mark && Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
      <span className="min-w-0">{label}</span>
    </>
  )
}

function Row({ item, activeId, nested = false }) {
  const { to, state, onClick, disabled, action, children } = item
  const hasAction = Boolean(action?.onClick)
  const size = nested
    ? NESTED_ROW_SIZE_CLASSES
    : item.mark
      ? SPACE_ROW_SIZE_CLASSES
      : ROW_SIZE_CLASSES
  const base = `${ROW_CLASSES} ${size} ${hasAction ? 'pr-9' : ''}`

  let control
  if (to && !disabled) {
    const isCurrent = item.id === activeId
    control = (
      <Link
        to={to}
        state={state}
        aria-current={isCurrent ? 'page' : undefined}
        className={`${base} ${isCurrent ? CURRENT_CLASSES : INTERACTIVE_CLASSES}`}
      >
        <RowContent item={item} />
      </Link>
    )
  } else {
    const isAvailable = Boolean(onClick) && !disabled
    control = (
      <button
        type="button"
        disabled={!isAvailable}
        onClick={isAvailable ? onClick : undefined}
        className={`${base} ${isAvailable ? INTERACTIVE_CLASSES : UNAVAILABLE_CLASSES}`}
      >
        <RowContent item={item} />
      </button>
    )
  }

  return (
    <li>
      <div className="relative">
        {control}
        {hasAction && (
          <button
            type="button"
            aria-label={action.label}
            onClick={action.onClick}
            className={ACTION_CLASSES}
          >
            <Plus aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {!nested && children?.length > 0 && (
        <ul className="mt-1 ml-4 flex flex-col gap-1 border-l border-border pl-0.75">
          {children.map((child) => (
            <Row key={child.id} item={child} activeId={activeId} nested />
          ))}
        </ul>
      )}
    </li>
  )
}

function Section({ section, activeId, isFirst }) {
  const { id, heading, action, items = [] } = section
  const headingId = `secondary-sidebar-${id}`
  const hasAction = Boolean(action?.onClick)

  return (
    <div className={isFirst ? '' : 'mt-3 border-t border-border pt-3'}>
      {heading && (
        <div className="relative">
          <h3
            id={headingId}
            className={`min-h-9 py-2.5 pl-2.5 text-xs font-semibold tracking-wide break-words text-fg-muted uppercase ${hasAction ? 'pr-9' : 'pr-2.5'}`}
          >
            {heading}
          </h3>
          {hasAction && (
            <button
              type="button"
              aria-label={action.label}
              onClick={action.onClick}
              className={ACTION_CLASSES}
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      )}
      {items.length > 0 && (
        <ul
          aria-labelledby={heading ? headingId : undefined}
          className="flex flex-col gap-1"
        >
          {items.map((item) => (
            <Row key={item.id} item={item} activeId={activeId} />
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * @param {object} props
 * @param {string} [props.label] Accessible name of the navigation landmark (distinct from the primary sidebar's).
 * @param {string} [props.heading] Title row at the top (for example the workspace name). Rendered as an h2.
 * @param {SecondarySidebarAction} [props.headingAction] Plus button in the title row.
 * @param {{ id: string, heading?: string, action?: SecondarySidebarAction, items?: SecondarySidebarItem[] }[]} [props.sections] Groups, separated by a divider. A heading is optional.
 * @param {string} [props.activeId] The `id` of the current link item (top level or nested). Owned by the parent.
 * @param {import('react').ReactNode} [props.children] Replaces `sections` with the caller's own navigation (for example the NavTree), in the same scrolling area.
 */
function SecondarySidebar({
  label = 'Secondary',
  heading,
  headingAction,
  sections = [],
  activeId,
  children,
}) {
  const hasHeadingAction = Boolean(headingAction?.onClick)

  return (
    <nav
      aria-label={label}
      className="flex w-60 min-w-0 shrink flex-col border-r border-border bg-surface font-ui"
    >
      {heading && (
        <div className="relative shrink-0">
          <h2
            className={`flex min-h-14 items-center border-b border-border py-2 pl-4 text-base font-semibold break-words text-fg ${hasHeadingAction ? 'pr-12' : 'pr-4'}`}
          >
            {heading}
          </h2>
          {hasHeadingAction && (
            <button
              type="button"
              aria-label={headingAction.label}
              onClick={headingAction.onClick}
              className={`${ACTION_CLASSES} right-3`}
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      )}
      {(children || sections.length > 0) && (
        <div className="relative min-h-0 flex-1 overflow-y-auto scroll-py-1 px-3 py-3">
          {children}
          {sections.map((section, index) => (
            <Section
              key={section.id}
              section={section}
              activeId={activeId}
              isFirst={index === 0}
            />
          ))}
        </div>
      )}
    </nav>
  )
}

export default SecondarySidebar
