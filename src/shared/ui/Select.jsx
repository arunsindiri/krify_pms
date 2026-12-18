import { useId } from 'react'

const CONTROL_CLASSES =
  'block min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-fg-muted'

// Native <select>. Pass native <option> and <optgroup> elements as children;
// there is no options configuration. Follows the same labeling, helper/error,
// controlled or uncontrolled (`value` + `onChange`, or `defaultValue`), and
// `className` conventions as Input. The parent owns validation and submission.
function Select({
  label,
  id,
  error,
  helperText,
  className,
  children,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...rest
}) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const helperId = helperText ? `${selectId}-helper` : undefined
  const errorId =
    typeof error === 'string' && error ? `${selectId}-error` : undefined
  const describedBy =
    [ariaDescribedBy, helperId, errorId].filter(Boolean).join(' ') || undefined

  const classes = [
    CONTROL_CLASSES,
    error ? 'border-danger' : 'border-border-control',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-2 block break-words text-sm font-semibold text-fg"
        >
          {label}
          {rest.required && (
            <span aria-hidden="true" className="text-danger">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <select
        ref={ref}
        {...rest}
        id={selectId}
        className={classes}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={describedBy}
      >
        {children}
      </select>
      {helperText && (
        <p id={helperId} className="mt-1 break-words text-xs text-fg-muted">
          {helperText}
        </p>
      )}
      {errorId && (
        <p id={errorId} className="mt-1 break-words text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default Select
