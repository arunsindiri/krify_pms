import { StrictMode, useRef, useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Dialog from '@/shared/ui/Dialog'

const flush = () => act(async () => {})

function Controlled({ initialOpen = false, ...props }) {
  const [open, setOpen] = useState(initialOpen)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Title"
        {...props}
      >
        <p>Body</p>
      </Dialog>
    </>
  )
}

const dialogElement = () => document.querySelector('dialog')

describe('Dialog', () => {
  describe('rendering', () => {
    it('renders closed with no content while open is false', () => {
      render(
        <Dialog open={false} onClose={() => {}} title="Title">
          Body
        </Dialog>,
      )
      expect(dialogElement()).not.toHaveAttribute('open')
      expect(screen.queryByText('Body')).not.toBeInTheDocument()
      expect(screen.queryByText('Title')).not.toBeInTheDocument()
    })

    it('opens as a modal dialog named by its title and linked to its description', () => {
      render(
        <Dialog
          open
          onClose={() => {}}
          title="Create"
          description="Fill this in"
        >
          Body
        </Dialog>,
      )
      const dialog = screen.getByRole('dialog', { name: 'Create' })
      expect(dialog).toBe(dialogElement())
      expect(dialog).toHaveAttribute('open')
      expect(dialog).toHaveAccessibleDescription('Fill this in')
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
        'Create',
      )
    })

    it('has no description link when there is no description', () => {
      render(
        <Dialog open onClose={() => {}} title="Create">
          Body
        </Dialog>,
      )
      expect(dialogElement()).not.toHaveAttribute('aria-describedby')
    })

    it('composes header, scrollable content and footer', () => {
      render(
        <Dialog
          open
          onClose={() => {}}
          title="T"
          footer={<button>Save</button>}
        >
          <p>Content</p>
        </Dialog>,
      )
      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
      const content = screen.getByText('Content').parentElement
      expect(content).toHaveClass('overflow-y-auto', 'min-h-0', 'flex-1')
    })

    it('limits its size to the viewport so long content scrolls inside', () => {
      render(
        <Dialog open onClose={() => {}} title="T">
          x
        </Dialog>,
      )
      expect(dialogElement()).toHaveClass(
        'max-h-[calc(100dvh-2rem)]',
        'w-[calc(100%-2rem)]',
        'max-w-xl',
      )
    })

    it('renders no footer element without a footer', () => {
      const { container } = render(
        <Dialog open onClose={() => {}} title="T">
          x
        </Dialog>,
      )
      expect(container.querySelector('.border-t')).not.toBeInTheDocument()
    })
  })

  describe('closing', () => {
    it('shows a named close button that asks to close', async () => {
      const actor = userEvent.setup()
      const onClose = vi.fn()
      render(
        <Dialog open onClose={onClose} title="T">
          x
        </Dialog>,
      )
      await actor.click(screen.getByRole('button', { name: 'Close' }))
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('supports a custom close label and no close button', () => {
      const { rerender } = render(
        <Dialog open onClose={() => {}} title="T" closeLabel="Dismiss">
          x
        </Dialog>,
      )
      expect(
        screen.getByRole('button', { name: 'Dismiss' }),
      ).toBeInTheDocument()
      rerender(
        <Dialog open onClose={() => {}} title="T" showCloseButton={false}>
          x
        </Dialog>,
      )
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('treats Escape (the cancel event) as a request, not a close', () => {
      const onClose = vi.fn()
      render(
        <Dialog open onClose={onClose} title="T">
          x
        </Dialog>,
      )
      const cancel = new Event('cancel', { cancelable: true })
      fireEvent(dialogElement(), cancel)
      expect(cancel.defaultPrevented).toBe(true)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(dialogElement()).toHaveAttribute('open')
    })

    it('stays open when the parent ignores the request (controlled)', async () => {
      const onClose = vi.fn()
      render(
        <Dialog open onClose={onClose} title="T">
          x
        </Dialog>,
      )
      fireEvent(dialogElement(), new Event('cancel', { cancelable: true }))
      await flush()
      expect(dialogElement()).toHaveAttribute('open')
    })

    it('closes when the parent sets open to false, and does not call onClose for that', async () => {
      const onClose = vi.fn()
      const { rerender } = render(
        <Dialog open onClose={onClose} title="T">
          Body
        </Dialog>,
      )
      rerender(
        <Dialog open={false} onClose={onClose} title="T">
          Body
        </Dialog>,
      )
      await flush()
      expect(dialogElement()).not.toHaveAttribute('open')
      expect(screen.queryByText('Body')).not.toBeInTheDocument()
      expect(onClose).not.toHaveBeenCalled()
    })

    it('reports a native close the parent did not request', async () => {
      const onClose = vi.fn()
      render(
        <Dialog open onClose={onClose} title="T">
          x
        </Dialog>,
      )
      act(() => {
        dialogElement().removeAttribute('open') // e.g. <form method="dialog">
        dialogElement().dispatchEvent(new Event('close'))
      })
      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('uses the latest onClose without reopening', async () => {
      const first = vi.fn()
      const second = vi.fn()
      const { rerender } = render(
        <Dialog open onClose={first} title="T">
          x
        </Dialog>,
      )
      rerender(
        <Dialog open onClose={second} title="T">
          x
        </Dialog>,
      )
      fireEvent(dialogElement(), new Event('cancel', { cancelable: true }))
      expect(first).not.toHaveBeenCalled()
      expect(second).toHaveBeenCalledTimes(1)
    })
  })

  describe('lifecycle', () => {
    it('opens and closes repeatedly without errors or stale content', async () => {
      const actor = userEvent.setup()
      render(<Controlled />)
      for (let i = 0; i < 5; i += 1) {
        await actor.click(screen.getByRole('button', { name: 'Open' }))
        expect(dialogElement()).toHaveAttribute('open')
        expect(screen.getByText('Body')).toBeInTheDocument()
        await actor.click(screen.getByRole('button', { name: 'Close' }))
        await flush()
        expect(dialogElement()).not.toHaveAttribute('open')
        expect(screen.queryByText('Body')).not.toBeInTheDocument()
      }
    })

    it('calls showModal once per opening and ignores re-renders while open', () => {
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
      const { rerender } = render(
        <Dialog open onClose={() => {}} title="T">
          x
        </Dialog>,
      )
      rerender(
        <Dialog open onClose={() => {}} title="T2">
          x
        </Dialog>,
      )
      expect(showModal).toHaveBeenCalledTimes(1)
    })

    it('works under React StrictMode and does not report a close it did not cause', async () => {
      const onClose = vi.fn()
      render(
        <StrictMode>
          <Dialog open onClose={onClose} title="Strict">
            Body
          </Dialog>
        </StrictMode>,
      )
      await flush()
      expect(screen.getByRole('dialog', { name: 'Strict' })).toHaveAttribute(
        'open',
      )
      expect(onClose).not.toHaveBeenCalled()
    })

    it('closes the native dialog when unmounted while open', async () => {
      const close = vi.spyOn(HTMLDialogElement.prototype, 'close')
      const { unmount } = render(
        <Dialog open onClose={() => {}} title="T">
          x
        </Dialog>,
      )
      unmount()
      expect(close).toHaveBeenCalled()
    })
  })

  describe('focus', () => {
    function WithField() {
      const ref = useRef(null)
      return (
        <Dialog open onClose={() => {}} title="Form" initialFocusRef={ref}>
          <label>
            Name
            <input ref={ref} />
          </label>
        </Dialog>
      )
    }

    it('moves focus to the element named by initialFocusRef', () => {
      render(<WithField />)
      expect(screen.getByLabelText('Name')).toHaveFocus()
    })

    it('leaves the choice to the browser without initialFocusRef', () => {
      render(
        <Dialog open onClose={() => {}} title="T">
          <input aria-label="Field" />
        </Dialog>,
      )
      expect(screen.getByLabelText('Field')).not.toHaveFocus()
    })

    it('puts the close button before the content in the keyboard order', async () => {
      const actor = userEvent.setup()
      render(
        <Dialog open onClose={() => {}} title="T">
          <input aria-label="Field" />
        </Dialog>,
      )
      await actor.tab()
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
      await actor.tab()
      expect(screen.getByLabelText('Field')).toHaveFocus()
    })
  })
})
