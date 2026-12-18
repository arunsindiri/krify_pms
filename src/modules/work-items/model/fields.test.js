// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  compareValues,
  getFieldValue,
  getSortValue,
  isFilterActive,
  matchesFilter,
} from './fields'
import { fields, items } from './testFixture'

const f = (id) => fields.find((x) => x.id === id)
const sortOf = (itemId, fieldId) =>
  getSortValue(
    items.find((i) => i.id === itemId),
    f(fieldId),
  )

describe('sorting values', () => {
  it('reads values by field id', () => {
    expect(getFieldValue(items[0], f('title'))).toBe('Alpha task')
  })

  it('is comparable per field type', () => {
    expect(sortOf('a', 'estimate')).toBe(5)
    expect(sortOf('a', 'done')).toBe(0)
    expect(getSortValue({ values: { done: true } }, f('done'))).toBe(1)
    expect(sortOf('a', 'status')).toBe(1) // option index
    expect(sortOf('b', 'who')).toBe('Grace') // option label
    expect(sortOf('c', 'tags')).toBe('y,z')
    expect(sortOf('a', 'title')).toBe('Alpha task')
    expect(getSortValue({ values: {} }, f('estimate'))).toBe(
      Number.NEGATIVE_INFINITY,
    )
    expect(getSortValue({ values: {} }, f('tags'))).toBe('')
    expect(getSortValue({ values: {} }, f('title'))).toBe('')
    expect(
      getSortValue({ values: { x: 1 } }, { id: 'x', type: 'select' }),
    ).toBe(-1)
  })

  it('compares numbers numerically and everything else as text', () => {
    expect(compareValues(2, 10)).toBeLessThan(0)
    expect(compareValues('b', 'a')).toBeGreaterThan(0)
    expect(compareValues('a', 'a')).toBe(0)
  })
})

describe('filtering', () => {
  it('knows when a filter is active', () => {
    expect(isFilterActive(undefined)).toBe(false)
    expect(isFilterActive({ text: '', equals: {} })).toBe(false)
    expect(isFilterActive({ text: 'a' })).toBe(true)
    expect(isFilterActive({ equals: { status: 'done' } })).toBe(true)
  })

  it('matches the title text case-insensitively', () => {
    expect(matchesFilter(items[0], { text: 'ALPHA' }, fields)).toBe(true)
    expect(matchesFilter(items[3], { text: 'alpha' }, fields)).toBe(false)
  })

  it('requires field equality, and tag containment', () => {
    expect(
      matchesFilter(items[0], { equals: { status: 'done' } }, fields),
    ).toBe(true)
    expect(
      matchesFilter(items[3], { equals: { status: 'done' } }, fields),
    ).toBe(false)
    expect(matchesFilter(items[4], { equals: { tags: 'z' } }, fields)).toBe(
      true,
    )
    expect(matchesFilter(items[0], { equals: { tags: 'z' } }, fields)).toBe(
      false,
    )
    expect(matchesFilter(items[0], {}, fields)).toBe(true)
  })
})
