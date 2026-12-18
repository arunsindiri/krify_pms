// Comments, replies, mentions and the activity history of a task. Pure: every
// function returns the details patch to apply, never mutates. Comment and
// activity storage needs a backend; these shapes are provisional.
import { getFieldType } from './fieldTypes'
import { formatDuration } from './taskTime'

const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/**
 * People mentioned in a text: every member whose "@Name" appears in it.
 * @param {string} text
 * @param {{ value: string, label: string }[]} people
 */
export function extractMentions(text, people) {
  const lower = text.toLowerCase()
  return people
    .filter((p) => lower.includes(`@${p.label.toLowerCase()}`))
    .map((p) => p.value)
}

/** The text split into plain and "@Name" parts, for highlighting mentions. */
export function splitMentions(text, people) {
  const names = people.map((p) => p.label).filter(Boolean)
  if (names.length === 0) return [{ text, mention: false }]
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  // a capture group makes split() keep the matches, at the odd positions
  return text
    .split(new RegExp(`(@(?:${escaped.join('|')}))`, 'i'))
    .map((part, index) => ({ text: part, mention: index % 2 === 1 }))
    .filter((part) => part.text)
}

/**
 * The comment text `text` by `authorId` as a patch of `details.comments`; with
 * `replyTo` it is a reply to that comment. Blank text adds nothing.
 */
export function addComment(
  details,
  { text, authorId, people = [], replyTo = null, now = new Date() },
) {
  const body = text.trim()
  if (!body) return {}
  const comment = {
    id: newId('c'),
    authorId,
    text: body,
    mentions: extractMentions(body, people),
    createdAt: now.toISOString(),
  }
  if (!replyTo)
    return { comments: [...details.comments, { ...comment, replies: [] }] }
  return {
    comments: details.comments.map((c) =>
      c.id === replyTo ? { ...c, replies: [...(c.replies ?? []), comment] } : c,
    ),
  }
}

/** Removes a comment or a reply. */
export const removeComment = (details, commentId) => ({
  comments: details.comments
    .filter((c) => c.id !== commentId)
    .map((c) => ({
      ...c,
      replies: (c.replies ?? []).filter((r) => r.id !== commentId),
    })),
})

/** A new activity entry (newest last) as a patch of `details.activity`. */
export const logActivity = (details, { actorId, text, now = new Date() }) => ({
  activity: [
    ...details.activity,
    { id: newId('a'), actorId, text, createdAt: now.toISOString() },
  ],
})

/**
 * Activity text for a changed field: "changed Priority to High" or "cleared
 * Due date". `ctx` is the project's `{ fields, people, links }`.
 */
export function describeChange(field, value, ctx) {
  const shown = getFieldType(field.type).text?.(value, field, ctx)
  return shown === '' || shown == null
    ? `cleared ${field.label}`
    : `changed ${field.label} to ${shown}`
}

const sameList = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i])

/**
 * Activity texts for a details patch against the details before it (nothing
 * for an unchanged key). Comments are not activity. In production the server
 * records this; the preview calls it where it applies changes.
 * @param {object} before The task's details before the change.
 * @param {object} patch
 * @param {{ people?: { value: string, label: string }[] }} [ctx]
 */
export function describeDetailsChange(before, patch, { people = [] } = {}) {
  const names = (ids) =>
    ids.map((id) => people.find((p) => p.value === id)?.label ?? id).join(', ')
  const texts = []
  if ('completed' in patch && patch.completed !== before.completed) {
    texts.push(
      patch.completed
        ? 'marked this task complete'
        : 'marked this task incomplete',
    )
  }
  if ('startDate' in patch && patch.startDate !== before.startDate) {
    texts.push(
      patch.startDate
        ? `set the start date to ${patch.startDate}`
        : 'cleared the start date',
    )
  }
  if (
    'estimateMinutes' in patch &&
    patch.estimateMinutes !== before.estimateMinutes
  ) {
    texts.push(
      patch.estimateMinutes == null
        ? 'cleared the time estimate'
        : `set the time estimate to ${formatDuration(patch.estimateMinutes)}`,
    )
  }
  if ('description' in patch && patch.description !== before.description) {
    texts.push('updated the description')
  }
  if (
    'collaborators' in patch &&
    !sameList(patch.collaborators, before.collaborators)
  ) {
    texts.push(
      patch.collaborators.length
        ? `set collaborators to ${names(patch.collaborators)}`
        : 'cleared the collaborators',
    )
  }
  if (
    'dependencies' in patch &&
    patch.dependencies.length !== before.dependencies.length
  ) {
    texts.push(
      patch.dependencies.length > before.dependencies.length
        ? 'added a dependency'
        : 'removed a dependency',
    )
  }
  if (
    'attachments' in patch &&
    patch.attachments.length !== before.attachments.length
  ) {
    texts.push(
      patch.attachments.length > before.attachments.length
        ? 'attached a file'
        : 'removed an attachment',
    )
  }
  if (
    'trackedMinutes' in patch &&
    patch.trackedMinutes > before.trackedMinutes
  ) {
    texts.push(
      `tracked ${formatDuration(patch.trackedMinutes - before.trackedMinutes)}`,
    )
  }
  return texts
}

/**
 * The comments (and replies) and the activity of a task as one feed, oldest
 * first, for the panel's conversation column.
 * @param {object} details
 * @param {{ filter?: 'all' | 'comments' | 'activity', query?: string }} [options]
 * @returns {object[]} Entries `{ kind: 'comment' | 'activity', id, createdAt, text, authorId | actorId, reply? }`.
 */
export function feedOf(details, { filter = 'all', query = '' } = {}) {
  const entries = []
  for (const comment of details.comments) {
    entries.push({ ...comment, kind: 'comment', reply: false })
    for (const reply of comment.replies ?? []) {
      entries.push({ ...reply, kind: 'comment', reply: true })
    }
  }
  for (const entry of details.activity)
    entries.push({ ...entry, kind: 'activity' })
  const needle = query.trim().toLowerCase()
  return entries
    .filter(
      (e) =>
        filter === 'all' || (filter === 'comments') === (e.kind === 'comment'),
    )
    .filter((e) => !needle || e.text.toLowerCase().includes(needle))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
}
