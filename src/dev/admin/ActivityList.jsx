import { Briefcase, Layers, UserPlus } from 'lucide-react'

const ICONS = { member: UserPlus, space: Layers, project: Briefcase }
const TONES = {
  member: 'bg-success-subtle text-success',
  space: 'bg-brand-subtle text-brand',
  project: 'bg-warning-subtle text-warning',
}

/** Recent-activity rows (sample data only until an activity API exists). */
function ActivityList({ items }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const Icon = ICONS[item.kind] ?? UserPlus
        return (
          <li key={item.id} className="flex items-center gap-3 py-2.5">
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-full ${TONES[item.kind]}`}
              aria-hidden="true"
            >
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-fg">
              {item.text}
            </span>
            <span className="shrink-0 text-xs text-fg-muted">{item.when}</span>
          </li>
        )
      })}
    </ul>
  )
}

export default ActivityList
