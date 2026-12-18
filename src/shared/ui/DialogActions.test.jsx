import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import DialogActions from '@/shared/ui/DialogActions'

describe('DialogActions', () => {
  it('submits the surrounding form and cancels', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((e) => e.preventDefault())
    const onCancel = vi.fn()
    render(
      <form onSubmit={onSubmit}>
        <DialogActions onCancel={onCancel} submitLabel="Save" />
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('runs onSubmit for a dialog without a form, and does not submit a form', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <DialogActions
        onCancel={() => {}}
        onSubmit={onSubmit}
        submitLabel="Delete"
        danger
      />,
    )
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute(
      'type',
      'button',
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('announces an error, disables and shows loading', () => {
    const { rerender } = render(
      <DialogActions
        onCancel={() => {}}
        submitLabel="Go"
        error="Nope."
        disabled
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Nope.')
    expect(screen.getByRole('button', { name: 'Go' })).toBeDisabled()
    rerender(<DialogActions onCancel={() => {}} submitLabel="Go" isLoading />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })
})
