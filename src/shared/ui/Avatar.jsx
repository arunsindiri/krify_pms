import { useState } from 'react'

// Round picture of a person or entity, with an initials fallback. A generic
// primitive with no user model: the caller passes plain strings.
//
// - `src`: optional image URL. If it is missing, or the image fails to load,
//   the initials are shown instead. A failure is remembered per `src`, so a new
//   `src` is tried again.
// - `name`: the full name. It is the accessible label and the source of the
//   initials (first letters of the first two words). Pass `initials` to override
//   the derived text.
// - `decorative`: hides the avatar from assistive technology. Use it when the
//   name is already shown next to the avatar, so it is not announced twice.
//   Otherwise the avatar is an image with `name` as its label.
// - `size`: `sm` (20 px, table and list rows) or `md` (32 px, header profile),
//   the two sizes confirmed in the Figma Home screen (node 132:624). The initials
//   text sizes are provisional (Figma's 20 px initials are about 9 to 10 px).
// - The fallback colors are the brand tint tokens, a provisional choice: Figma
//   shows varied pastel colors per person, which is not a confirmed color set.
//
// An AvatarGroup (overlapping avatars with a "+3" count) appears in the Figma
// project header but has no screen in this phase, so it is not built yet.
const SIZE_CLASSES = {
  sm: 'size-5 text-[10px]',
  md: 'size-8 text-xs',
  lg: 'size-14 text-xl',
}

const BASE_CLASSES =
  'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-subtle font-semibold text-brand select-none'

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join('')
}

/**
 * @param {object} props
 * @param {string} [props.src]
 * @param {string} [props.name]
 * @param {string} [props.initials]
 * @param {'sm'|'md'|'lg'} [props.size]
 * @param {boolean} [props.decorative]
 * @param {string} [props.className]
 */
function Avatar({
  src,
  name,
  initials,
  size = 'md',
  decorative = false,
  className,
}) {
  const [failedSrc, setFailedSrc] = useState(null)
  const showImage = Boolean(src) && failedSrc !== src
  const classes = [
    BASE_CLASSES,
    SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ')
  const accessibility = decorative
    ? { 'aria-hidden': 'true' }
    : name
      ? { role: 'img', 'aria-label': name }
      : {}

  return (
    <span className={classes} {...accessibility}>
      {showImage ? (
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden="true">{initials ?? getInitials(name)}</span>
      )}
    </span>
  )
}

export default Avatar
