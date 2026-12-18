import { useCallback } from 'react'
import {
  BarChart3,
  Calendar,
  CalendarRange,
  FileText,
  Gauge,
  KanbanSquare,
  LayoutDashboard,
  List,
  Paperclip,
  X,
} from 'lucide-react'
import AnchoredPanel from '@/shared/ui/AnchoredPanel'

// The views the "+ View" popover offers (Figma "Add View"). `available` says
// whether the view exists in the application; the others are listed as in the
// design but cannot be added yet.
const VIEW_CHOICES = [
  {
    group: 'Popular',
    items: [
      {
        id: 'list',
        label: 'List',
        hint: 'Organize tasks in a powerful table',
        icon: List,
        available: true,
      },
      {
        id: 'page',
        label: 'Page',
        hint: 'Write, edit, and collaborate',
        icon: FileText,
      },
      {
        id: 'gantt',
        label: 'Gantt',
        hint: 'Track dependencies and timelines',
        icon: BarChart3,
      },
      {
        id: 'board',
        label: 'Board',
        hint: 'Track work in a Kanban view',
        icon: KanbanSquare,
        available: true,
      },
      {
        id: 'calendar',
        label: 'Calendar',
        hint: 'Plan weekly or monthly work',
        icon: Calendar,
        available: true,
      },
      {
        id: 'timeline',
        label: 'Timeline',
        hint: 'Schedule work over time',
        icon: CalendarRange,
      },
    ],
  },
  {
    group: 'Other',
    items: [
      {
        id: 'workload',
        label: 'Workload',
        hint: 'See how busy your team is based on tasks',
        icon: Gauge,
      },
      {
        id: 'dashboard',
        label: 'Dashboard',
        hint: 'Monitor project metrics and insights',
        icon: LayoutDashboard,
        available: true,
      },
      {
        id: 'knowledge',
        label: 'Knowledge',
        hint: 'View pages, meetings, and other attachments',
        icon: Paperclip,
      },
    ],
  },
]

/**
 * The Add View popover: views in two groups, each with an icon tile, name and a
 * one-line description. Choosing one reports it; unavailable views are shown
 * disabled with a tooltip.
 *
 * @param {object} props
 * @param {() => Element | null} props.getAnchor The "+ View" button.
 * @param {() => void} props.onClose
 * @param {(viewId: string) => void} props.onPick
 */
function AddViewPopover({ getAnchor, onClose, onPick }) {
  const stable = useCallback(() => getAnchor(), [getAnchor])
  return (
    <AnchoredPanel
      label="Add View"
      getAnchor={stable}
      align="end"
      onClose={onClose}
      className="w-[min(40rem,calc(100vw-1rem))] rounded-2xl p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-fg">Add View</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="rounded-full p-1 text-fg-secondary hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      {VIEW_CHOICES.map((section) => (
        <section
          key={section.group}
          aria-label={section.group}
          className="mb-4 last:mb-0"
        >
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-fg-muted uppercase">
            {section.group}
          </h3>
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {section.items.map((view) => {
              const Icon = view.icon
              return (
                <li key={view.id}>
                  <button
                    type="button"
                    disabled={!view.available}
                    title={view.available ? undefined : 'Not built yet'}
                    onClick={() => onPick(view.id)}
                    className="flex w-full items-center gap-3 rounded-xl p-1 text-left hover:bg-page focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-fg">
                        {view.label}
                      </span>
                      <span className="block text-xs text-fg-muted">
                        {view.hint}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </AnchoredPanel>
  )
}

export default AddViewPopover
