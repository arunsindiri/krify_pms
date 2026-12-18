// Small inline label for a short status, count or tag. A generic visual
// primitive: it knows nothing about projects, tasks or their statuses. The
// caller decides the wording and which variant a given status uses, for example
// `variant={statusVariants[status]}`; no business mapping lives here.
//
// Variants map to the semantic color tokens and are the only ones used by the
// confirmed designs (Figma Home, node 132:624): `neutral`, `brand`, `success`,
// `warning` and `danger`. Each pairs its text color with its own subtle fill and
// stays readable on the page and surface backgrounds. Meaning is carried by the
// text, never by color alone. An unknown variant falls back to `neutral`.
//
// Content is composed through children (text, optionally a small icon or dot,
// which the caller marks aria-hidden when decorative). Long text wraps rather
// than being clipped. `className` is appended; Tailwind does not resolve
// conflicts by order, so pass additive classes (such as `ml-2`). Other props
// (for example `title`) go to the <span>.
const VARIANT_CLASSES = {
  neutral: 'border-border bg-page text-fg-secondary',
  brand: 'border-brand/20 bg-brand-subtle text-brand',
  success: 'border-success/25 bg-success-subtle text-success',
  warning: 'border-warning/25 bg-warning-subtle text-warning',
  danger: 'border-danger/25 bg-danger-subtle text-danger',
}

const BASE_CLASSES =
  'inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-4 font-semibold break-words'

/**
 * @param {object} props
 * @param {import('react').ReactNode} props.children
 * @param {'neutral'|'brand'|'success'|'warning'|'danger'} [props.variant]
 * @param {string} [props.className]
 */
function Badge({ children, variant = 'neutral', className, ...rest }) {
  const classes = [
    BASE_CLASSES,
    VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.neutral,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  )
}

export default Badge
