import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAnchoredPosition } from '@/shared/ui/useAnchoredPosition'
import { ChevronRight } from 'lucide-react'

// Generic action menu (WAI-ARIA menu button pattern) and its popup list.
// - `Menu`: a trigger button (render it with `renderTrigger`) that opens the
//   list below it.
// - `MenuList`: the popup itself, also used directly for a context menu at
//   fixed viewport coordinates (`position`).
// Items: { id, label, icon?, onSelect?, danger?, disabled?, checked?,
//   hint?, separatorBefore?, children? }. An item with `children` (more items,
//   one level) opens a submenu beside it: on hover, click or ArrowRight. Arrow keys, Home and End move, Enter and Space
// choose, Escape and Tab close, an outside click closes. Choosing an item
// closes the menu and calls `onSelect`. The menu holds no data and no state of
// the caller.

function Row({ item, onActivate, hasSub, expanded }) {
  const Icon = item.icon
  const role = item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'
  return (
    <button
      type="button"
      role={role}
      aria-checked={item.checked}
      aria-disabled={item.disabled || undefined}
      aria-haspopup={hasSub ? 'menu' : undefined}
      aria-expanded={hasSub ? expanded : undefined}
      data-submenu={hasSub ? 'true' : undefined}
      tabIndex={-1}
      title={item.hint}
      onClick={onActivate}
      className={`flex w-full items-center gap-2 px-3 py-1.5 text-left focus-visible:bg-page focus-visible:outline-none ${
        item.disabled
          ? 'cursor-not-allowed text-fg-muted'
          : item.danger
            ? 'text-danger hover:bg-danger-subtle focus-visible:bg-danger-subtle'
            : item.active
              ? 'bg-brand-subtle text-brand'
              : 'text-fg hover:bg-page'
      }`}
    >
      <span
        className="flex size-4 shrink-0 items-center justify-center"
        aria-hidden="true"
      >
        {item.checked ? (
          '✓'
        ) : Icon ? (
          <Icon className="size-4 text-fg-muted" />
        ) : null}
      </span>
      <span className="flex-1">{item.label}</span>
      {hasSub && (
        <ChevronRight className="size-4 text-fg-muted" aria-hidden="true" />
      )}
    </button>
  )
}

// A submenu opens to the right of its item, or to the left when it would leave the window.
function flipIfClipped(node) {
  if (!node) return
  const box = node.getBoundingClientRect()
  if (box.right > window.innerWidth - 8) {
    node.style.left = 'auto'
    node.style.right = '100%'
    node.style.marginLeft = '0'
    node.style.marginRight = '0.25rem'
  }
}

function MenuItems({ items, openSub, setOpenSub, onClose, nested = false }) {
  return items.map((item) => {
    const hasSub = Boolean(item.children?.length) && !item.disabled
    return (
      <div
        key={item.id}
        className={hasSub ? 'relative' : undefined}
        onMouseEnter={
          nested ? undefined : () => setOpenSub(hasSub ? item.id : null)
        }
      >
        {item.separatorBefore && (
          <div role="separator" className="my-1 border-t border-border" />
        )}
        <Row
          item={item}
          hasSub={hasSub}
          expanded={hasSub ? openSub === item.id : undefined}
          onActivate={() => {
            if (item.disabled) return
            if (hasSub) {
              setOpenSub(item.id)
              requestAnimationFrame(() => {
                document
                  .querySelector('[data-submenu][aria-expanded="true"]')
                  ?.parentElement.querySelector(
                    '[role="menu"] > div > [role^="menuitem"]:not([aria-disabled="true"])',
                  )
                  ?.focus()
              })
              return
            }
            onClose(true)
            item.onSelect?.()
          }}
        />
        {hasSub && openSub === item.id && (
          <div
            role="menu"
            aria-label={item.label}
            ref={flipIfClipped}
            className="absolute top-0 left-full z-50 ml-1 min-w-44 rounded-lg border border-border bg-surface py-1 text-sm shadow-lg"
          >
            <MenuItems
              items={item.children}
              openSub={null}
              setOpenSub={() => {}}
              onClose={onClose}
              nested
            />
          </div>
        )}
      </div>
    )
  })
}

