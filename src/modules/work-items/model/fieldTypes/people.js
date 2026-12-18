import { fail, ok } from '@/modules/work-items/model/fieldTypes/common'
import { asList } from '@/modules/work-items/model/fieldTypes/options'

// People: the value is a member id (an array when the column allows several).
// The members come from the project (`ctx.people`: [{ value, label }]), not
// from the column, so a column never goes stale when membership changes.

const peopleOf = (field, ctx) => ctx?.people ?? field.options ?? []
const nameOf = (field, ctx, value) =>
  peopleOf(field, ctx).find((p) => p.value === value)?.label ?? ''

function coercePeople(value, field, ctx) {
  const list = [...new Set(asList(value))]
  const people = peopleOf(field, ctx)
  if (
    people.length > 0 &&
    list.some((v) => !people.some((p) => p.value === v))
  ) {
    return fail('Choose a member of this project.')
  }
  if (field.config?.multiple) return ok(list)
  return list.length > 1 ? fail('Choose one person.') : ok(list[0] ?? null)
}

const common = {
  emptyValue: null,
  coerce: coercePeople,
  sortKey: (value, field, ctx) =>
    asList(value)
      .map((v) => nameOf(field, ctx, v))
      .join(','),
  text: (value, field, ctx) =>
    asList(value)
      .map((v) => nameOf(field, ctx, v))
      .join(', '),
  filterOptions: (field, ctx) =>
    peopleOf(field, ctx).map((p) => ({ value: p.value, label: p.label })),
  matches: (value, expected) => asList(value).includes(expected),
}

export const people = {
  id: 'people',
  label: 'People',
  description: 'Assign project members, with their avatars.',
  group: 'essentials',
  defaultConfig: () => ({ multiple: true }),
  validateConfig: () => [],
  ...common,
}

// Legacy single-person type with its own `options`.
export const person = {
  id: 'person',
  label: 'Person',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  ...common,
}
