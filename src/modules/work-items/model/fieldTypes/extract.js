import { ok } from '@/modules/work-items/model/fieldTypes/common'

// Extract info: a column meant to be filled by reading another column (a file,
// a document, text). The configuration is real; the extraction itself needs a
// backend service that does not exist, so the column never has values and says
// so. Nothing here pretends to extract anything.
export const extract = {
  id: 'extract',
  label: 'Extract info',
  description:
    'Pull information out of another column (needs a backend service).',
  group: 'super-useful',
  readOnly: true,
  backendRequired: true,
  defaultConfig: () => ({ sourceFieldId: '', instruction: '' }),
  validateConfig(config, { fields = [] } = {}) {
    const errors = []
    if (
      !config?.sourceFieldId ||
      !fields.some((f) => f.id === config.sourceFieldId)
    ) {
      errors.push('Choose the column to extract from.')
    }
    if (!String(config?.instruction ?? '').trim()) {
      errors.push('Describe what to extract.')
    }
    return errors
  },
  emptyValue: null,
  coerce: () => ok(null),
  sortKey: () => '',
  text: () => '',
}
