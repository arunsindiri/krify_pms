// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  buildWorkspaceTree,
  findActiveId,
  revealIds,
  tileClass,
} from '@/app/layouts/workspaceTree'

const space = (id, name, projectCount = 0) => ({ id, name, projectCount })
const loaded = (spaces, extra = {}) => ({
  status: 'success',
  spaces,
  hasMore: false,
  loadingMore: false,
  onMore: () => {},
  onRetry: () => {},
  ...extra,
})
const tree = (over = {}) =>
  buildWorkspaceTree({
    inAdmin: true,
    isAdmin: true,
    spaces: loaded([space('s1', 'Engineering', 3), space('s2', 'Design')]),
    canCreateSpace: true,
    openSpace: () => {},
    ...over,
  })
const byId = (nodes, id) => nodes.find((n) => n.id === id)

describe('buildWorkspaceTree', () => {
  it('gives an Admin Dashboard, Members, Teams, Spaces and All Projects', () => {
    const nodes = tree()
    expect(nodes.map((n) => n.label)).toEqual([
      'Dashboard',
      'Members',
      'Teams',
      'Spaces',
      'All Projects',
    ])
    expect(byId(nodes, 'teams').to).toBe('/admin/teams')
    expect(byId(nodes, 'spaces').to).toBe('/admin/spaces')
    expect(byId(nodes, 'all-projects').to).toBe('/admin/projects')
  })

  it('lists each space with a colored tile, a link to it and its projects as a count', () => {
    const spaces = byId(tree(), 'spaces').children
    const first = spaces[0]
    expect(first).toMatchObject({
      id: 'space:s1',
      label: 'Engineering',
      mark: 'E',
      to: '/admin/spaces/s1',
    })
    expect(first.markClass).toBe(tileClass('s1'))
    expect(first.children.map((c) => c.label)).toEqual([
      '3 projects',
      'Add project',
    ])
    expect(first.children.at(-1)).toMatchObject({
      disabled: true,
      hint: 'Needs a backend API for projects',
    })
    expect(spaces[1].children[0].label).toBe('No projects yet')
  })

  it('shows real projects only when they are supplied (development previews)', () => {
    const projectsOf = (id) =>
      id === 's1' ? [{ id: 'p1', name: 'Billing', to: '/x' }] : undefined
    const first = byId(tree({ projectsOf }), 'spaces').children[0]
    expect(first.children.map((c) => c.label)).toEqual([
      'Billing',
      'Add project',
    ])
  })

  it('shows the Add space action only to someone who may create spaces, in the Admin area', () => {
    expect(byId(tree(), 'spaces').actions).toHaveLength(1)
    expect(byId(tree({ canCreateSpace: false }), 'spaces').actions).toEqual([])
  })

  it('covers loading, error, empty and more', () => {
    const kids = (spaces) => byId(tree({ spaces }), 'spaces').children
    expect(
      kids({ status: 'pending' }).every((n) => n.kind === 'skeleton'),
    ).toBe(true)
    expect(
      kids({ status: 'error', onRetry: () => {} }).map((n) => n.id),
    ).toEqual(['spaces-error', 'spaces-retry'])
    expect(kids(loaded([]))[0].label).toBe('No spaces yet.')
    const more = kids(loaded([space('s1', 'A')], { hasMore: true })).at(-1)
    expect(more).toMatchObject({ id: 'spaces-more', label: 'Show more spaces' })
    expect(
      kids(loaded([space('s1', 'A')], { hasMore: true, loadingMore: true })).at(
        -1,
      ),
    ).toMatchObject({ label: 'Loading…', disabled: true })
  })

  it('gives a Member the workspace: Home, spaces that only expand, and no Admin links', () => {
    const nodes = tree({ inAdmin: false, isAdmin: false })
    expect(nodes.map((n) => n.label)).toEqual([
      'Home',
      'Inbox',
      'My Tasks',
      'Favorites',
      'Spaces',
      'All Projects',
    ])
    // Figma's Inbox, My Tasks and Favorites have no screens yet: unavailable placeholders
    for (const id of ['inbox', 'my-tasks', 'favorites'])
      expect(byId(nodes, id)).toMatchObject({ disabled: true })
    expect(byId(nodes, 'inbox').badge).toBe(4)
    const spaces = byId(nodes, 'spaces')
    expect(spaces.to).toBeUndefined()
    expect(spaces.children[0].to).toBeUndefined()
    expect(spaces.children[0].menu).toBeUndefined()
    expect(byId(nodes, 'all-projects').to).toBe('/')
    expect(byId(nodes, 'home').state).toEqual({ workspaceVisit: true })
  })

  it('lets an Admin in the workspace open a space', () => {
    const nodes = tree({ inAdmin: false })
    expect(byId(nodes, 'spaces').children[0].to).toBe('/admin/spaces/s1')
  })
})

describe('active node and reveal', () => {
  const nodes = tree()
  it('finds the current node, sub-routes included', () => {
    expect(findActiveId(nodes, '/admin')).toBe('dashboard')
    expect(findActiveId(nodes, '/admin/members/u1')).toBe('members')
    expect(findActiveId(nodes, '/admin/spaces')).toBe('spaces')
    expect(findActiveId(nodes, '/admin/spaces/s2')).toBe('space:s2')
    expect(findActiveId(nodes, '/admin/spaces/other')).toBeUndefined()
    expect(findActiveId(nodes, '/admin/projects')).toBe('all-projects')
  })

  it('opens the parents of a direct visit', () => {
    expect(revealIds('/admin/spaces/s2')).toEqual(['spaces', 'space:s2'])
    expect(revealIds('/admin/spaces')).toEqual(['spaces'])
    expect(revealIds('/admin/members')).toEqual([])
  })

  it('keeps a space the same color', () => {
    expect(tileClass('abc')).toBe(tileClass('abc'))
  })
})
