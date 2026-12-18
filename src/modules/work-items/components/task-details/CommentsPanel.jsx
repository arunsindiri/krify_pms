import { useState } from 'react'
import { Filter, Search, Trash2 } from 'lucide-react'
import CommentComposer from '@/modules/work-items/components/task-details/CommentComposer'
import { feedOf, splitMentions } from '@/modules/work-items/model/taskThread'
import Avatar from '@/shared/ui/Avatar'
import Menu from '@/shared/ui/Menu'

// The right column of the Task Details panel (Figma "RightPanelCommentsAndActivity"):
// a "Comments" header with search and filter, one chronological feed of
// activity and comments grouped by day, and the composer with its Comment and
// Mention tabs. Display only: every change is a callback.

const DAY = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
})
const TIME = new Intl.DateTimeFormat('en', {
  hour: 'numeric',
  minute: '2-digit',
})
const nameOf = (people, id) =>
  people.find((p) => p.value === id)?.label ?? 'Someone'

function Mentions({ text, people }) {
  return splitMentions(text, people).map((part, index) =>
    part.mention ? (
      <span key={index} className="font-medium text-brand">
        {part.text}
      </span>
    ) : (
      part.text
    ),
  )
}

function Entry({ entry, people, currentUserId, actions, onReply }) {
  const who = nameOf(people, entry.authorId ?? entry.actorId)
  const isComment = entry.kind === 'comment'
  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        <Avatar name={who} size="md" decorative />
        <p className="min-w-0 flex-1 pt-1 text-sm text-fg-secondary">
          <span className="font-semibold text-fg">{who}</span>{' '}
          {isComment
            ? entry.reply
              ? 'replied'
              : 'added a comment'
            : entry.text}
        </p>
        <span className="shrink-0 pt-1 text-xs text-fg-muted">
          {TIME.format(new Date(entry.createdAt))}
        </span>
      </div>
      {isComment && (
        <div className="ml-11 space-y-1">
          <div className="group relative rounded-xl border border-border bg-brand-subtle/50 px-4 py-3 text-sm text-fg">
            <p className="whitespace-pre-wrap">
              <Mentions text={entry.text} people={people} />
            </p>
            {entry.authorId === currentUserId && (
              <button
                type="button"
                aria-label={`Delete comment by ${who}`}
                onClick={() => actions.removeComment(entry.id)}
                className="absolute top-2 right-2 rounded p-0.5 text-fg-muted opacity-0 hover:text-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {!entry.reply && (
            <button
              type="button"
              onClick={() => onReply(entry.id)}
              className="rounded text-xs font-medium text-fg-secondary hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
            >
              Reply
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * @param {object} props
 * @param {object} props.details The task's details.
 * @param {{ value: string, label: string }[]} props.people
 * @param {string} props.currentUserId
 * @param {object} props.actions addComment, removeComment
 */
function CommentsPanel({ details, people, currentUserId, actions }) {
  const [tab, setTab] = useState('comments') // comments | activity (Figma: two tabs)
  const [filter, setFilter] = useState('all') // all | comments | activity
  const [query, setQuery] = useState(null) // null = search closed
  const [replying, setReplying] = useState(null)
  const [mode, setMode] = useState('comment') // the composer's tab
  const feed = feedOf(details, {
    filter: tab === 'activity' ? 'activity' : filter,
    query: query ?? '',
  })
  const days = []
  for (const entry of feed) {
    const day = DAY.format(new Date(entry.createdAt))
    if (days.at(-1)?.day !== day) days.push({ day, entries: [] })
    days.at(-1).entries.push(entry)
  }
  return (
    <aside
      aria-label="Comments and activity"
      className="flex min-h-0 flex-col bg-page"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-5">
        <div role="tablist" aria-label="Conversation" className="flex gap-5">
          {[
            ['comments', 'Comments'],
            ['activity', 'Activity'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`thread-tab-${id}`}
              aria-selected={tab === id}
              aria-controls="thread-panel"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                  event.preventDefault()
                  setTab(id === 'comments' ? 'activity' : 'comments')
                }
              }}
              className={`-mb-px border-b-2 py-3.5 text-sm focus-visible:outline-2 focus-visible:outline-focus ${tab === id ? 'border-brand font-semibold text-fg' : 'border-transparent text-fg-secondary hover:text-fg'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Search comments"
            aria-pressed={query !== null}
            onClick={() => setQuery(query === null ? '' : null)}
            className="rounded p-1.5 text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Search className="size-4" aria-hidden="true" />
          </button>
          {tab === 'comments' && (
            <Menu
              label="Filter the feed"
              items={[
                ['all', 'Comments and activity'],
                ['comments', 'Comments only'],
                ['activity', 'Activity only'],
              ].map(([id, label]) => ({
                id,
                label,
                checked: filter === id,
                onSelect: () => setFilter(id),
              }))}
              renderTrigger={(props) => (
                <button
                  type="button"
                  aria-label="Filter the feed"
                  className={`rounded p-1.5 hover:bg-page focus-visible:outline-2 focus-visible:outline-focus ${filter === 'all' ? 'text-fg-secondary' : 'text-brand'}`}
                  {...props}
                >
                  <Filter className="size-4" aria-hidden="true" />
                </button>
              )}
            />
          )}
        </span>
      </div>
      {query !== null && (
        <div className="shrink-0 border-b border-border bg-surface px-5 py-2">
          <input
            autoFocus
            type="search"
            aria-label="Search the feed"
            placeholder="Search comments and activity"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded-lg border border-border-control px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-focus"
          />
        </div>
      )}
      <div
        id="thread-panel"
        role="tabpanel"
        aria-labelledby={`thread-tab-${tab}`}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5"
      >
        {feed.length === 0 ? (
          <p className="py-8 text-center text-sm text-fg-muted">
            {details.comments.length + details.activity.length === 0
              ? tab === 'activity'
                ? 'No activity yet.'
                : 'No comments or activity yet.'
              : 'Nothing matches.'}
          </p>
        ) : (
          days.map(({ day, entries }) => (
            <section key={day} aria-label={day} className="space-y-5">
              <p className="mx-auto w-fit rounded-full border border-border bg-surface px-4 py-1 text-xs text-fg-secondary">
                {day}
              </p>
              {entries.map((entry) => (
                <div key={entry.id} className="space-y-3">
                  <Entry
                    entry={entry}
                    people={people}
                    currentUserId={currentUserId}
                    actions={actions}
                    onReply={setReplying}
                  />
                  {replying === entry.id && (
                    <div className="ml-11">
                      <CommentComposer
                        autoFocus
                        people={people}
                        placeholder="Write a reply…"
                        onCancel={() => setReplying(null)}
                        onSend={(text) => {
                          actions.addComment(text, entry.id)
                          setReplying(null)
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))
        )}
      </div>
      {tab === 'comments' && (
        <div className="shrink-0 space-y-3 border-t border-border bg-surface p-4">
          <div role="tablist" aria-label="Write" className="flex gap-1">
            {[
              ['comment', 'Comment'],
              ['mention', 'Mention'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => setMode(id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-focus ${mode === id ? 'bg-brand-subtle text-brand' : 'text-fg-secondary hover:text-fg'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <CommentComposer
            key={mode}
            people={people}
            placeholder={
              mode === 'mention' ? 'Mention a teammate…' : 'Write a comment…'
            }
            initialText={mode === 'mention' ? '@' : ''}
            autoFocus={mode === 'mention'}
            onSend={(text) => actions.addComment(text)}
          />
        </div>
      )}
    </aside>
  )
}

export default CommentsPanel
