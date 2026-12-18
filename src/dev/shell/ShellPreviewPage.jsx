import { Link } from 'react-router'

// DEVELOPMENT-ONLY content for the application shell preview
// (/__preview/shell). The shell itself is the real production MainLayout,
// rendered without the authentication guard and without a user, so its header
// shows the same "not available" controls as it does for any screen that has
// no user data. Nothing here signs anyone in, fakes a session or user, or
// changes how production routes are protected: the route exists only under
// `vite` and is removed from production builds. Use it to build and review
// screens inside the real layout while the backend is unavailable; real
// screens are mounted at their own routes behind the guard.
function ShellPreviewPage() {
  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-fg">
        Application shell preview (development only)
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-fg-muted">
        The production application shell with an empty content area.
        Authentication is not involved here; protected routes still require a
        real session.
      </p>
      <ul className="mt-4 list-disc pl-5 text-sm text-fg-secondary">
        <li>
          <Link className="text-brand underline" to="/login">
            Login page
          </Link>
        </li>
        <li>
          <Link className="text-brand underline" to="/__preview">
            Component preview
          </Link>
        </li>
        <li>
          <Link className="text-brand underline" to="/__preview/data-grid">
            DataGrid and TaskGrid preview
          </Link>
        </li>
      </ul>
    </div>
  )
}

export default ShellPreviewPage
