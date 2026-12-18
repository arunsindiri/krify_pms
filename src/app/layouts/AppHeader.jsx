import {
  Bell,
  CircleHelp,
  CircleUserRound,
  Menu,
  Search,
  UserPlus,
} from 'lucide-react'

// Application header. Presentational only: it owns no data, state or
// navigation. A control is FUNCTIONAL only when the page that uses it passes
// the matching callback (and, for the account button, a user).
//
// Visibility is separate from availability: with `showUnavailableControls`,
// each control that has no implementation still appears, as an explicitly
// unavailable (native `disabled`) control, so the Figma structure is visible
// without anything pretending to work. An unavailable control shows no data
// (no unread dot, no user name, initials or avatar) and has no handler.
//
// Structure follows the Figma "MainHeader" (node 139:1184): brand, a divider
// and a tagline on the left, a search field in the middle, and notification,
// invite, help and account controls on the right. Inter is applied here with
// font-ui only; it is not applied globally.

const ICON_BUTTON_CLASSES =
  'relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

const AVAILABLE_CLASSES = 'hover:bg-page active:bg-brand-subtle'

// Same unavailable treatment as the sidebars' disabled items.
const UNAVAILABLE_CLASSES = 'cursor-not-allowed opacity-60'

const SEARCH_FIELD_CLASSES =
  'h-9 w-full rounded-lg border bg-surface pr-3 pl-9 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

function getInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

// A header icon button: functional with `onClick`; otherwise an unavailable
// (disabled) button when `showUnavailable` is set; otherwise not rendered.
function IconAction({
  icon: Icon,
  label,
  onClick,
  showUnavailable,
  hasDot = false,
}) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={`${ICON_BUTTON_CLASSES} ${AVAILABLE_CLASSES}`}
      >
        <Icon aria-hidden="true" className="size-5" />
        {hasDot && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand ring-2 ring-surface"
          />
        )}
      </button>
    )
  }
  if (!showUnavailable) return null
  return (
    <button
      type="button"
      disabled
      aria-label={`${label}, not available yet`}
      className={`${ICON_BUTTON_CLASSES} ${UNAVAILABLE_CLASSES}`}
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  )
}

/**
 * @param {object} props
 * @param {() => void} [props.onMenuClick] Renders the navigation menu button (shown below 1024 px only). Toggles the shell's navigation panel.
 * @param {boolean} [props.isMenuOpen] Sets the menu button's `aria-expanded`.
 * @param {string} [props.menuControlsId] Sets the menu button's `aria-controls` (the id of the navigation panel).
 * @param {boolean} [props.showUnavailableControls] Shows every control that has no implementation as an unavailable (disabled) control instead of leaving it out. Controls with a callback stay functional.
 * @param {string} [props.brandName] Product name shown at the start.
 * @param {string} [props.tagline] Smaller text after the divider (large screens only).
 * @param {(query: string) => void} [props.onSearch] Called with the trimmed query on submit. Makes the search field functional.
 * @param {string} [props.searchLabel] Accessible name of the search field.
 * @param {string} [props.searchPlaceholder] Placeholder of the search field.
 * @param {() => void} [props.onNotificationsClick] Makes the notifications button functional.
 * @param {boolean} [props.hasUnreadNotifications] Shows the unread dot and adds "unread" to the functional button's name.
 * @param {() => void} [props.onInviteClick] Makes the invite-member button functional.
 * @param {() => void} [props.onHelpClick] Makes the help button functional.
 * @param {{ name: string, role?: string, avatarUrl?: string }} [props.user] Signed-in user. Required, with onAccountClick, for a functional account button. `role` is shown under the name (from the backend, never invented).
 * @param {() => void} [props.onAccountClick] Called when the account button is activated.
 */
function AppHeader({
  onMenuClick,
  isMenuOpen = false,
  menuControlsId,
  showUnavailableControls = false,
  brandName = 'Krify PMS',
  tagline = 'Project management system',
  onSearch,
  searchLabel = 'Search',
  searchPlaceholder = 'Search projects, tasks, people...',
  onNotificationsClick,
  hasUnreadNotifications = false,
  onInviteClick,
  onHelpClick,
  user,
  onAccountClick,
}) {
  const handleSearchSubmit = (event) => {
    event.preventDefault()
    const query = new FormData(event.currentTarget).get('q')
    onSearch(String(query).trim())
  }

  const hasAccount = Boolean(user && onAccountClick)

  return (
    <header className="border-b border-border bg-surface font-ui">
      <div className="mx-auto flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 md:grid md:grid-cols-[minmax(max-content,1fr)_minmax(0,36rem)_minmax(max-content,1fr)] md:flex-nowrap md:py-0">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              aria-label="Navigation menu"
              aria-expanded={isMenuOpen}
              aria-controls={menuControlsId}
              className={`${ICON_BUTTON_CLASSES} ${AVAILABLE_CLASSES} lg:hidden`}
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
          )}
          <span className="max-w-64 truncate text-base font-bold tracking-tight text-fg">
            {brandName}
          </span>
          {tagline && (
            <>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-border xl:block"
              />
              <span className="hidden truncate text-xs font-medium tracking-wide text-fg-muted uppercase xl:block">
                {tagline}
              </span>
            </>
          )}
        </div>

        {onSearch && (
          <form
            role="search"
            onSubmit={handleSearchSubmit}
            className="relative order-last w-full md:order-none md:w-auto"
          >
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
            />
            <input
              type="search"
              name="q"
              aria-label={searchLabel}
              placeholder={searchPlaceholder}
              className={`${SEARCH_FIELD_CLASSES} border-border-control`}
            />
          </form>
        )}
        {!onSearch && showUnavailableControls && (
          // Not a search landmark: an unusable landmark would only add noise.
          <div className="relative order-last w-full md:order-none md:w-auto">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
            />
            <input
              type="search"
              disabled
              aria-label={`${searchLabel}, not available yet`}
              placeholder={searchPlaceholder}
              className={`${SEARCH_FIELD_CLASSES} cursor-not-allowed border-border bg-surface-disabled`}
            />
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center justify-end gap-1 md:ml-0">
          <IconAction
            icon={Bell}
            label={
              hasUnreadNotifications ? 'Notifications, unread' : 'Notifications'
            }
            onClick={onNotificationsClick}
            showUnavailable={showUnavailableControls}
            hasDot={hasUnreadNotifications}
          />
          <IconAction
            icon={UserPlus}
            label="Invite member"
            onClick={onInviteClick}
            showUnavailable={showUnavailableControls}
          />
          <IconAction
            icon={CircleHelp}
            label="Help"
            onClick={onHelpClick}
            showUnavailable={showUnavailableControls}
          />
          {hasAccount && (
            <button
              type="button"
              onClick={onAccountClick}
              aria-label={
                user.role
                  ? `Account: ${user.name}, ${user.role}`
                  : `Account: ${user.name}`
              }
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="size-8 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex size-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-fg-inverse"
                >
                  {getInitials(user.name)}
                </span>
              )}
              <span
                aria-hidden="true"
                className="hidden max-w-40 text-left leading-tight md:block"
              >
                <span className="block truncate text-sm font-semibold text-fg">
                  {user.name}
                </span>
                {user.role && (
                  <span className="block truncate text-xs text-fg-muted">
                    {user.role}
                  </span>
                )}
              </span>
            </button>
          )}
          {!hasAccount && showUnavailableControls && (
            <IconAction
              icon={CircleUserRound}
              label="Account"
              showUnavailable
            />
          )}
        </div>
      </div>
    </header>
  )
}

export default AppHeader
