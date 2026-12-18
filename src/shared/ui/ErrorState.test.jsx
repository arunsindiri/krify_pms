import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ErrorState from '@/shared/ui/ErrorState'

describe('ErrorState', () => {
  it('shows a generic default title and message', () => {
    render(<ErrorState />)
    expect(
      screen.getByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('An unexpected error occurred. Please try again.'),
    ).toBeInTheDocument()
  })

  it('shows a custom title and message', () => {
    render(
      <ErrorState
        title="Unable to load projects"
        message="Check your connection."
      />,
    )
    expect(
      screen.getByRole('heading', { name: 'Unable to load projects' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Check your connection.')).toBeInTheDocument()
  })

  it('is announced once as an alert', () => {
    render(<ErrorState title="Broken" />)
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent('Broken')
  })

  describe('retry action', () => {
    it('renders a Try again button when onRetry is a function', () => {
      render(<ErrorState onRetry={() => {}} />)
      expect(
        screen.getByRole('button', { name: 'Try again' }),
      ).toBeInTheDocument()
    })

    it('renders no button when onRetry is omitted', () => {
      render(<ErrorState />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('renders no button when onRetry is not a function', () => {
      render(<ErrorState onRetry="refetch" />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('uses a custom retry label as the accessible name', () => {
      render(<ErrorState onRetry={() => {}} retryLabel="Reload projects" />)
      expect(
        screen.getByRole('button', { name: 'Reload projects' }),
      ).toBeInTheDocument()
    })

    it('calls onRetry on click, with no arguments', async () => {
      const onRetry = vi.fn()
      const user = userEvent.setup()
      render(<ErrorState onRetry={onRetry} />)
      await user.click(screen.getByRole('button', { name: 'Try again' }))
      expect(onRetry).toHaveBeenCalledTimes(1)
      expect(onRetry).toHaveBeenCalledWith()
    })

    it('can be activated from the keyboard', async () => {
      const onRetry = vi.fn()
      const user = userEvent.setup()
      render(<ErrorState onRetry={onRetry} />)
      await user.tab()
      expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus()
      await user.keyboard('{Enter}')
      await user.keyboard(' ')
      expect(onRetry).toHaveBeenCalledTimes(2)
    })

    it('does not call onRetry by itself', () => {
      const onRetry = vi.fn()
      render(<ErrorState onRetry={onRetry} />)
      expect(onRetry).not.toHaveBeenCalled()
    })

    it('ignores further clicks while retrying but keeps its name and focus', async () => {
      const onRetry = vi.fn()
      const user = userEvent.setup()
      render(<ErrorState onRetry={onRetry} isRetrying />)
      const button = screen.getByRole('button', { name: 'Try again' })
      expect(button).toHaveAttribute('aria-busy', 'true')
      await user.click(button)
      expect(onRetry).not.toHaveBeenCalled()
      // Still focusable, so keyboard focus is not lost while retrying.
      expect(button).toHaveFocus()
    })
  })

  describe('heading level', () => {
    it('uses an h2 by default', () => {
      render(<ErrorState />)
      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    })

    it('supports another level, such as h1 for a standalone page', () => {
      render(<ErrorState headingLevel={1} />)
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    })

    it('falls back to h2 for an invalid level', () => {
      render(<ErrorState headingLevel={9} />)
      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    })
  })

  it('keeps long unbroken text in the document', () => {
    const long = 'x'.repeat(300)
    render(<ErrorState message={long} />)
    expect(screen.getByText(long)).toBeInTheDocument()
  })

  it('appends a custom className to its container', () => {
    render(<ErrorState className="max-w-sm" />)
    expect(screen.getByRole('alert')).toHaveClass('max-w-sm')
  })

  it('needs no Redux, query, or router context', () => {
    expect(() => render(<ErrorState onRetry={() => {}} />)).not.toThrow()
  })
})
