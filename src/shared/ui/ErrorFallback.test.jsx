import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ErrorFallback from '@/shared/ui/ErrorFallback'

describe('ErrorFallback', () => {
  // Rendered with no providers at all: it must not need Redux, TanStack
  // Query, or React Router context, because it is shown when those cannot render.
  it('renders without any provider or router context', () => {
    expect(() => render(<ErrorFallback onReset={() => {}} />)).not.toThrow()
  })

  it('shows a user-friendly page heading inside a main landmark', () => {
    render(<ErrorFallback onReset={() => {}} />)
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument()
  })

  it('shows a short, generic, non-technical message', () => {
    render(<ErrorFallback onReset={() => {}} />)
    const text = screen.getByRole('alert').textContent
    expect(text).toMatch(/unexpected error/i)
    expect(text).not.toMatch(/stack|undefined|TypeError|Error:|at \S+:\d+/)
  })

  it('offers an accessible Try again action that calls onReset', async () => {
    const onReset = vi.fn()
    const user = userEvent.setup()
    render(<ErrorFallback onReset={onReset} />)
    await user.tab()
    const button = screen.getByRole('button', { name: 'Try again' })
    expect(button).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.click(button)
    expect(onReset).toHaveBeenCalledTimes(2)
  })

  it('does not reset by itself', () => {
    const onReset = vi.fn()
    render(<ErrorFallback onReset={onReset} />)
    expect(onReset).not.toHaveBeenCalled()
  })
})
