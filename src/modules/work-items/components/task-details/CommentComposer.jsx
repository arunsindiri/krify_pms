import { useRef, useState } from 'react'
import { AtSign, Send } from 'lucide-react'

// The "@word" being typed at the end of the text before the caret, if any.
const typingMention = (text, caret) =>
  /(?:^|\s)@([\w.]*)$/.exec(text.slice(0, caret))

/**
 * The comment box (Figma): a rounded box with the text area, a thin divider and
 * a toolbar with "@" and the blue send button. Typing "@" lists the project's
 * members; choosing one inserts "@Name". Enter sends (Shift+Enter adds a line).
 *
 * @param {object} props
 * @param {{ value: string, label: string }[]} props.people
 * @param {string} props.placeholder
 * @param {(text: string) => void} props.onSend
 * @param {() => void} [props.onCancel] Shown as a Cancel button (for replies).
 * @param {boolean} [props.autoFocus]
 * @param {string} [props.initialText] Text to start with (the Mention tab starts with "@").
 */
function CommentComposer({
  people,
  placeholder,
  onSend,
  onCancel,
  autoFocus,
  initialText = '',
}) {
  const [text, setText] = useState(initialText)
  const [caret, setCaret] = useState(initialText.length)
  const ref = useRef(null)
  const typing = typingMention(text, caret)
  const matches = typing
    ? people
        .filter((p) => p.label.toLowerCase().includes(typing[1].toLowerCase()))
        .slice(0, 5)
    : []
  const send = () => {
    if (!text.trim()) return
    onSend(text)
    setText('')
    setCaret(0)
  }
  function put(next, at) {
    setText(next)
    setCaret(at)
    requestAnimationFrame(() => {
      ref.current?.focus()
      ref.current?.setSelectionRange(at, at)
    })
  }
  function choose(person) {
    const start = caret - typing[1].length - 1
    put(
      `${text.slice(0, start)}@${person.label} ${text.slice(caret)}`,
      start + person.label.length + 2,
    )
  }
  return (
    <div className="relative rounded-xl border border-border bg-surface">
      <textarea
        ref={ref}
        autoFocus={autoFocus}
        aria-label={placeholder}
        placeholder={placeholder}
        rows={2}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setCaret(event.target.selectionStart)
        }}
        onSelect={(event) => setCaret(event.target.selectionStart)}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            matches.length === 0
          ) {
            event.preventDefault()
            send()
          } else if (event.key === 'Enter' && matches.length > 0) {
            event.preventDefault()
            choose(matches[0])
          }
        }}
        className="block min-h-14 w-full resize-none rounded-t-xl bg-transparent px-4 py-3 text-sm placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-focus"
      />
      {matches.length > 0 && (
        <ul
          role="listbox"
          aria-label="Mention a member"
          className="absolute bottom-full left-2 z-10 mb-1 w-56 rounded-lg border border-border bg-surface py-1 text-sm shadow-lg"
        >
          {matches.map((person) => (
            <li key={person.value}>
              <button
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(person)}
                className="w-full px-3 py-1.5 text-left hover:bg-page"
              >
                {person.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between border-t border-border px-3 py-2">
        <button
          type="button"
          aria-label="Mention someone"
          onClick={() =>
            put(
              `${text}${text && !text.endsWith(' ') ? ' ' : ''}@`,
              text.length + (text && !text.endsWith(' ') ? 2 : 1),
            )
          }
          className="rounded p-1 text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
        >
          <AtSign className="size-4" aria-hidden="true" />
        </button>
        <span className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded px-2 py-1 text-sm text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            aria-label="Send comment"
            onClick={send}
            className="flex size-8 items-center justify-center rounded-lg bg-brand text-fg-inverse hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Send className="size-4" aria-hidden="true" />
          </button>
        </span>
      </div>
    </div>
  )
}

export default CommentComposer
