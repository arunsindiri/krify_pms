import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useAnchoredPosition } from '@/shared/ui/useAnchoredPosition'

/**
 * A floating panel placed next to an element, above the page (portal, fixed
 * position), so a grid cell or a scroll area never clips it. It flips above the
 * anchor when there is no room below and stays inside the viewport.
 *
 * - An outside press calls `onClose('outside')`; Escape calls `onClose('escape')`.
 * - Keyboard events inside stay inside (they do not reach a grid underneath,
 *   whose arrow keys would otherwise move the focused cell).
 *
 * @param {object} props
 * @param {() => Element | null} props.getAnchor The element to sit next to.
 * @param {(reason: 'outside' | 'escape') => void} props.onClose
 * @param {string} props.label Accessible name.
 * @param {'start' | 'end'} [props.align] Which edge of the anchor to line up with.
 * @param {string} [props.className]
 */
function AnchoredPanel({
  getAnchor,
  onClose,
  label,
  align = 'start',
  className = '',
  children,
}) {
  const ref = useRef(null)
  const position = useAnchoredPosition(ref, getAnchor, align)

  useEffect(() => {
    const away = (event) => {
      if (ref.current?.contains(event.target)) return
      if (getAnchor()?.contains(event.target)) return
      onClose('outside')
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [getAnchor, onClose])

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose('escape')
        }
      }}
      style={{
        position: 'fixed',
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        visibility: position ? 'visible' : 'hidden',
      }}
      className={`z-50 rounded-lg border border-border bg-surface text-sm shadow-lg ${className}`}
    >
      {children}
    </div>,
    document.body,
  )
}

export default AnchoredPanel
