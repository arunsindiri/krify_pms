import ErrorState from '@/shared/ui/ErrorState'

// Application-level fallback shown by ErrorBoundary. It must keep working when
// the rest of the app cannot render, so it depends only on React and the UI
// components: no Redux, TanStack Query, or Router context. The message is
// deliberately generic; no error details are displayed.
function ErrorFallback({ onReset }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-4 py-8">
      <div className="w-full max-w-xl">
        <ErrorState
          headingLevel={1}
          title="Something went wrong"
          message="An unexpected error occurred while displaying this page. Please try again."
          onRetry={onReset}
        />
      </div>
    </main>
  )
}

export default ErrorFallback
