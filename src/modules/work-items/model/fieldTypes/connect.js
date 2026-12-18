import { fail, isBlank, ok } from '@/modules/work-items/model/fieldTypes/common'
import { asList } from '@/modules/work-items/model/fieldTypes/options'

// Connect boards: links to records of another project. The value is a list of
// record ids; the linkable projects and records come from `ctx.links`
// ([{ projectId, projectName, records: [{ id, title }] }]). Today those are
// development fixtures; a backend must provide them.
const MAX_LINKS = 50

export const recordsOf = (field, ctx) =>
  (ctx?.links ?? []).find((l) => l.projectId === field.config?.projectId)
    ?.records ?? []

export const connect = {
  id: 'connect',
  label: 'Connect boards',
  description: 'Link tasks to records of another project.',
  group: 'super-useful',
  defaultConfig: () => ({ projectId: '' }),
  validateConfig: (config) =>
    config?.projectId ? [] : ['Choose the project to connect.'],
  emptyValue: [],
  coerce(value, field, ctx) {
    const list = asList(value)
    if (list.length > MAX_LINKS) return fail(`Link up to ${MAX_LINKS} records.`)
    const known = new Set(recordsOf(field, ctx).map((r) => r.id))
    if (known.size > 0 && list.some((id) => !known.has(id))) {
      return fail('Choose records of the connected project.')
    }
    return ok(isBlank(value) ? [] : [...new Set(list)])
  },
  sortKey: (value) => asList(value).length,
  text: (value, field, ctx) =>
    asList(value)
      .map((id) => recordsOf(field, ctx).find((r) => r.id === id)?.title ?? id)
      .join(', '),
}
