import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import ShellPreviewPage from './ShellPreviewPage'

describe('ShellPreviewPage', () => {
  it('describes itself as development-only and links to the other previews', () => {
    render(
      <MemoryRouter>
        <ShellPreviewPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', {
        name: /Application shell preview \(development only\)/,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Login page' })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(
      screen.getByRole('link', { name: 'Component preview' }),
    ).toHaveAttribute('href', '/__preview')
    expect(
      screen.getByRole('link', { name: 'DataGrid and TaskGrid preview' }),
    ).toHaveAttribute('href', '/__preview/data-grid')
  })
})
