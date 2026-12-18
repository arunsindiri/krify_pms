import { render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from '@/app/App'
import { ME_QUERY_KEY } from '@/modules/auth'
import { ME, makeQueryClient } from '@/modules/auth/testUtils'

// App only renders the routes; the router itself comes from AppProviders.
describe('App', () => {
  it('renders the route for the current location', async () => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', {
        name: /^Good (morning|afternoon|evening), Jane!/,
      }),
    ).toBeInTheDocument()
  })

  it('renders the 404 page for an unknown location', () => {
    render(
      <MemoryRouter initialEntries={['/unknown']}>
        <App />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
  })
})
