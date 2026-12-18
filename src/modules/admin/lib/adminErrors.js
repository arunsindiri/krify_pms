import {
  API_ERROR_KINDS,
  getBackendErrorCode,
  normalizeApiError,
} from '@/shared/lib/api/apiError'

// User-safe wording for the backend error codes these screens can trigger
// (codes from the backend contract; the backend's "workspace" is called a space here). Raw backend messages are never shown.
const CODE_MESSAGES = {
  USER_EXISTS: 'A user with this email already exists.',
  EMAIL_DOMAIN_NOT_ALLOWED:
    'This email domain is not allowed for your organisation.',
  ROLE_SCOPE_MISMATCH: 'That role cannot be used here.',
  LAST_ORG_ADMIN: 'The organisation must keep at least one Org Admin.',
  CANNOT_DEACTIVATE_SELF: 'You cannot deactivate your own account.',
  VERSION_CONFLICT:
    'This record was changed by someone else. It has been reloaded; try again.',
  VALIDATION_ERROR: 'Some details are not valid. Check them and try again.',
  WORKSPACE_NAME_TAKEN:
    'A space with this name already exists (the name of a deleted space stays reserved).',
  WORKSPACE_ARCHIVED: 'This space is archived and read-only. Restore it first.',
  WORKSPACE_NOT_FOUND: 'This space does not exist or is not visible to you.',
  LAST_SPACE_ADMIN: 'A space must keep at least one admin (Project Manager).',
  ALREADY_MEMBER: 'This person is already a member.',
  PROJECT_NAME_TAKEN: 'A project with this name already exists in this space.',
  PROJECT_ARCHIVED: 'This project is archived and read-only. Restore it first.',
  PROJECT_NOT_FOUND: 'This project does not exist or is not visible to you.',
  PROJECT_NOT_EMPTY:
    'This project still has work items. Archive it instead, or delete its work items first.',
  INVALID_STATUS_TRANSITION:
    'That status change is not allowed from the current status.',
  INVALID_DATE_RANGE: 'Due date must be on or after the start date.',
  INVALID_OWNER: 'The owner must be an active member of this project.',
  GROUP_NOT_EMPTY:
    'This group still has work items. Choose another group to move them to before deleting.',
  LAST_GROUP: 'A project must keep at least one group.',
  STATUS_IN_USE: 'This status is currently used by work items.',
  STATUS_NAME_TAKEN:
    'A status with this name already exists in this project (archived status names stay reserved).',
  LAST_STATUS: 'A project must keep at least one status.',
  DEFAULT_STATUS_REQUIRED:
    'The default status cannot be deleted without assigning another default status.',
}

// A space with projects cannot be deleted; the backend reports how many.
function notEmptyMessage(error) {
  const count = error?.response?.data?.error?.details?.projectCount
  const projects =
    Number.isInteger(count) && count > 0
      ? `${count} project${count === 1 ? '' : 's'}`
      : 'projects'
  return `This space still has ${projects}. Archive the space instead, or move or delete its projects first.`
}

/**
 * @returns {{ kind: 'forbidden'|'conflict'|'rule'|'network'|'other', message: string }}
 */
export function describeAdminError(error) {
  const code = getBackendErrorCode(error)
  const normalized = normalizeApiError(error)
  const known = code && CODE_MESSAGES[code]
  if (normalized.status === 403 || code === 'FORBIDDEN') {
    return {
      kind: 'forbidden',
      message: 'You do not have permission to do this.',
    }
  }
  if (code === 'VERSION_CONFLICT') {
    return { kind: 'conflict', message: CODE_MESSAGES.VERSION_CONFLICT }
  }
  if (code === 'WORKSPACE_NOT_EMPTY') {
    return { kind: 'rule', message: notEmptyMessage(error) }
  }
  if (known) return { kind: 'rule', message: known }
  if (
    normalized.kind === API_ERROR_KINDS.NETWORK ||
    normalized.kind === API_ERROR_KINDS.TIMEOUT ||
    normalized.kind === API_ERROR_KINDS.CONFIGURATION
  ) {
    return {
      kind: 'network',
      message: 'The server cannot be reached right now. Try again shortly.',
    }
  }
  return { kind: 'other', message: 'Something went wrong. Please try again.' }
}
