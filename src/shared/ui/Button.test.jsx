import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Button from '@/shared/ui/Button'

function FormWithButton({ onSubmit, children }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(event)
      }}
    >
      <input aria-label="Name" defaultValue="initial" />
      {children}
    </form>
  )
}

describe('Button', () => {
  it('renders a native button named by its children', () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('defaults to type="button" so it never submits a form by accident', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <FormWithButton onSubmit={onSubmit}>
        <Button>Plain</Button>
      </FormWithButton>,
    )
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
    await user.click(screen.getByRole('button'))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits a form when type="submit" is explicit', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <FormWithButton onSubmit={onSubmit}>
        <Button type="submit">Send</Button>
      </FormWithButton>,
    )
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('submits on Enter inside a field when it is the form submit button', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <FormWithButton onSubmit={onSubmit}>
        <Button type="submit">Send</Button>
      </FormWithButton>,
    )
    await user.type(screen.getByRole('textbox', { name: 'Name' }), '{Enter}')
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('resets a form when type="reset"', async () => {
    const user = userEvent.setup()
    render(
      <FormWithButton onSubmit={vi.fn()}>
        <Button type="reset">Reset</Button>
      </FormWithButton>,
    )
    const field = screen.getByRole('textbox', { name: 'Name' })
    await user.type(field, ' changed')
    expect(field).toHaveValue('initial changed')
    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(field).toHaveValue('initial')
  })

  it.each([
    ['primary', 'sm'],
    ['secondary', 'md'],
    ['danger', 'lg'],
  ])('renders the %s variant at size %s', (variant, size) => {
    render(
      <Button variant={variant} size={size}>
        Action
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Action' })).toBeEnabled()
  })

  it('falls back to the default look for an unknown variant or size', () => {
    render(
      <Button variant="nope" size="nope">
        Fallback
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Fallback' })).toBeInTheDocument()
  })

  it('calls onClick with the click event', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Button onClick={onClick}>Go</Button>)
    await user.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0][0].type).toBe('click')
  })

  it('activates from the keyboard with Enter and Space', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Button onClick={onClick}>Go</Button>)
    await user.tab()
    expect(screen.getByRole('button')).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('ignores interaction when disabled', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(
      <Button disabled onClick={onClick}>
        Off
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Off' })
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  describe('loading', () => {
    it('keeps its accessible name and announces busy and disabled state', () => {
      render(<Button isLoading>Saving</Button>)
      const button = screen.getByRole('button', { name: 'Saving' })
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toHaveAttribute('aria-disabled', 'true')
    })

    it('ignores clicks without calling onClick', async () => {
      const onClick = vi.fn()
      const user = userEvent.setup()
      render(
        <Button isLoading onClick={onClick}>
          Saving
        </Button>,
      )
      await user.click(screen.getByRole('button'))
      expect(onClick).not.toHaveBeenCalled()
    })

    it('does not submit a form by click or by Enter', async () => {
      const onSubmit = vi.fn()
      const user = userEvent.setup()
      render(
        <FormWithButton onSubmit={onSubmit}>
          <Button type="submit" isLoading>
            Sending
          </Button>
        </FormWithButton>,
      )
      await user.click(screen.getByRole('button'))
      await user.type(screen.getByRole('textbox', { name: 'Name' }), '{Enter}')
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('stays focusable so keyboard focus is not lost', async () => {
      const user = userEvent.setup()
      render(<Button isLoading>Saving</Button>)
      await user.tab()
      expect(screen.getByRole('button')).toHaveFocus()
    })

    it('overrides a caller-supplied aria-busy or aria-disabled while loading', () => {
      render(
        <Button isLoading aria-busy="false" aria-disabled="false">
          Saving
        </Button>,
      )
      const button = screen.getByRole('button')
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toHaveAttribute('aria-disabled', 'true')
    })

    it('uses a decorative spinner, so it is not announced twice', () => {
      render(<Button isLoading>Saving</Button>)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('does not set busy state when not loading, and passes caller aria through', () => {
      render(<Button aria-disabled="true">Idle</Button>)
      const button = screen.getByRole('button')
      expect(button).not.toHaveAttribute('aria-busy')
      expect(button).toHaveAttribute('aria-disabled', 'true')
    })
  })

  it('forwards a ref to the native button', () => {
    const ref = createRef()
    render(<Button ref={ref}>Ref</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('passes native attributes through and appends className', () => {
    render(
      <Button id="b1" data-testid="btn" name="act" className="w-full">
        Attrs
      </Button>,
    )
    const button = screen.getByTestId('btn')
    expect(button).toHaveAttribute('id', 'b1')
    expect(button).toHaveAttribute('name', 'act')
    expect(button).toHaveClass('w-full')
  })
})
