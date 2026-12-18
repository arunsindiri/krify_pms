import Spinner from '@/shared/ui/Spinner'

// Every variant has a 1 px border (transparent on filled variants) so all
// variants are the same height. Hover and pressed states only apply while the
// button is enabled; disabled and busy states are handled in BASE_CLASSES.
// The danger hover and pressed shades are Tailwind palette values because the
// design tokens do not define them yet (provisional).
const VARIANT_CLASSES = {
  primary:
    'border border-transparent bg-brand text-fg-inverse not-disabled:not-aria-disabled:hover:bg-brand-hover not-disabled:not-aria-disabled:active:bg-brand-active',
  secondary:
    'border border-border-control bg-surface text-fg-secondary not-disabled:not-aria-disabled:hover:bg-page not-disabled:not-aria-disabled:active:bg-brand-subtle',
  danger:
    'border border-transparent bg-danger text-fg-inverse not-disabled:not-aria-disabled:hover:bg-red-800 not-disabled:not-aria-disabled:active:bg-red-900',
}

// Sizes are minimum heights (32, 40 and 48 px) so long text can wrap instead of
// being clipped. Radius follows the Figma pattern: 8 px up to 40 px high, 12 px
// at 48 px. All sizes use the 14 px button text style.
const SIZE_CLASSES = {
  sm: 'min-h-8 rounded-lg px-3 py-1 text-sm',
  md: 'min-h-10 rounded-lg px-4 py-2 text-sm',
  lg: 'min-h-12 rounded-xl px-6 py-3 text-sm',
}

// Focus ring: 2 px brand-colored outline with a 2 px offset (the offset keeps it
// visible against a same-colored fill). Disabled uses the disabled fill and
// muted text instead of lowering the opacity of the whole control; a busy
// (loading) button keeps its normal look and shows the spinner.
const BASE_CLASSES =
  'relative inline-flex items-center justify-center text-center font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-disabled disabled:text-fg-muted aria-disabled:not-aria-busy:cursor-not-allowed aria-disabled:not-aria-busy:border-border aria-disabled:not-aria-busy:bg-surface-disabled aria-disabled:not-aria-busy:text-fg-muted aria-busy:cursor-progress'

// Native <button>. `className` is appended after the default classes; Tailwind
// does not resolve conflicts by order, so pass additive classes (such as
// `w-full`) rather than ones that contradict the defaults.
//
// While `isLoading`, the button stays focusable but ignores clicks (including
// form submission) and sets aria-disabled and aria-busy. The children remain
// in place (hidden visually, not from assistive technology) so the accessible
// name and the button's size do not change. Use a native link for navigation.
function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  type = 'button',
  className,
  onClick,
  'aria-busy': ariaBusy,
  'aria-disabled': ariaDisabled,
  ref,
  ...rest
}) {
  const classes = [
    BASE_CLASSES,
    VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const handleClick = (event) => {
    if (isLoading) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }

  return (
    <button
      ref={ref}
      {...rest}
      type={type}
      className={classes}
      onClick={handleClick}
      aria-busy={isLoading ? true : ariaBusy}
      aria-disabled={isLoading ? true : ariaDisabled}
    >
      <span
        className={`inline-flex items-center gap-2${isLoading ? ' opacity-0' : ''}`}
      >
        {children}
      </span>
      {isLoading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size="sm" decorative />
        </span>
      )}
    </button>
  )
}

export default Button
