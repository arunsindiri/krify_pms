import {
  Calendar,
  CalendarRange,
  CheckSquare,
  ChevronsUpDown,
  CircleDot,
  FileText,
  Flag,
  Hash,
  Link2,
  Paperclip,
  Sigma,
  Sparkles,
  Type,
  Users,
} from 'lucide-react'

// The icon of each column type, shown in the Add column menu and in column
// lists. Presentation only: what a type is lives in model/fieldTypes.
export const TYPE_ICONS = {
  status: CircleDot,
  dropdown: ChevronsUpDown,
  text: Type,
  date: Calendar,
  people: Users,
  number: Hash,
  timeline: CalendarRange,
  priority: Flag,
  files: Paperclip,
  checkbox: CheckSquare,
  formula: Sigma,
  document: FileText,
  connect: Link2,
  extract: Sparkles,
}
/** The icon of a column type. */
export function TypeIcon({ typeId, ...props }) {
  const Icon = TYPE_ICONS[typeId] ?? Type
  return <Icon aria-hidden="true" {...props} />
}

// The badge colour behind each type's icon in the Add column menu.
const TYPE_TONES = {
  status: 'bg-emerald-500',
  dropdown: 'bg-emerald-500',
  text: 'bg-amber-400',
  date: 'bg-violet-500',
  people: 'bg-sky-500',
  number: 'bg-amber-400',
  files: 'bg-rose-500',
  checkbox: 'bg-orange-500',
  document: 'bg-rose-500',
  formula: 'bg-teal-400',
  connect: 'bg-rose-500',
  extract: 'bg-purple-500',
  timeline: 'bg-violet-500',
  priority: 'bg-amber-400',
}

/** A type's icon on its coloured badge. */
export function TypeBadge({ typeId }) {
  return (
    <span
      className={`flex size-6 shrink-0 items-center justify-center rounded-md text-white ${TYPE_TONES[typeId]}`}
    >
      <TypeIcon typeId={typeId} className="size-3.5" />
    </span>
  )
}
