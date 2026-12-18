import Badge from '@/shared/ui/Badge'

const STATUS_META = {
  draft: { label: 'Draft', variant: 'neutral' },
  active: { label: 'Active', variant: 'success' },
  on_hold: { label: 'On hold', variant: 'warning' },
  completed: { label: 'Completed', variant: 'info' },
  archived: { label: 'Archived', variant: 'neutral' },
}

const HEALTH_META = {
  not_set: { label: 'Not set', variant: 'neutral' },
  on_track: { label: 'On track', variant: 'success' },
  at_risk: { label: 'At risk', variant: 'warning' },
  off_track: { label: 'Off track', variant: 'danger' },
}

export function ProjectStatusBadge({ status }) {
  const meta = STATUS_META[status] ?? {
    label: status || 'Unknown',
    variant: 'neutral',
  }
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export function ProjectHealthBadge({ health }) {
  const meta = HEALTH_META[health] ?? {
    label: health || 'Not set',
    variant: 'neutral',
  }
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export default ProjectStatusBadge
