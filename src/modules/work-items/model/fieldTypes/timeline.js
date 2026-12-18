import {
  fail,
  isBlank,
  isIsoDate,
  ok,
} from '@/modules/work-items/model/fieldTypes/common'

// Timeline: a start and an end date, both required when set.
export const timeline = {
  id: 'timeline',
  label: 'Timeline',
  description: 'A start and an end date.',
  group: 'super-useful',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: null,
  coerce(value) {
    if (isBlank(value)) return ok(null)
    const { start, end } = value
    if (isBlank(start) && isBlank(end)) return ok(null)
    if (!isIsoDate(start) || !isIsoDate(end)) {
      return fail('Choose both a start and an end date.')
    }
    return end < start
      ? fail('The end date must be on or after the start date.')
      : ok({ start, end })
  },
  sortKey: (value) => value?.start ?? '',
  text: (value) => (value ? `${value.start} – ${value.end}` : ''),
}
