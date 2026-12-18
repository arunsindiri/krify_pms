import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

// Modal dialog built on the native <dialog> element and showModal(), which
// provides the modal behavior: the rest of the page becomes inert (focus is
// contained and cannot reach the page behind it), Escape requests a close, and
// focus returns to the element that opened the dialog when it closes. A generic
// shared component: it has no project, task or form knowledge. Business forms
// and their submit logic belong in the content the caller passes in.
//
// Controlled: `open` decides whether it is shown, and `onClose` is called when
// the user asks to close it (Escape, the close button, or a native close such as
// a <form method="dialog">). The dialog does not close itself: if the parent
// ignores `onClose` and keeps `open` true, it stays open. There is deliberately
// no close on backdrop click, so a stray click cannot discard a form.
//
// Structure: a header (the title, which is also the accessible name, and an
// optional close button), an optional description (linked with
// aria-describedby), a scrollable content area and an optional footer for
// actions. Content is rendered only while open, so reopening starts fresh.
//
// Initial focus: by default the browser focuses the first focusable element,
// which is the close button. Pass `initialFocusRef` (a ref to an element inside
// the content) to focus it instead, for example the first field of a form.
//
// Responsive: the width is at most 36 rem (about the 530 to 585 px dialogs in
// Figma) and never wider than the viewport minus a 1 rem margin; the height is
// capped to the viewport and the content scrolls inside the dialog.
//
// Known limit: the page behind a modal dialog can still scroll when the dialog
// itself cannot (browser scroll chaining); this component does not lock the
// document scroll.

/**
 * @param {object} props
 * @param {boolean} props.open Whether the dialog is shown.
 * @param {() => void} props.onClose Called when the user asks to close it.
 * @param {import('react').ReactNode} props.title Accessible name and heading.
 * @param {import('react').ReactNode} [props.description] Supporting text, linked as the description.
 * @param {import('react').ReactNode} [props.children] The dialog content.
 * @param {import('react').ReactNode} [props.footer] Action area, right-aligned.
 * @param {boolean} [props.showCloseButton] Show the close (X) button. Default true.
 * @param {string} [props.closeLabel] Accessible name of the close button. Default "Close".
 * @param {'md' | 'lg'} [props.size] Width: 36 rem (default) or 37 rem for denser content.
 * @param {import('react').RefObject<HTMLElement>} [props.initialFocusRef]
 */
function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  showCloseButton = true,
  closeLabel = 'Close',
  size = 'md',
  initialFocusRef,
}) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const openRef = useRef(open)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
    openRef.current = open
  })

  // Show the native dialog while `open`. The cleanup closes it, which covers
  // both `open` becoming false (the effect re-runs) and unmounting, so the page
  // is never left inert. The guard makes repeated renders and StrictMode's
  // double effect harmless.
  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) {
      dialog.showModal()
      initialFocusRef?.current?.focus()
    }
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [open, initialFocusRef])

  // Escape: keep the dialog open and let the parent decide.
  const handleCancel = (event) => {
    event.preventDefault()
    onCloseRef.current?.()
  }

  // A native close the parent did not request (for example <form
  // method="dialog">, or the browser closing it on a repeated Escape) must still
  // reach the parent so its state does not say "open" for a closed dialog.
  // The browser fires `close` asynchronously, so a dialog that was closed and
  // reopened in the meantime (StrictMode's effect cycle) is ignored.
  const handleClose = () => {
    if (openRef.current && !dialogRef.current.open) onCloseRef.current?.()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancel}
      onClose={handleClose}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${size === 'lg' ? 'max-w-[37rem]' : 'max-w-xl'} flex-col rounded-2xl border border-border bg-surface p-0 font-ui text-fg shadow-xl backdrop:bg-fg/50 open:flex`}
    >
      {open && (
        <>
          <div className="flex shrink-0 items-start gap-4 px-7 pt-7">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-xl font-semibold break-words">
                {title}
              </h2>
              {description && (
                <p
                  id={descriptionId}
                  className="mt-1 text-sm break-words text-fg-muted"
                >
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                aria-label={closeLabel}
                onClick={() => onClose?.()}
                className="-mt-1 -mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-fg-secondary hover:bg-page active:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 py-5">
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-border px-7 py-4">
              {footer}
            </div>
          )}
        </>
      )}
    </dialog>
  )
}

export default Dialog
