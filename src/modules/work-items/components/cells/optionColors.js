// Option colors (the names in the field-type model) as token classes. Kept in
// one place so Tailwind sees every class and every column type agrees.

/** A tinted pill (Status, Dropdown). */
export const PILL = {
  gray: 'border-border bg-page text-fg-secondary',
  blue: 'border-brand/20 bg-brand-subtle text-brand',
  green: 'border-success/25 bg-success-subtle text-success',
  yellow: 'border-warning/25 bg-warning-subtle text-warning',
  orange: 'border-orange-500/25 bg-orange-50 text-orange-700',
  red: 'border-danger/25 bg-danger-subtle text-danger',
  purple: 'border-purple-500/25 bg-purple-50 text-purple-700',
  pink: 'border-pink-500/25 bg-pink-50 text-pink-700',
}

/** The text color of a Priority flag. */
export const FLAG = {
  gray: 'text-fg-muted',
  blue: 'text-brand',
  green: 'text-success',
  yellow: 'text-yellow-500',
  orange: 'text-orange-500',
  red: 'text-danger',
  purple: 'text-purple-500',
  pink: 'text-pink-500',
}

/** A solid swatch (color pickers). */
export const SWATCH = {
  gray: 'bg-fg-muted',
  blue: 'bg-brand',
  green: 'bg-success',
  yellow: 'bg-yellow-400',
  orange: 'bg-orange-500',
  red: 'bg-danger',
  purple: 'bg-purple-500',
  pink: 'bg-pink-500',
}

export const isHexColor = (color) =>
  typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)

/** Inline style for a hex color pill (#RRGGBB). */
export function hexPillStyle(color) {
  if (!isHexColor(color)) return undefined
  return {
    borderColor: `${color}40`,
    backgroundColor: `${color}18`,
    color,
  }
}

/** The tinted background and header dot of a Board column, by option color. */
export const COLUMN = {
  gray: { tint: 'bg-page', dot: 'bg-fg-muted' },
  blue: { tint: 'bg-brand-subtle/70', dot: 'bg-brand' },
  green: { tint: 'bg-success-subtle', dot: 'bg-success' },
  yellow: { tint: 'bg-warning-subtle', dot: 'bg-yellow-500' },
  orange: { tint: 'bg-orange-50', dot: 'bg-orange-500' },
  red: { tint: 'bg-danger-subtle', dot: 'bg-danger' },
  purple: { tint: 'bg-purple-50', dot: 'bg-purple-500' },
  pink: { tint: 'bg-pink-50', dot: 'bg-pink-500' },
}
