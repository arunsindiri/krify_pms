import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'
import { queryClient } from '@/shared/lib/query/queryClient'
import { store } from '@/app/store/store'

// Application-wide provider composition. Configuration lives elsewhere: the
// store in `app/store/store.js` and the client in `shared/lib/query/queryClient.js` are
// module-level singletons, so nothing is created while rendering.
// The router follows Vite's `base` (BASE_URL), so the app also works under a
// sub-path such as GitHub Pages' /<repository>/; normally it is `/`.
const BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'
function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={BASENAME}>{children}</BrowserRouter>
        {import.meta.env.DEV && (
          <ReactQueryDevtools
            initialIsOpen={false}
            buttonPosition="bottom-left"
          />
        )}
      </QueryClientProvider>
    </Provider>
  )
}

export default AppProviders
