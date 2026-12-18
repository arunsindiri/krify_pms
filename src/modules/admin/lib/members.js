// Presentation helpers for the Members screen (pure).
export const STATUS_LABELS = {
  active: 'Active',
  invited: 'Invited',
  deactivated: 'Deactivated',
}
export const STATUS_VARIANTS = {
  active: 'success',
  invited: 'warning',
  deactivated: 'neutral',
}

/** One grid row's data: a user plus the role their membership gives them. */
export function toMemberRow(user, membership, rolesById) {
  return {
    id: user.id,
    user,
    membership: membership ?? null,
    roleName: membership ? (rolesById.get(membership.roleId)?.name ?? '') : '',
  }
}

export function statusLabel(status) {
  return STATUS_LABELS[status] ?? status ?? ''
}

export const STATUS_DOT = {
  active: 'bg-success',
  invited: 'bg-warning',
  deactivated: 'bg-fg-muted',
}
