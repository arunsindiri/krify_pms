import { useState } from 'react'

/**
 * Optional owner of the TaskGrid view configuration, for callers that do not
 * keep it elsewhere (the URL, a store, a saved view). TaskGrid itself is
 * controlled: it renders the `view` it is given and reports the next one.
 *
 * view: { sorting, filter: { text, equals }, expanded, selected, columnState }
 *
 * @param {{ id: string }[]} fields Used for the initial column order; the
 *   first field starts pinned.
 * @param {object} [initial] Overrides for any part of the initial view.
 * @returns {[object, (next: object) => void]}
 */
export function useTaskGridView(fields, initial = {}) {
  return useState(() => ({
    sorting: null,
    filter: { text: '', equals: {} },
    expanded: {},
    selected: {},
    columnState: {
      order: fields.map((field) => field.id),
      visibility: {},
      sizing: {},
      pinned: fields.slice(0, 1).map((field) => field.id),
    },
    ...initial,
  }))
}
