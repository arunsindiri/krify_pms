import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ME_QUERY_KEY } from '@/modules/auth'
import { ME } from '@/modules/auth/testUtils'
import { queryClient } from '@/shared/lib/query/queryClient'

// Imports the real entry point, so it mounts the actual composition
// (StrictMode > ErrorBoundary > AppProviders > App) into #root. The stylesheet
// import is processed by Vitest's CSS handling; real styling is not verified
// here (jsdom does not lay out CSS).
afterEach(() => {
  document.body.innerHTML = ''
})

describe('main entry point', () => {
  it('mounts the full application into #root', async () => {
    // The application guards its routes with the session, which lives in the
    // shared query cache; seed it instead of calling a backend.
    queryClient.setQueryData(ME_QUERY_KEY, ME)
    document.body.innerHTML = '<div id="root"></div>'
    await import('@/app/main')
    expect(
      await screen.findByRole('heading', {
        name: /^Good (morning|afternoon|evening), /,
      }),
    ).toBeInTheDocument()
    expect(document.getElementById('root')).toContainElement(
      screen.getByRole('main'),
    )
  })
})
