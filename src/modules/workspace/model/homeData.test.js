// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { filterProjects, greetingFor, isHomeEmpty, percentOf } from './homeData'

const projects = [
  { id: 'a', status: 'on-time', priority: 'medium' },
  { id: 'b', status: 'at-risk', priority: 'high' },
  { id: 'c', status: 'delayed', priority: 'high' },
]

describe('home data rules', () => {
  it('greets by the hour', () => {
    expect(greetingFor(5)).toBe('Good morning')
    expect(greetingFor(12)).toBe('Good afternoon')
    expect(greetingFor(18)).toBe('Good evening')
  })

  it('filters projects by status and priority, both optional', () => {
    expect(filterProjects(projects)).toHaveLength(3)
    expect(
      filterProjects(projects, { status: ['at-risk', 'delayed'] }).map(
        (p) => p.id,
      ),
    ).toEqual(['b', 'c'])
    expect(
      filterProjects(projects, { priority: ['high'] }).map((p) => p.id),
    ).toEqual(['b', 'c'])
    expect(
      filterProjects(projects, { status: ['delayed'], priority: ['medium'] }),
    ).toEqual([])
  })

  it('computes percentages', () => {
    expect(percentOf(9, 12)).toBe(75)
    expect(percentOf(0, 0)).toBe(0)
  })

  it('knows when there is nothing to show', () => {
    expect(isHomeEmpty(null)).toBe(true)
    const empty = {
      recent: [],
      docs: [],
      bookmarks: [],
      projects: [],
      resources: [],
      health: { total: 0 },
      workload: [],
    }
    expect(isHomeEmpty(empty)).toBe(true)
    expect(isHomeEmpty({ ...empty, docs: [{ id: 'd' }] })).toBe(false)
  })
})
