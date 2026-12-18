import { fail, isBlank, ok } from '@/modules/work-items/model/fieldTypes/common'

// Document: a link to a document that lives elsewhere (a title and a web
// address). Nothing is created or uploaded here.
const MAX_TITLE = 200

/** The address if it is an http or https URL, else null. */
export function parseDocumentUrl(raw) {
  try {
    const url = new URL(String(raw).trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.toString()
      : null
  } catch {
    return null
  }
}

export const document = {
  id: 'document',
  label: 'Document',
  description: 'Link to a document by its web address.',
  group: 'super-useful',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: null,
  coerce(value) {
    if (isBlank(value) || (isBlank(value.url) && isBlank(value.title))) {
      return ok(null)
    }
    const url = parseDocumentUrl(value.url ?? '')
    if (!url)
      return fail('Enter a web address starting with http:// or https://')
    const title = String(value.title ?? '').trim()
    return title.length > MAX_TITLE
      ? fail(`The title can have up to ${MAX_TITLE} characters.`)
      : ok({ url, title })
  },
  sortKey: (value) => (value?.title || value?.url || '').toLowerCase(),
  text: (value) => value?.title || value?.url || '',
}
