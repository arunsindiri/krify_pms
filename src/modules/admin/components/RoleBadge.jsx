import Badge from '@/shared/ui/Badge'

/** The organisation role name; blank roles (not yet loaded) show a dash. */
function RoleBadge({ name }) {
  if (!name) return <span className="text-fg-muted">—</span>
  return (
    <Badge variant={name === 'Org Admin' ? 'brand' : 'neutral'}>{name}</Badge>
  )
}

export default RoleBadge
