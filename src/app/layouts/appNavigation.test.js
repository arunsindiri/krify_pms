// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildAppNavigation } from '@/app/layouts/appNavigation'

const labels = (items) => items.map((i) => i.label)

describe('buildAppNavigation', () => {
  it('offers a Member Home and Workflow (the unfinished areas are hidden), without Administration', () => {
    const nav = buildAppNavigation({ isAdmin: false, inAdmin: false })
    expect(labels(nav.primaryItems)).toEqual(['Home', 'Workflow'])
    expect(labels(nav.footerItems)).toEqual(['More (coming soon)'])
    expect(nav.sidebarHeading).toBe('Krify PMS')
  })

  it('adds Administration to the rail for an Admin, with Workflow below it, and names the area', () => {
    const outside = buildAppNavigation({ isAdmin: true, inAdmin: false })
    expect(labels(outside.primaryItems)).toEqual([
      'Home',
      'Administration',
      'Workflow',
    ])
    expect(outside.primaryItems.at(-1).to).toBe('/automations')
    const inside = buildAppNavigation({ isAdmin: true, inAdmin: true })
    expect(inside.sidebarHeading).toBe('Administration')
  })

  it('lists Automations and Workflows in the sidebar of the Workflow area', () => {
    const nav = buildAppNavigation({
      isAdmin: false,
      inAdmin: false,
      inWorkflow: true,
    })
    expect(nav.sidebarHeading).toBe('Workflow')
    expect(labels(nav.navItems)).toEqual(['Automations', 'Workflows'])
    expect(nav.navItems.map((i) => i.to)).toEqual([
      '/automations',
      '/workflows',
    ])
    // the rail item stays current on both pages
    expect(nav.primaryItems.at(-1).paths).toEqual([
      '/automations',
      '/workflows',
    ])
  })

  it('marks Home as a deliberate visit so an Admin is not sent back, and honours another mount path', () => {
    const nav = buildAppNavigation({
      isAdmin: true,
      inAdmin: true,
      adminPath: '/x',
    })
    expect(nav.primaryItems[0].state).toEqual({ workspaceVisit: true })
    expect(nav.primaryItems.find((i) => i.id === 'administration').to).toBe(
      '/x',
    )
  })
})
