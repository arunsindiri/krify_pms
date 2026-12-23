import { useState } from 'react'
import { useMatch } from 'react-router'
import WorkspaceSource from '@/app/providers/WorkspaceSourceProvider'
import { buildAppNavigation } from '@/app/layouts/appNavigation'
import MainLayout from '@/app/layouts/MainLayout'
import WorkspaceNav from '@/app/layouts/WorkspaceNav'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import {
  RequireAuth,
  getRoleLabel,
  isAdmin,
  useCurrentUser,
  useSignOut,
} from '@/modules/auth'
import Button from '@/shared/ui/Button'
import Dialog from '@/shared/ui/Dialog'

// The signed-in application shell: the route guard around MainLayout, with the
// header's account button wired to the signed-in user and an account dialog
// that offers sign-out. The user comes from the auth module's single query;
// nothing is copied into state here.
function Shell() {
  const { me } = useCurrentUser()
  // a non-admin on an /admin URL sees the regular shell while the route guard redirects
  const inAdmin = Boolean(useMatch(`${ROUTE_PATHS.ADMIN}/*`)) && isAdmin(me)
  // the Workflow area lists its own pages in the sidebar, not the workspace tree
  const onAutomations = useMatch(ROUTE_PATHS.AUTOMATIONS)
  const onWorkflows = useMatch(ROUTE_PATHS.WORKFLOWS)
  const inWorkflow = Boolean(onAutomations || onWorkflows)
  const { signOut, isSigningOut, errorMessage, clearError } = useSignOut()
  const [isOpen, setIsOpen] = useState(false)

  const close = () => {
    clearError()
    setIsOpen(false)
  }

  // During sign-out the session disappears a moment before the route guard
  // redirects; render nothing for that moment.
  if (!me) return null

  return (
    <>
      <MainLayout
        {...buildAppNavigation({ isAdmin: isAdmin(me), inAdmin, inWorkflow })}
        secondaryNav={
          inWorkflow ? undefined : <WorkspaceNav inAdmin={inAdmin} />
        }
        user={{
          name: me.user.displayName || me.user.email,
          role: getRoleLabel(me) ?? undefined,
        }}
        onAccountClick={() => setIsOpen(true)}
      />
      <Dialog
        open={isOpen}
        onClose={close}
        title="Account"
        description={me.user.email}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={signOut} isLoading={isSigningOut}>
              Sign out
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-secondary">
          Signed in as {me.user.displayName || me.user.email}.
        </p>
        {errorMessage && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {errorMessage}
          </p>
        )}
      </Dialog>
    </>
  )
}

/**
 * The one signed-in application shell, for every role: the sign-in guard around
 * MainLayout. Its navigation follows the route and the user (see
 * appNavigation); the Admin routes are guarded where they are declared.
 */
function AuthenticatedLayout() {
  return (
    <RequireAuth>
      <WorkspaceSource>
        <Shell />
      </WorkspaceSource>
    </RequireAuth>
  )
}

export default AuthenticatedLayout
