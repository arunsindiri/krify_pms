import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ErrorBoundary from '@/shared/lib/error/ErrorBoundary'

const SECRET_MESSAGE = 'SECRET_TOKEN_abc123 at /internal/db/users.sql'

// Controlled failure: a child that throws while `failure.active` is true.
const failure = { active: false }
const recordThrow = vi.fn()

function Child() {
  if (failure.active) {
    recordThrow()
    throw new Error(SECRET_MESSAGE)
  }
  return <p>Healthy content</p>
}

afterEach(() => {
  failure.active = false
  recordThrow.mockClear()
})

// React reports every caught error with console.error. That is expected for
// these deliberate failures, so it is silenced only inside the tests that call
// this helper (restoreMocks undoes it after each test), and callers assert it
// was reported so a genuinely unexpected failure would still be visible.
function expectReactToReportCaughtError() {
  return vi.spyOn(console, 'error').mockImplementation(() => {})
}

describe('ErrorBoundary', () => {
  it('renders its children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Healthy content')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the fallback instead of a blank page when a descendant fails to render', () => {
    const consoleError = expectReactToReportCaughtError()
    failure.active = true
    render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    )
    expect(
      screen.getByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.queryByText('Healthy content')).not.toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()
  })

  it('does not display technical error details to the user', () => {
    expectReactToReportCaughtError()
    failure.active = true
    const { container } = render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    )
    expect(container).not.toHaveTextContent('SECRET_TOKEN')
    expect(container).not.toHaveTextContent('/internal')
    expect(container).not.toHaveTextContent('Error:')
  })

  it('renders its fallback without any application providers', () => {
    expectReactToReportCaughtError()
    failure.active = true
    // No Redux Provider, QueryClientProvider, or Router anywhere in the tree.
    expect(() =>
      render(
        <ErrorBoundary>
          <Child />
        </ErrorBoundary>,
      ),
    ).not.toThrow()
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('recovers when Try again is pressed and the cause has been removed', async () => {
    expectReactToReportCaughtError()
    const user = userEvent.setup()
    failure.active = true
    render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    )
    failure.active = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('Healthy content')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('returns to the fallback when the failure persists, without looping', async () => {
    expectReactToReportCaughtError()
    const user = userEvent.setup()
    failure.active = true
    render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    )
    const throwsBeforeRetry = recordThrow.mock.calls.length

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    const throwsAfterRetry = recordThrow.mock.calls.length
    expect(throwsAfterRetry).toBeGreaterThan(throwsBeforeRetry)

    // Nothing retries on its own: the count stays put once the UI has settled.
    await act(async () => {})
    expect(recordThrow).toHaveBeenCalledTimes(throwsAfterRetry)
  })

  it('does not reload the page or navigate when recovering', async () => {
    expectReactToReportCaughtError()
    const user = userEvent.setup()
    const before = window.location.href
    failure.active = true
    render(
      <ErrorBoundary>
        <Child />
      </ErrorBoundary>,
    )
    failure.active = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(window.location.href).toBe(before)
  })

  it('catches a failure that happens after the first successful render', async () => {
    expectReactToReportCaughtError()
    function LateFailure() {
      const [fail, setFail] = useState(false)
      if (fail) throw new Error(SECRET_MESSAGE)
      return (
        <button type="button" onClick={() => setFail(true)}>
          Break it
        </button>
      )
    }
    const user = userEvent.setup()
    render(
      <ErrorBoundary>
        <LateFailure />
      </ErrorBoundary>,
    )
    // Throwing during a re-render (not in the event handler itself) is caught.
    await user.click(screen.getByRole('button', { name: 'Break it' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('does not catch errors thrown inside event handlers (documented limitation)', async () => {
    const user = userEvent.setup()
    const errors = []
    const onWindowError = (event) => {
      event.preventDefault()
      errors.push(event.error?.message ?? event.message)
    }
    window.addEventListener('error', onWindowError)
    try {
      render(
        <ErrorBoundary>
          <button
            type="button"
            onClick={() => {
              throw new Error('handler failure')
            }}
          >
            Throw in handler
          </button>
        </ErrorBoundary>,
      )
      await user.click(screen.getByRole('button', { name: 'Throw in handler' }))
    } finally {
      window.removeEventListener('error', onWindowError)
    }
    // The boundary did not render its fallback: the page content is intact.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Throw in handler' }),
    ).toBeInTheDocument()
    expect(errors.some((message) => message.includes('handler failure'))).toBe(
      true,
    )
  })
})
