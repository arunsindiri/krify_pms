import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'

// Shared by the auth tests (not production code). A fresh QueryClient per test,
// with no retries so failures are immediate.
export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

export const ME = Object.freeze({
  user: { id: 'u-1', email: 'jane@example.test', displayName: 'Jane Doe' },
  organisation: { id: 'o-1', name: 'Org' },
  organisationRole: null,
  permissions: [],
})

function Location() {
  const location = useLocation()
  return createElement(
    'p',
    { 'data-testid': 'location' },
    `${location.pathname}${location.search}`,
  )
}

export function renderWithProviders(ui, { path = '/', state, client } = {}) {
  const queryClient = client ?? makeQueryClient()
  const entry = state ? { pathname: path, state } : path
  return {
    queryClient,
    ...render(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(
          MemoryRouter,
          { initialEntries: [entry] },
          ui,
          createElement(Location),
        ),
      ),
    ),
  }
}

/** An Axios-shaped HTTP error with a backend error body. */
export function httpError(status, code) {
  const error = new Error(`Request failed with status code ${status}`)
  error.isAxiosError = true
  error.response = {
    status,
    data: code
      ? { error: { code, message: 'server text', requestId: 'r' } }
      : {},
  }
  return error
}
