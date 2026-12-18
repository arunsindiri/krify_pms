import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/app/App'
import ErrorBoundary from '@/shared/lib/error/ErrorBoundary'
import AppProviders from '@/app/providers/AppProviders'
import '@/shared/styles/index.css'

function render() {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ErrorBoundary>
        <AppProviders>
          <App />
        </AppProviders>
      </ErrorBoundary>
    </StrictMode>,
  )
}

// Public demo build only (`npm run build:demo`): answer the API from the
// development fixture backend before anything renders. Both conditions are
// compile-time constants, so a production build drops this import.
if (import.meta.env.DEV && import.meta.env.VITE_DEMO === 'true') {
  import('@/dev/demo/installDemoBackend').then(render)
} else {
  render()
}
