import { Link } from 'react-router'
import { ROUTE_PATHS } from '@/app/routes/routePaths'

function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <section className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold text-slate-500">Error 404</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-3 text-base text-slate-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to={ROUTE_PATHS.HOME}
          className="mt-6 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Back to Home
        </Link>
      </section>
    </main>
  )
}

export default NotFoundPage
