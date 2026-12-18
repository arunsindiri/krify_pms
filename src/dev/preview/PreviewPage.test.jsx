import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import PreviewPage from '@/dev/preview/PreviewPage'

describe('PreviewPage (development only)', () => {
  it('states that it is development only and shows every section', () => {
    render(<PreviewPage />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Component preview' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Not available in production builds/),
    ).toBeInTheDocument()
    for (const name of [
      'Badge',
      'Avatar',
      'Dialog',
      'Button',
      'Form controls',
      'Feedback',
    ]) {
      expect(
        screen.getByRole('heading', { level: 2, name }),
      ).toBeInTheDocument()
    }
  })

  it('shows every badge variant', () => {
    render(<PreviewPage />)
    for (const label of [
      'Neutral',
      'In Progress',
      'On Time',
      'At Risk',
      'Delayed',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('shows avatars with an image, initials and a failed image', () => {
    render(<PreviewPage />)
    expect(
      screen.getAllByRole('img', { name: 'Asha Singh' }).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('img', { name: 'Neha Patel' })[0],
    ).toHaveTextContent('NP')
  })

  it('opens and closes each dialog demo', async () => {
    const actor = userEvent.setup()
    render(<PreviewPage />)
    for (const [button, title] of [
      ['Basic dialog', 'Basic dialog'],
      ['Form dialog (initial focus)', 'Form dialog'],
      ['Long content', /very long title/],
      ['No close button, no footer', 'No close button, no footer'],
    ]) {
      await actor.click(screen.getByRole('button', { name: button }))
      const dialog = screen.getByRole('dialog', { name: title })
      expect(dialog).toHaveAttribute('open')
      await actor.click(
        within(dialog).queryByRole('button', { name: 'Close' }) ??
          within(dialog).getByRole('button', {
            name: /Done|Close from content/,
          }),
      )
      expect(document.querySelector('dialog[open]')).toBeNull()
    }
  })

  it('focuses the first field of the form dialog', async () => {
    const actor = userEvent.setup()
    render(<PreviewPage />)
    await actor.click(
      screen.getByRole('button', { name: 'Form dialog (initial focus)' }),
    )
    expect(screen.getByLabelText('Name')).toHaveFocus()
  })

  it('has a working retry button in the error state demo', async () => {
    const actor = userEvent.setup()
    render(<PreviewPage />)
    await actor.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
