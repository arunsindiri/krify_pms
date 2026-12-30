// Icons and colours of the node types (the catalogue itself holds no React).
import {
  CalendarClock,
  CircleCheck,
  Clock,
  FileSearch,
  Hand,
  ListChecks,
  ListPlus,
  ListTodo,
  MoveRight,
  Repeat,
  Search,
  Split,
  SquarePen,
  SquarePlus,
  Tag,
  Tags,
  Timer,
  UserCheck,
  UserPlus,
} from 'lucide-react'

export const NODE_ICONS = {
  'trigger.manual': Hand,
  'trigger.task': CircleCheck,
  'trigger.schedule': Clock,
  'krify.create_task': SquarePlus,
  'krify.update_task': SquarePen,
  'krify.move_task': MoveRight,
  'krify.assign_task': UserPlus,
  'krify.complete_task': ListChecks,
  'krify.add_checklist': ListTodo,
  'krify.create_subtask': ListPlus,
  'krify.add_tag': Tag,
  'krify.remove_tag': Tags,
  'krify.get_task': FileSearch,
  'krify.find_tasks': Search,
  'logic.if': Split,
  'logic.switch': Split,
  'logic.wait': Timer,
  'logic.approval': UserCheck,
  'logic.loop': Repeat,
  'data.date': CalendarClock,
}

// The icon tile colour of each picker group.
export const GROUP_TONES = {
  trigger: 'bg-warning-subtle text-warning',
  krify: 'bg-brand-subtle text-brand',
  logic: 'bg-page text-fg-secondary',
  data: 'bg-info-subtle text-info',
}
export const toneOf = (group) => GROUP_TONES[group] ?? GROUP_TONES.logic
