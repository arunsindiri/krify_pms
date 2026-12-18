import { describe, expect, it } from 'vitest'
import { buildAdminNav } from '@/modules/admin'

describe('admin navigation', () => {
  it('has Dashboard, Members, Teams, Spaces and Projects in that order, with icons', () => {
    const items = buildAdminNav()
    expect(items.map((i) => i.label)).toEqual([
      'Dashboard',
      'Members',
      'Teams',
      'Spaces',
      'Projects',
    ])
    expect(
      items.every(
        (i) => typeof i.icon === 'object' || typeof i.icon === 'function',
      ),
    ).toBe(true)
    expect(items.map((i) => i.to)).toEqual([
      '/admin',
      '/admin/members',
      '/admin/teams',
      '/admin/spaces',
      '/admin/projects',
    ])
  })

  it('matches the dashboard exactly and the others with their sub-routes', () => {
    const [dashboard, ...others] = buildAdminNav()
    expect(dashboard.end).toBe(true)
    expect(others.every((i) => i.end === false)).toBe(true)
  })

  it('can be based elsewhere (the development preview)', () => {
    expect(buildAdminNav('/__preview/admin')[1].to).toBe(
      '/__preview/admin/members',
    )
  })
})
