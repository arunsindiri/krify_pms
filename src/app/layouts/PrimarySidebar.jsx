import { Link } from 'react-router'
import krifyLogoMark from '@/shared/assets/krify-logo-mark.svg'

// Primary Sidebar (Phase D.2): the narrow brand-colored icon rail from the
// Figma "PrimaryIconSidebar" (nodes 139:582 and 200:4). Presentational only.
// It owns no navigation state and no destinations: the consumer supplies the
// items, their accessible labels, and which link is current. It is not
// rendered by MainLayout yet, and the parent layout owns its height,
// positioning and visibility. This component only fills the height it is
// given, and scrolls on its own only when that height is shorter than its
// content (about 350 px). scroll-py-1 keeps the 2 px focus ring and its 2 px
// offset inside the scroll area when a focused item is scrolled into view.
//
// Figma shows icons only (no labels, no tooltips), so labels must come from
// the consumer; none are invented here. An item without a destination or a
// working action renders as an explicitly unavailable (disabled) button.

const ITEM_CLASSES =
  'inline-flex size-9 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-inverse'

const INTERACTIVE_CLASSES =
  'text-fg-inverse hover:bg-brand-hover active:bg-brand-active'

const CURRENT_CLASSES = 'bg-surface text-brand'

const UNAVAILABLE_CLASSES = 'cursor-not-allowed text-fg-inverse opacity-60'

/**
 * @typedef {object} PrimarySidebarItem
 * @property {string} id Stable identifier (used for the key and for `activeId`).
 * @property {string} label Accessible name (the item shows an icon only).
 * @property {import('react').ComponentType<{ className?: string, 'aria-hidden'?: string }>} icon Icon component, for example from lucide-react.
 * @property {string} [to] Route path. Renders a link.
 * @property {unknown} [state] Router location state passed with the link.
 * @property {boolean} [end] With `to`: match the path exactly (default true); `false` also matches sub-routes. Read by the parent that computes `activeId`.
 * @property {() => void} [onClick] Action. Renders a button. Ignored when `to` is set.
 * @property {boolean} [disabled] Marks the item unavailable.
 */

function SidebarItem({ item, isCurrent }) {
  const { label, icon: Icon, to, state, onClick, disabled } = item
  const icon = <Icon aria-hidden="true" className="size-5" />

  if (to && !disabled) {
    return (
      <Link
        to={to}
        state={state}
        aria-label={label}
        aria-current={isCurrent ? 'page' : undefined}
        className={`${ITEM_CLASSES} ${isCurrent ? CURRENT_CLASSES : INTERACTIVE_CLASSES}`}
      >
        {icon}
      </Link>
    )
  }

  const isAvailable = Boolean(onClick) && !disabled
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!isAvailable}
      onClick={isAvailable ? onClick : undefined}
      className={`${ITEM_CLASSES} ${isAvailable ? INTERACTIVE_CLASSES : UNAVAILABLE_CLASSES}`}
    >
      {icon}
    </button>
  )
}

function ItemList({ items, activeId, className }) {
  return (
    <ul className={`flex flex-col items-center gap-2 ${className}`}>
      {items.map((item) => (
        <li key={item.id}>
          <SidebarItem
            item={item}
            isCurrent={item.to !== undefined && item.id === activeId}
          />
        </li>
      ))}
    </ul>
  )
}

const DEFAULT_BRAND_MARK = (
  <img src={krifyLogoMark} alt="" className="size-6 object-contain" />
)

/**
 * @param {object} props
 * @param {PrimarySidebarItem[]} [props.items] Main group, shown under the brand mark.
 * @param {PrimarySidebarItem[]} [props.footerItems] Group pinned to the bottom. Not rendered when empty.
 * @param {string} [props.activeId] The `id` of the current link item. Owned by the parent; only items with `to` can be current.
 * @param {string} [props.label] Accessible name of the navigation landmark.
 * @param {import('react').ReactNode} [props.brandMark] Decorative brand mark, shown in a tile at the top.
 */
function PrimarySidebar({
  items = [],
  footerItems = [],
  activeId,
  label = 'Primary',
  brandMark = DEFAULT_BRAND_MARK,
}) {
  return (
    <nav
      aria-label={label}
      className="relative flex w-14 shrink-0 flex-col items-center overflow-y-auto scroll-py-1 bg-brand px-2.5 py-3 font-ui"
    >
      {brandMark && (
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-lg font-bold text-brand shadow-xs"
        >
          {brandMark}
        </span>
      )}
      {items.length > 0 && (
        <ItemList items={items} activeId={activeId} className="mt-5" />
      )}
      {footerItems.length > 0 && (
        <ItemList
          items={footerItems}
          activeId={activeId}
          className="mt-auto pt-5"
        />
      )}
    </nav>
  )
}

export default PrimarySidebar
