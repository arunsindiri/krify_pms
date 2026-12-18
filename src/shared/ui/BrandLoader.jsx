const SIZE_CLASSES = {
  sm: 'size-7',
  md: 'size-12',
  lg: 'size-16',
}

/**
 * Branded Krify PMS loader reusing the exact Krify SVG logo mark (viewBox 0 0 52 52)
 * with staggered stroke assembly and a subtle pulse. Respects prefers-reduced-motion,
 * announces status to assistive technology, and avoids layout shift.
 *
 * @param {object} props
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.label='Loading'] Accessible status text.
 * @param {string} [props.message] Optional visible caption below the logo.
 * @param {boolean} [props.fullScreen=false] Full-viewport centered splash for initial/route loads.
 * @param {boolean} [props.inline=false] Use inline-flex instead of full-width centered block.
 * @param {boolean} [props.decorative=false] Hide from assistive technology when parent already announces loading.
 * @param {string} [props.className]
 */
function BrandLoader({
  size = 'md',
  label = 'Loading',
  message,
  fullScreen = false,
  inline = false,
  decorative = false,
  className,
}) {
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md

  const mark = (
    <svg
      aria-hidden="true"
      viewBox="0 0 52 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`krify-loader-mark shrink-0 ${sizeClass}`}
    >
      <path
        className="krify-loader-stem"
        d="M11.7031 9.375V9.375C13.6348 9.375 15.2031 10.9433 15.2031 12.875V33.875C15.2031 35.8067 13.6348 37.375 11.7031 37.375V37.375C9.77142 37.375 8.20312 35.8067 8.20312 33.875V12.875C8.20312 10.9433 9.77142 9.375 11.7031 9.375V9.375"
        fill="#0052FF"
      />
      <path
        className="krify-loader-upper"
        d="M22.8516 22.9958L32.8516 10.9958C33.8516 9.79584 35.8516 9.99584 36.5516 11.2958C37.2516 12.4958 36.8516 14.1958 35.5516 15.2958L26.8516 23.4958L22.8516 22.9958V22.9958"
        fill="#0052FF"
      />
      <path
        className="krify-loader-lower"
        d="M24.5938 24.0234L33.8938 36.0234C34.8938 37.3234 34.5938 39.1234 33.1938 39.9234C31.8938 40.6234 30.1937 40.1234 29.2937 38.7234L21.0938 27.5234L24.5938 24.0234V24.0234"
        fill="#0052FF"
      />
    </svg>
  )

  if (fullScreen) {
    return (
      <div
        role={decorative ? undefined : 'status'}
        aria-live={decorative ? undefined : 'polite'}
        aria-hidden={decorative ? 'true' : undefined}
        className={[
          'flex min-h-dvh w-full flex-col items-center justify-center gap-3 bg-page px-4 font-ui',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className="flex size-24 items-center justify-center rounded-2xl border border-border bg-surface shadow-sm">
          {mark}
        </div>
        {message ? (
          <p className="text-sm font-medium text-fg-secondary">{message}</p>
        ) : (
          !decorative && <span className="sr-only">{label}</span>
        )}
      </div>
    )
  }

  const layoutClass = inline
    ? 'inline-flex flex-col items-center justify-center gap-2 font-ui'
    : 'flex w-full flex-col items-center justify-center gap-2 font-ui'

  if (decorative) {
    return (
      <span
        aria-hidden="true"
        className={[layoutClass, className].filter(Boolean).join(' ')}
      >
        {mark}
      </span>
    )
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className={[layoutClass, className].filter(Boolean).join(' ')}
    >
      {mark}
      {message ? (
        <span className="text-xs font-medium text-fg-secondary">{message}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  )
}

export default BrandLoader
