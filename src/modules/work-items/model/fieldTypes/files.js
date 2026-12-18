import {
  fail,
  isBlank,
  newOptionId,
  ok,
} from '@/modules/work-items/model/fieldTypes/common'

// Files: attachment records `{ id, name, size?, mimeType?, local? }`. A record
// created here is `local: true`: only its metadata exists in this browser
// session, nothing is uploaded. Real storage needs a backend (see
// docs/work-items.md); the shape is ready for it.
export const MAX_FILES_PER_CELL = 20

/** An attachment record for a file the user picked (metadata only). */
export function createLocalAttachment(file) {
  return {
    id: newOptionId(),
    name: file.name,
    size: file.size,
    mimeType: file.type || '',
    local: true,
  }
}

export const files = {
  id: 'files',
  label: 'Files',
  description: 'Attach files to tasks (local selection only for now).',
  group: 'super-useful',
  defaultConfig: () => ({}),
  validateConfig: () => [],
  emptyValue: [],
  coerce(value) {
    if (isBlank(value)) return ok([])
    if (!Array.isArray(value)) return fail('Attachments must be a list.')
    if (value.length > MAX_FILES_PER_CELL) {
      return fail(`Attach up to ${MAX_FILES_PER_CELL} files.`)
    }
    if (value.some((f) => !f || !String(f.name ?? '').trim())) {
      return fail('Every file needs a name.')
    }
    return ok(value)
  },
  sortKey: (value) => (value ?? []).length,
  text: (value) => (value ?? []).map((f) => f.name).join(', '),
}
