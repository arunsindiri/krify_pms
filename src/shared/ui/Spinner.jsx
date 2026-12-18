// Sizes follow the icon scale: 16, 20 and 24 px.
const SIZE_CLASSES = {
  sm: 'size-4 border-2',
  md: 'size-5 border-2',
  lg: 'size-6 border-[3px]',
}

// Loading indicator. It takes its color from the surrounding text (currentColor),
// so it stays visible on any button or surface. Standalone use announces `label` to assistive technology
// through role="status". Pass `decorative` when the surrounding control already
// conveys the loading state (for example inside Button) so it is not announced
// twice. The animation stops when the user prefers reduced motion; the static
// ring and the text label still convey the state.
function Spinner({
  size = 'md',
  label = 'Loading',
  decorative = false,
  className,
}) {
  const sizeClasses = SIZE_CLASSES[size] ?? SIZE_CLASSES.md
  const classes = [
    'inline-block shrink-0 animate-spin rounded-full border-current border-t-transparent motion-reduce:animate-none',
    sizeClasses,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (decorative) {
    return <span aria-hidden="true" className={classes} />
  }

  return (
    <span role="status" className="inline-flex items-center">
      <span aria-hidden="true" className={classes} />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export default Spinner
