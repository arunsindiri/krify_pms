import Button from '@/shared/ui/Button'

const HEADING_TAGS = { 1: 'h1', 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' }

// Generic, presentation-only error message with an optional retry action.
// - `title` and `message` must be user-safe text chosen by the caller; never
//   pass raw backend errors, stack traces, headers, or response payloads.
// - The retry button renders only when `onRetry` is a function, and is called
//   with no arguments. Nothing is retried automatically; not every error is
//   retryable, so omit `onRetry` when retrying would not help.
// - While `isRetrying`, the button ignores further clicks (see Button).
// - `headingLevel` sets the heading element (default h2); use 1 on a page
//   that has no other h1.
// - It fills its parent's width and never sets a viewport height. `className`
//   is appended to the default classes.
// - The error is conveyed by the heading and message text and role="alert",
//   not by color alone; the danger border and tint only reinforce it.
// The component holds no request state and knows nothing about the API.
function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  isRetrying = false,
  headingLevel = 2,
  className,
}) {
  const Heading = HEADING_TAGS[headingLevel] ?? 'h2'
  const classes = [
    'w-full rounded-lg border border-danger bg-danger-subtle p-4 text-left',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div role="alert" className={classes}>
      <Heading className="break-words text-xl font-semibold text-fg">
        {title}
      </Heading>
      {message && (
        <p className="mt-2 break-words text-sm text-fg-secondary">{message}</p>
      )}
      {typeof onRetry === 'function' && (
        <div className="mt-4">
          <Button isLoading={isRetrying} onClick={() => onRetry()}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  )
}

export default ErrorState
