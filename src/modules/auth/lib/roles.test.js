// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  ADMIN_ROLE_NAMES,
  getHomePath,
  getRoleLabel,
  isAdmin,
  resolveLandingPath,
} from './roles'

const admin = {
  organisationRole: { id: 'r1', name: 'Org Admin' },
  permissions: [],
}
const member = {
  organisationRole: { id: 'r2', name: 'Member' },
  permissions: [],
}
const none = { organisationRole: null, permissions: [] }

describe('roles (backend access catalogue)', () => {
  it('names only the backend Org Admin role as admin', () => {
    expect(ADMIN_ROLE_NAMES).toEqual(['Org Admin'])
    expect(isAdmin(admin)).toBe(true)
    for (const me of [
      member,
      none,
      undefined,
      null,
      { organisationRole: { name: 'Super Admin' } },
      { organisationRole: { name: 'org admin' } },
    ]) {
      expect(isAdmin(me)).toBe(false)
    }
  })

  it('shows the role exactly as the backend reports it', () => {
    expect(getRoleLabel(admin)).toBe('Org Admin')
    expect(getRoleLabel(none)).toBeNull()
    expect(getRoleLabel(undefined)).toBeNull()
  })

  it('sends admins to the admin area and everyone else to the existing home', () => {
    expect(getHomePath(admin)).toBe('/admin')
    expect(getHomePath(member)).toBe('/')
    expect(getHomePath(none, { homePath: '/start' })).toBe('/start')
  })

  it('resolves the landing path after sign-in', () => {
    expect(resolveLandingPath(admin, undefined)).toBe('/admin')
    expect(resolveLandingPath(admin, '/')).toBe('/admin')
    expect(resolveLandingPath(member, '/')).toBe('/')
    expect(resolveLandingPath(admin, '/admin/members')).toBe('/admin/members')
    expect(resolveLandingPath(admin, '/projects?x=1')).toBe('/projects?x=1')
    // a non-admin is never sent to an admin path
    expect(resolveLandingPath(member, '/admin')).toBe('/')
    expect(resolveLandingPath(member, '/admin/spaces')).toBe('/')
    expect(resolveLandingPath(member, '/administrator')).toBe('/administrator')
    // only same-app paths are followed
    expect(resolveLandingPath(admin, 'https://evil.example')).toBe('/admin')
    expect(resolveLandingPath(admin, '//evil.example')).toBe('/admin')
    expect(resolveLandingPath(member, 'projects')).toBe('/')
  })

  it('rejects destinations a browser could read as another origin', () => {
    for (const from of [
      '/\\evil.example',
      '/a\\b',
      '/ spaced',
      '/tab\there',
      '/\nline',
    ]) {
      expect(resolveLandingPath(admin, from)).toBe('/admin')
    }
  })
})
