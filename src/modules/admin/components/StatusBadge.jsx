import {
  STATUS_DOT,
  STATUS_VARIANTS,
  statusLabel,
} from '@/modules/admin/lib/members'
import Badge from '@/shared/ui/Badge'

/** A user status as a badge: the dot and the text carry it, not color alone. */
function StatusBadge({ status }) {
  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      <span className="inline-flex items-center gap-1.5">
        <span
          className={`size-1.5 rounded-full ${STATUS_DOT[status] ?? 'bg-fg-muted'}`}
          aria-hidden="true"
        />
        {statusLabel(status)}
      </span>
    </Badge>
  )
}

export default StatusBadge
