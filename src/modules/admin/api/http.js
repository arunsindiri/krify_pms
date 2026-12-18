// Response reading and request options shared by the Admin API functions.
// Lists answer { data: T[], page: { nextCursor, hasMore } }; writes answer
// { data: T }. PATCH needs the resource version as `If-Match: "<version>"`.
export const MAX_PAGE_SIZE = 200

export function readList(response) {
  const body = response?.data
  if (!body || !Array.isArray(body.data)) {
    throw new Error('The server returned an unexpected list response.')
  }
  return {
    items: body.data,
    nextCursor: body.page?.hasMore ? (body.page.nextCursor ?? null) : null,
    hasMore: Boolean(body.page?.hasMore),
  }
}

export function readOne(response) {
  const item = response?.data?.data
  if (!item || typeof item !== 'object') {
    throw new Error('The server returned an unexpected response.')
  }
  return item
}

export const ifMatch = (version) => ({
  headers: { 'If-Match': `"${version}"` },
})
