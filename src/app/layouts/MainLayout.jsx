import { useEffect, useRef, useState } from 'react'
import { House } from 'lucide-react'
import { Outlet, matchPath, useLocation } from 'react-router'
import AppHeader from '@/app/layouts/AppHeader'
import PrimarySidebar from '@/app/layouts/PrimarySidebar'
import SecondarySidebar from '@/app/layouts/SecondarySidebar'
import { ROUTE_PATHS } from '@/app/routes/routePaths'

// Application shell (Phase E). Layout follows the Figma screens: the primary
// rail runs the full height at the left, and the header sits above the
// secondary sidebar and the content in the column to its right.
//
// Ownership:
// - Height: the shell is one dynamic-viewport-height flex layout. The header
//   takes its natural height (it may wrap or grow); the body takes the rest.
// - Scrolling: only <main> scrolls the page content, and the two sidebars
//   scroll internally only when they are too short. There is no document-level
//   scrolling in the shell.
// - Active navigation: derived from the router location, never stored.
// - Navigation disclosure: the only local state, `isNavOpen`.
//
// Scroll containers are positioned (`relative`): an absolutely positioned
// descendant (a visually hidden label, a chart overlay) is clipped and scrolled
// by its nearest positioned ancestor. Without that, it used the shell as its
// containing block, escaped <main>'s overflow, and made the document scroll
// beside <main> (a second scrollbar, and the shell scrolled out of view).
//
// Responsive strategy (provisional engineering defaults, not Figma):
// - 1024 px and wider (lg): primary rail and secondary sidebar are both visible.
// - 768 to 1023 px (md): the rail is visible; the secondary sidebar opens from
//   the header menu button, beside the content.
// - Below 768 px: neither is visible; the menu button opens both in place of
//   the content. The panel is an in-flow disclosure, not a modal, so no focus
//   trap or inert handling is needed. Escape and choosing a link close it.
//
// The header shows its Figma controls (search, notifications, invite, help,
// account) as unavailable until those features exist; no callbacks or data are
// passed.
//
// One shell serves every role and area. The primary rail lists the areas
// (`primaryItems`: Home, and Administration for an Admin); the secondary
// sidebar lists the navigation of the current area (`navItems`). The caller
// decides both, from the route and the user, so the shell knows no roles.

const MAIN_ID = 'main-content'
const NAV_PANEL_ID = 'app-navigation-panel'
const DESKTOP_QUERY = '(min-width: 64rem)'

const HOME_ITEM = {
  id: 'home',
  label: 'Home',
  icon: House,
  to: ROUTE_PATHS.HOME,
}
// The default navigation (the existing home). Another area passes its own.
const DEFAULT_NAV_ITEMS = [HOME_ITEM]

/**
 * @param {object} props
 * @param {{ name: string, role?: string }} [props.user] Signed-in user shown in the header account button.
 * @param {() => void} [props.onAccountClick] Opens the account actions. Both are needed for a working account button.
 * @param {{ id: string, label: string, icon: import('react').ComponentType, to: string, end?: boolean }[]} [props.navItems] Navigation of this area (default: Home). An item is current when its path matches the location; `end: false` also matches sub-routes.
 * @param {{ id: string, label: string, icon: import('react').ComponentType, to: string, state?: unknown, end?: boolean }[]} [props.primaryItems] Areas shown in the blue icon rail (default: the same as `navItems`). An item is current when its path matches the location.
 * @param {{ id: string, label: string, icon: import('react').ComponentType, onClick?: () => void, disabled?: boolean }[]} [props.footerItems] Items pinned to the bottom of the rail.
 * @param {import('react').ReactNode} [props.secondaryNav] The area's own navigation (the NavTree) in place of the plain `navItems` list.
 * @param {string} [props.sidebarHeading] Title row of the labelled sidebar (default "Krify PMS").
 */
function MainLayout({
  user,
  onAccountClick,
  navItems = DEFAULT_NAV_ITEMS,
  primaryItems = navItems,
  footerItems,
  secondaryNav,
  sidebarHeading = 'Krify PMS',
}) {
  const [isNavOpen, setIsNavOpen] = useState(false)
  const shellRef = useRef(null)
  const mainRef = useRef(null)
  const { pathname } = useLocation()
  const currentId = (items) =>
    items.find((item) =>
      // `paths`: an area current on several pages (the Workflow area)
      (item.paths ?? (item.to !== undefined ? [item.to] : [])).some((path) =>
        matchPath({ path, end: item.end ?? true }, pathname),
      ),
    )?.id
  const activeId = currentId(navItems)
  const primaryActiveId = currentId(primaryItems)
  const secondarySections = [{ id: 'main', items: navItems }]

  // The panel only exists below 1024 px, so close it when the viewport grows
  // past that and would otherwise leave it stale-open.
  useEffect(() => {
    const query = window.matchMedia?.(DESKTOP_QUERY)
    if (!query) return undefined
    const handleChange = (event) => {
      if (event.matches) setIsNavOpen(false)
    }
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  const closeNav = () => {
    setIsNavOpen(false)
    shellRef.current.querySelector(`[aria-controls="${NAV_PANEL_ID}"]`).focus()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && isNavOpen) closeNav()
  }

  const handlePanelClick = (event) => {
    if (event.target.closest('a')) closeNav()
  }

  const handleSkipClick = (event) => {
    event.preventDefault()
    mainRef.current.focus()
  }

  return (
    <div
      ref={shellRef}
      onKeyDown={handleKeyDown}
      className="relative flex h-dvh bg-page font-ui text-fg"
    >
      <a
        href={`#${MAIN_ID}`}
        onClick={handleSkipClick}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Skip to main content
      </a>

      <div className="hidden md:flex">
        <PrimarySidebar
          items={primaryItems}
          footerItems={footerItems}
          activeId={primaryActiveId}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          onMenuClick={() => setIsNavOpen((open) => !open)}
          isMenuOpen={isNavOpen}
          menuControlsId={NAV_PANEL_ID}
          showUnavailableControls
          user={user}
          onAccountClick={onAccountClick}
        />
        <div className="flex min-h-0 flex-1">
          <div
            id={NAV_PANEL_ID}
            onClick={handlePanelClick}
            className={`${isNavOpen ? 'flex max-md:w-full' : 'hidden'} lg:flex`}
          >
            {isNavOpen && (
              <div className="flex md:hidden">
                <PrimarySidebar
                  items={primaryItems}
                  footerItems={footerItems}
                  activeId={primaryActiveId}
                />
              </div>
            )}
            <SecondarySidebar
              heading={sidebarHeading}
              sections={secondaryNav ? [] : secondarySections}
              activeId={activeId}
            >
              {secondaryNav}
            </SecondarySidebar>
          </div>
          <main
            id={MAIN_ID}
            ref={mainRef}
            tabIndex={-1}
            className={`relative min-w-0 flex-1 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${isNavOpen ? 'max-md:hidden' : ''}`}
          >
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}

export default MainLayout
