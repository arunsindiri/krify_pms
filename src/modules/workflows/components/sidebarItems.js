// What the editor's sidebar offers. The groups follow the categories of the
// "Krify PMS Automation Requirements" PDF.
//
// - `type`: the node type (see nodeCatalog) that the item adds. An item
//   without one is not built yet: the sidebar shows it grey, "Coming soon".
// - `preset`: the name and settings the new node starts with.
import {
  TextSearch,
  CalendarCog,
  CalendarSearch,
  ListTree,
  Route,
  ArrowLeftRight,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CircleArrowUp,
  CircleCheck,
  CirclePlay,
  Clock,
  FileText,
  Flag,
  FolderPlus,
  FolderSearch,
  Hand,
  ListPlus,
  ListTodo,
  MoveRight,
  Network,
  RefreshCw,
  Repeat,
  RotateCcw,
  Rows3,
  Search,
  Split,
  SquarePen,
  SquarePlus,
  Tag,
  Tags,
  TextCursorInput,
  Timer,
  UserCheck,
  UserPlus,
  Users,
  Webhook,
} from 'lucide-react'

export const SIDEBAR_GROUPS = [
  {
    id: 'trigger',
    label: 'Start the workflow',
    items: [
      {
        label: 'Manual trigger',
        description: 'Runs when you click “Run”. Good for testing.',
        icon: Hand,
        type: 'trigger.manual',
      },
      {
        label: 'Task event',
        description: 'Task created, updated, moved, completed or overdue.',
        icon: CircleCheck,
        type: 'trigger.task',
      },
      {
        label: 'Schedule',
        description: 'Runs every few minutes, hours, days or weeks.',
        icon: Clock,
        type: 'trigger.schedule',
      },
      {
        label: 'Status changed',
        description: 'Runs when a task gets another status.',
        icon: RefreshCw,
        type: 'trigger.task',
        preset: { name: 'Status changed', config: { event: 'status_changed' } },
      },
      {
        label: 'Task reopened',
        description: 'Runs when a completed task is opened again.',
        icon: RotateCcw,
        type: 'trigger.task',
        preset: { name: 'Task reopened', config: { event: 'reopened' } },
      },
      {
        label: 'Priority changed',
        description: 'Runs when a task gets another priority.',
        icon: Flag,
        type: 'trigger.task',
        preset: {
          name: 'Priority changed',
          config: { event: 'priority_changed' },
        },
      },
      {
        label: 'Start date reached',
        description: 'Runs when the planned start is today.',
        icon: CirclePlay,
        type: 'trigger.task',
        preset: {
          name: 'Start date reached',
          config: { event: 'start_today' },
        },
      },
      {
        label: 'Due date reached',
        description: 'Runs when the task is due today.',
        icon: CalendarCheck,
        type: 'trigger.task',
        preset: { name: 'Due date reached', config: { event: 'due_today' } },
      },
      {
        label: 'Dates changed',
        description: 'Runs when the dates of a task change.',
        icon: CalendarCog,
        type: 'trigger.task',
        preset: { name: 'Dates changed', config: { event: 'dates_changed' } },
      },
      {
        label: 'Dependency changed',
        description: 'Runs when a dependency is added or changed.',
        icon: ListTree,
        type: 'trigger.task',
        preset: {
          name: 'Dependency changed',
          config: { event: 'dependency_changed' },
        },
      },
      {
        label: 'Custom field changed',
        description: 'Runs when a custom field gets another value.',
        icon: TextCursorInput,
        type: 'trigger.task',
        preset: {
          name: 'Custom field changed',
          config: { event: 'field_changed' },
        },
      },
      {
        label: 'Project created',
        description: 'Runs when a project is created.',
        icon: FolderPlus,
        type: 'trigger.project',
      },
    ],
  },
  {
    id: 'tasks',
    label: '1. Task management',
    items: [
      {
        label: 'Create task',
        description: 'Adds a new task to a project.',
        icon: SquarePlus,
        type: 'krify.create_task',
      },
      {
        label: 'Update task',
        description: 'Changes a field of a task.',
        icon: SquarePen,
        type: 'krify.update_task',
      },
      {
        label: 'Move task',
        description: 'Moves a task to a section.',
        icon: MoveRight,
        type: 'krify.move_task',
      },
      {
        label: 'Create subtask',
        description: 'Adds a subtask under a task.',
        icon: ListPlus,
        type: 'krify.create_subtask',
      },
      {
        label: 'Add checklist',
        description: 'Adds a checklist with its steps to a task.',
        icon: ListTodo,
        type: 'krify.add_checklist',
      },
      {
        label: 'Add tag',
        description: 'Puts a tag on a task.',
        icon: Tag,
        type: 'krify.add_tag',
      },
      {
        label: 'Remove tag',
        description: 'Takes a tag off a task.',
        icon: Tags,
        type: 'krify.remove_tag',
      },
      {
        label: 'Get task',
        description: 'Reads a task and all of its fields.',
        icon: FileText,
        type: 'krify.get_task',
      },
      {
        label: 'Find tasks',
        description: 'Lists the tasks of a project that match a filter.',
        icon: Search,
        type: 'krify.find_tasks',
      },
    ],
  },
  {
    id: 'status',
    label: '2. Status and workflow',
    items: [
      {
        label: 'Change status',
        description: 'Gives a task another status.',
        icon: RefreshCw,
        type: 'krify.change_status',
      },
      {
        label: 'Complete task',
        description: 'Marks a task complete or incomplete.',
        icon: CircleCheck,
        type: 'krify.complete_task',
      },
      {
        label: 'Escalate reopened task',
        description: 'Raises the priority and tells the owner.',
        icon: CircleArrowUp,
      },
      {
        label: 'Complete parent task',
        description: 'Completes the parent when all subtasks are done.',
        icon: Network,
        type: 'krify.complete_parent',
      },
    ],
  },
  {
    id: 'people',
    label: '3. Assignment and teams',
    items: [
      {
        label: 'Assign task',
        description: 'Gives a task to a project member.',
        icon: UserPlus,
        type: 'krify.assign_task',
      },
      {
        label: 'Add assignee',
        description: 'Adds a person without removing the others.',
        icon: Users,
        type: 'krify.add_assignee',
      },
      {
        label: 'Transfer ownership',
        description: 'Changes the owner, with a reason.',
        icon: ArrowLeftRight,
        type: 'krify.transfer_ownership',
      },
    ],
  },
  {
    id: 'dates',
    label: '4. Dates and reminders',
    items: [
      {
        label: 'Set due date',
        description: 'Sets the due date some days from now.',
        icon: CalendarClock,
        type: 'krify.set_due_date',
      },
      {
        label: 'Set planned start',
        description: 'Sets the day the work begins.',
        icon: CalendarPlus,
        type: 'krify.set_start_date',
      },
      {
        label: 'Send reminder',
        description: 'Tells the assignee or the owner.',
        icon: Bell,
      },
      {
        label: 'Date & time',
        description: 'Adds to, subtracts from or formats a date.',
        icon: CalendarDays,
        type: 'data.date',
      },
    ],
  },
  {
    id: 'schedule',
    label: '5. Scheduling and dependencies',
    items: [
      {
        label: 'Find dependent tasks',
        description: 'Lists the tasks that wait for a task.',
        icon: ListTree,
        type: 'krify.find_linked',
      },
      {
        label: 'Preview new dates',
        description: 'Works out new dates, changes nothing.',
        icon: CalendarSearch,
        type: 'krify.preview_dates',
      },
      {
        label: 'Change dates',
        description: 'Saves the previewed dates, all or none.',
        icon: CalendarCog,
        type: 'krify.apply_dates',
      },
      {
        label: 'Critical path alert',
        description: 'Warns when a critical task is late.',
        icon: Route,
      },
    ],
  },
  {
    id: 'fields',
    label: '6. Custom fields',
    items: [
      {
        label: 'Set custom field',
        description: 'Fills in a custom field of a task.',
        icon: TextCursorInput,
        type: 'krify.set_field',
      },
      {
        label: 'Get custom field',
        description: 'Reads a custom field of a task.',
        icon: TextSearch,
        type: 'krify.get_field',
      },
    ],
  },
  {
    id: 'projects',
    label: '7. Projects and reporting',
    items: [
      {
        label: 'Create section',
        description: 'Adds a new section to a project.',
        icon: Rows3,
        type: 'krify.create_section',
      },
      {
        label: 'Get project',
        description: 'Reads progress, task counts and next milestones.',
        icon: FolderSearch,
        type: 'krify.get_project',
      },
      {
        label: 'Send webhook',
        description: 'Sends data to another system, such as a chat app.',
        icon: Webhook,
        type: 'http.webhook',
      },
      {
        label: 'Send report',
        description: 'Sends a summary to people in the PMS.',
        icon: Bell,
      },
    ],
  },
  {
    id: 'flow',
    label: '8. Conditions and flow',
    items: [
      {
        label: 'IF',
        description: 'Splits the flow in two: true and false.',
        icon: Split,
        type: 'logic.if',
      },
      {
        label: 'Switch',
        description: 'Sends each item down the path that matches.',
        icon: Split,
        type: 'logic.switch',
      },
      {
        label: 'Loop over items',
        description: 'Handles a list one item at a time.',
        icon: Repeat,
        type: 'logic.loop',
      },
      {
        label: 'Wait',
        description: 'Pauses the workflow, then goes on.',
        icon: Timer,
        type: 'logic.wait',
      },
      {
        label: 'Ask for approval',
        description: 'Pauses until a person approves or rejects.',
        icon: UserCheck,
        type: 'logic.approval',
      },
    ],
  },
]
