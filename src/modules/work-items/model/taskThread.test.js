import { describe, expect, it } from 'vitest'
import { DETAIL_DEFAULTS } from './taskDetails'
import {
  addComment,
  describeChange,
  describeDetailsChange,
  extractMentions,
  feedOf,
  logActivity,
  removeComment,
  splitMentions,
} from './taskThread'

const people = [
  { value: 'neha', label: 'Neha Patel' },
  { value: 'rohit', label: 'Rohit Kumar' },
]
const base = { ...DETAIL_DEFAULTS }

describe('comments', () => {
  it('finds the members mentioned by @Name', () => {
    expect(extractMentions('hi @Neha Patel and @rohit kumar!', people)).toEqual(
      ['neha', 'rohit'],
    )
    expect(extractMentions('no one', people)).toEqual([])
  })

  it('splits text so mentions can be highlighted', () => {
    expect(splitMentions('ask @Neha Patel now', people)).toEqual([
      { text: 'ask ', mention: false },
      { text: '@Neha Patel', mention: true },
      { text: ' now', mention: false },
    ])
    expect(splitMentions('plain', [])).toEqual([
      { text: 'plain', mention: false },
    ])
  })

  it('adds a comment with its mentions, a reply, and ignores blank text', () => {
    const first = addComment(base, {
      text: ' @Neha Patel look ',
      authorId: 'rohit',
      people,
    })
    const [comment] = first.comments
    expect(comment).toMatchObject({
      text: '@Neha Patel look',
      authorId: 'rohit',
      mentions: ['neha'],
      replies: [],
    })
    const reply = addComment(
      { ...base, ...first },
      { text: 'ok', authorId: 'neha', people, replyTo: comment.id },
    )
    expect(reply.comments[0].replies).toHaveLength(1)
    expect(addComment(base, { text: '  ', authorId: 'x' })).toEqual({})
  })

  it('removes a comment or a reply', () => {
    const d = {
      ...base,
      comments: [
        { id: 'c', replies: [{ id: 'r' }] },
        { id: 'd', replies: [] },
      ],
    }
    expect(removeComment(d, 'r').comments[0].replies).toEqual([])
    expect(removeComment(d, 'c').comments.map((c) => c.id)).toEqual(['d'])
  })
})

describe('activity', () => {
  it('appends entries, newest last', () => {
    const one = logActivity(base, { actorId: 'rohit', text: 'did a thing' })
    expect(one.activity).toHaveLength(1)
    expect(
      logActivity({ ...base, ...one }, { actorId: 'neha', text: 'again' })
        .activity[1].text,
    ).toBe('again')
  })

  it('describes a changed column', () => {
    const field = {
      id: 'p',
      label: 'Priority',
      type: 'priority',
      config: { options: [{ value: 'high', label: 'High', color: 'red' }] },
    }
    expect(describeChange(field, 'high', {})).toBe('changed Priority to High')
    expect(describeChange(field, null, {})).toBe('cleared Priority')
  })

  it('describes details changes and skips unchanged keys', () => {
    expect(
      describeDetailsChange(base, { completed: true }, { people }),
    ).toEqual(['marked this task complete'])
    expect(describeDetailsChange(base, { completed: false })).toEqual([])
    expect(
      describeDetailsChange(base, { estimateMinutes: 90, description: 'x' }),
    ).toEqual(['set the time estimate to 1h 30m', 'updated the description'])
    expect(
      describeDetailsChange(base, { dependencies: [{ itemId: 'a' }] }),
    ).toEqual(['added a dependency'])
    expect(
      describeDetailsChange(
        { ...base, trackedMinutes: 5 },
        { trackedMinutes: 20 },
      ),
    ).toEqual(['tracked 15m'])
  })
})

describe('feedOf', () => {
  const details = {
    ...base,
    comments: [
      {
        id: 'c1',
        authorId: 'a',
        text: 'Looks good',
        createdAt: '2026-01-16T11:20:00.000Z',
        replies: [
          {
            id: 'r1',
            authorId: 'b',
            text: 'Thanks',
            createdAt: '2026-01-16T12:00:00.000Z',
          },
        ],
      },
    ],
    activity: [
      {
        id: 'a1',
        actorId: 'a',
        text: 'created this task',
        createdAt: '2026-01-16T10:24:00.000Z',
      },
      {
        id: 'a2',
        actorId: 'b',
        text: 'changed Priority to High',
        createdAt: '2026-01-17T16:32:00.000Z',
      },
    ],
  }

  it('merges activity, comments and replies, oldest first', () => {
    const feed = feedOf(details)
    expect(feed.map((e) => e.id)).toEqual(['a1', 'c1', 'r1', 'a2'])
    expect(feed[2]).toMatchObject({ kind: 'comment', reply: true })
  })

  it('filters by kind and by text', () => {
    expect(feedOf(details, { filter: 'comments' }).map((e) => e.id)).toEqual([
      'c1',
      'r1',
    ])
    expect(feedOf(details, { filter: 'activity' }).map((e) => e.id)).toEqual([
      'a1',
      'a2',
    ])
    expect(feedOf(details, { query: 'PRIORITY' }).map((e) => e.id)).toEqual([
      'a2',
    ])
    expect(feedOf(details, { query: 'zzz' })).toEqual([])
  })
})
