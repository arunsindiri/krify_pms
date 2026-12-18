import Badge from '@/shared/ui/Badge'

/** A space's status; the dot and the text carry it, not color alone. */
function SpaceStatusBadge({ status }) {
  const archived = status === 'archived'
  return (
    <Badge variant={archived ? 'neutral' : 'success'}>
      <span className="inline-flex items-center gap-1.5">
        <span
          className={`size-1.5 rounded-full ${archived ? 'bg-fg-muted' : 'bg-success'}`}
          aria-hidden="true"
        />
        {archived ? 'Archived' : 'Active'}
      </span>
    </Badge>
  )
}

export default SpaceStatusBadge