export function MenuList({
  id,
  items,
  label,
  onClose,
  position,
  getAnchor,
  align = 'end',
  ignoreRef,
  className = '',
}) {
  const ref = useRef(null)
  // Placed next to `getAnchor` (a menu button) by the shared floating-position
  // rules, or at the fixed point `position` (a context menu).
  const placed = useAnchoredPosition(ref, getAnchor ?? (() => null), align)
  const ready = position ? true : Boolean(placed)
  const [openSub, setOpenSub] = useState(null)
  const enabled = items.filter((item) => !item.disabled)

  useEffect(() => {
    const buttons = ref.current?.querySelectorAll(
      '[role^="menuitem"]:not([aria-disabled="true"])',
    )
    buttons?.[0]?.focus()
  }, [ready]) // a menu placed next to its anchor is hidden until measured
  useEffect(() => {
    const away = (event) => {
      // A press on the trigger is left to the trigger's own click handler;
      // closing here as well would make that click reopen the menu.
      if (ignoreRef?.current?.contains(event.target)) return
      if (ref.current && !ref.current.contains(event.target)) onClose(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [onClose, ignoreRef])

  function onKeyDown(event) {
    // keys act on the menu (or submenu) that holds the focus
    const current = document.activeElement
    const menu = current?.closest?.('[role="menu"]') ?? ref.current
    const buttons = [
      ...menu.querySelectorAll(
        ':scope > div > [role^="menuitem"]:not([aria-disabled="true"])',
      ),
    ]
    const at = buttons.indexOf(current)
    const move = (index) => {
      event.preventDefault()
      buttons[(index + buttons.length) % buttons.length]?.focus()
    }
    if (event.key === 'ArrowDown') move(at + 1)
    else if (event.key === 'ArrowUp') move(at - 1)
    else if (event.key === 'Home') move(0)
    else if (event.key === 'End') move(buttons.length - 1)
    else if (event.key === 'ArrowRight' && current?.dataset.submenu) {
      event.preventDefault()
      current.click()
    } else if (event.key === 'ArrowLeft' && menu !== ref.current) {
      event.preventDefault()
      event.stopPropagation()
      menu.parentElement.querySelector('[data-submenu]')?.focus()
      setOpenSub(null)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onClose(true)
    } else if (event.key === 'Tab') onClose(false)
  }

  const style = position
    ? { position: 'fixed', left: position.x, top: position.y }
    : {
        position: 'fixed',
        top: placed?.top ?? 0,
        left: placed?.left ?? 0,
        visibility: placed ? 'visible' : 'hidden',
      }
  const menu = (
    <div
      ref={ref}
      id={id}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      style={style}
      className={`z-50 min-w-56 rounded-lg border border-border bg-surface py-1 text-sm shadow-lg ${className}`}
    >
      <MenuItems
        items={items}
        openSub={openSub}
        setOpenSub={setOpenSub}
        onClose={onClose}
      />
      {enabled.length === 0 && (
        <p className="px-3 py-2 text-fg-muted">Nothing to do here.</p>
      )}
    </div>
  )
  if (position) return menu
  // Above the page, so no scroll area or grid cell clips it; inside an open
  // modal dialog when the anchor is in one (a dialog is in the top layer, above
  // anything in <body>).
  return createPortal(
    menu,
    getAnchor?.()?.closest('dialog[open]') ?? document.body,
  )
}

/**
 * @param {object} props
 * @param {(trigger: object) => import('react').ReactNode} props.renderTrigger
 *   Receives the props to spread on the trigger button.
 * @param {object[]} props.items
 * @param {string} props.label Accessible name of the menu.
 * @param {'start' | 'end'} [props.align] Which edge of the anchor the menu lines up with (default `end`: it opens leftwards from a trigger on the right).
 * @param {() => Element | null} [props.getAnchor] The element to sit under, when the trigger is part of a larger control (default: the trigger itself).
 */
function Menu({ renderTrigger, items, label, align = 'end', getAnchor }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const triggerRef = useRef(null)
  const wrapperRef = useRef(null)
  // by default the menu sits under its own trigger; a caller whose trigger is
  // part of a group (a split button) passes the group as the anchor
  const anchor = () => (getAnchor ? getAnchor() : wrapperRef.current)
  const close = (restoreFocus) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }
  return (
    <div ref={wrapperRef} className="relative inline-block">
      {renderTrigger({
        ref: triggerRef,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
        onClick: () => setOpen((value) => !value),
      })}
      {open && (
        <MenuList
          id={id}
          items={items}
          label={label}
          onClose={close}
          getAnchor={anchor}
          align={align}
          ignoreRef={triggerRef}
        />
      )}
    </div>
  )
}

export default Menu
