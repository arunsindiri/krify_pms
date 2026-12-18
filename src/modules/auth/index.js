// Public interface of the auth module. Everything outside the module imports
// it only through this file.
export { default as LoginPage } from '@/modules/auth/pages/LoginPage'
export { default as SignInPage } from '@/modules/auth/pages/SignInPage'
export { default as RequireAuth } from '@/modules/auth/components/RequireAuth'
export {
  ME_QUERY_KEY,
  useCurrentUser,
  useSignOut,
} from '@/modules/auth/api/authQueries'
export { default as RequireAdmin } from '@/modules/auth/components/RequireAdmin'
export { default as RoleHome } from '@/modules/auth/components/RoleHome'
export {
  getHomePath,
  getRoleLabel,
  WORKSPACE_VISIT_STATE,
  isAdmin,
  isWorkspaceVisit,
  resolveLandingPath,
} from '@/modules/auth/lib/roles'
