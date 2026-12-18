import { getFieldType } from '@/modules/work-items/model/fieldTypes'
import {
  AppWindow,
  Archive,
  ArrowLeftRight,
  ArrowRight,
  ClipboardPaste,
  Copy,
  ExternalLink,
  Info,
  Link2,
  ListChecks,
  MessageSquarePlus,
  Pencil,
  Plus,
  Settings2,
  Star,
  Trash2,
  Type,
} from 'lucide-react'

// Menu item lists for the Project List. Pure: each takes the current data and
// the actions to run, and returns items for the shared Menu / MenuList.

/** Sort by a field: ascending, then descending, then off. */
export function buildSortItems({ fields, view, onViewChange }) {
  const items = fields
    .filter(
      (f) => f.sortable !== false && !getFieldType(f.type).backendRequired,
    )
    .map((f) => {
      const on = view.sorting?.columnId === f.id
      const arrow = on ? (view.sorting.direction === 'asc' ? '  ↑' : '  ↓') : ''
      let next = { columnId: f.id, direction: 'asc' }
      if (on) {
        next =
          view.sorting.direction === 'asc'
            ? { columnId: f.id, direction: 'desc' }
            : null
      }
      return {
        id: f.id,
        label: `${f.label}${arrow}`,
        checked: on,
        onSelect: () => onViewChange({ ...view, sorting: next }),
      }
    })
  if (view.sorting) {
    items.push({
      id: '__clear',
      label: 'Clear sort',
      separatorBefore: true,
      onSelect: () => onViewChange({ ...view, sorting: null }),
    })
  }
  return items
}

/** Expand or collapse all, add a custom field, show or hide columns. */
export function buildOptionItems({
  fields,
  items,
  groups,
  view,
  onViewChange,
  onAddColumn,
  onManageColumns,
  onManageStatuses,
}) {
  const expandAll = (open) =>
    onViewChange({
      ...view,
      expanded: Object.fromEntries([
        ...items.map((item) => [item.id, open]),
        ...groups.map((group) => [`group:${group.id}`, true]),
      ]),
    })
  return [
    { id: 'expand', label: 'Expand all', onSelect: () => expandAll(true) },
    { id: 'collapse', label: 'Collapse all', onSelect: () => expandAll(false) },
    {
      id: 'field',
      label: 'Add column…',
      icon: Plus,
      separatorBefore: true,
      onSelect: onAddColumn,
    },
    { id: 'manage', label: 'Manage columns…', onSelect: onManageColumns },
    ...(onManageStatuses
      ? [
          {
            id: 'manage-statuses',
            label: 'Manage statuses…',
            onSelect: onManageStatuses,
          },
        ]
      : []),
    ...fields.slice(1).map((f, index) => ({
      id: `col-${f.id}`,
      label: `Show ${f.label}`,
      checked: view.columnState.visibility[f.id] !== false,
      separatorBefore: index === 0,
      onSelect: () =>
        onViewChange({
          ...view,
          columnState: {
            ...view.columnState,
            visibility: {
              ...view.columnState.visibility,
              [f.id]: view.columnState.visibility[f.id] === false,
            },
          },
        }),
    })),
  ]
}

/** The project's menu (Figma): favorite, rename, link, fields, info, copy, archive, delete. */
export function buildProjectItems({ project, actions }) {
  return [
    {
      id: 'favorite',
      label: project.favorite ? 'Remove from favorites' : 'Favorite',
      icon: Star,
      onSelect: actions.favorite,
    },
    { id: 'rename', label: 'Rename', icon: Pencil, onSelect: actions.rename },
    { id: 'link', label: 'Copy link', icon: Link2, onSelect: actions.copyLink },
    {
      id: 'fields',
      label: 'Custom Fields',
      icon: Settings2,
      separatorBefore: true,
      onSelect: actions.customFields,
    },
    {
      id: 'statuses',
      label: 'Task statuses',
      icon: ListChecks,
      disabled: true,
      hint: 'Needs a backend API for statuses',
    },
    {
      id: 'info',
      label: 'List info',
      icon: Info,
      separatorBefore: true,
      onSelect: actions.info,
    },
    {
      id: 'duplicate',
      label: 'Duplicate',
      icon: Copy,
      onSelect: actions.duplicate,
    },
    {
      id: 'archive',
      label: 'Archive',
      icon: Archive,
      onSelect: actions.archive,
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      danger: true,
      onSelect: actions.remove,
    },
  ]
}

/**
 * The task menu, in the Figma order and labels (right-click a row, or "…" in the
 * Task Details dialog): Copy Name, Paste; Open Task, Open in New Tab; Copy Task
 * Link, Move To, Duplicate, Create New Task Below, Add Subtask; Convert To;
 * Archive, Delete. Paste, Convert To and Archive are shown unavailable: the
 * design lists them but defines no behaviour and there is no API for them.
 *
 * @param {object} args
 * @param {object} args.item The task.
 * @param {{ id: string, name: string }[]} args.groups
 * @param {boolean} [args.canAddSubtask] False at the nesting limit.
 * @param {object} args.actions copyName, open, openInNewTab, copyLink, moveTo(groupId), duplicate, createBelow, subtask, remove.
 */
export function buildTaskItems({
  item,
  groups,
  canAddSubtask = true,
  actions,
}) {
  const sections = groups.filter((g) => g.id !== item.groupId)
  const BACKEND = 'Needs a backend API'
  return [
    {
      id: 'copy-name',
      label: 'Copy Name',
      icon: Type,
      onSelect: actions.copyName,
    },
    {
      id: 'paste',
      label: 'Paste',
      icon: ClipboardPaste,
      disabled: true,
      hint: 'Nothing to paste',
    },
    {
      id: 'open',
      label: 'Open Task',
      icon: ExternalLink,
      separatorBefore: true,
      onSelect: actions.open,
    },
    {
      id: 'open-tab',
      label: 'Open in New Tab',
      icon: AppWindow,
      onSelect: actions.openInNewTab,
    },
    {
      id: 'copy-link',
      label: 'Copy Task Link',
      icon: Link2,
      separatorBefore: true,
      onSelect: actions.copyLink,
    },
    {
      id: 'move',
      label: 'Move To',
      icon: ArrowRight,
      disabled: item.parentId != null || sections.length === 0,
      hint:
        item.parentId != null
          ? "A subtask stays in its parent's section"
          : undefined,
      children: sections.map((g) => ({
        id: `move-${g.id}`,
        label: g.name,
        onSelect: () => actions.moveTo(g.id),
      })),
    },
    {
      id: 'duplicate',
      label: 'Duplicate',
      icon: Copy,
      onSelect: actions.duplicate,
    },
    {
      id: 'create-below',
      label: 'Create New Task Below',
      icon: Plus,
      onSelect: actions.createBelow,
    },
    {
      id: 'subtask',
      label: 'Add Subtask',
      icon: MessageSquarePlus,
      disabled: !canAddSubtask,
      hint: canAddSubtask ? undefined : 'Nesting limit reached',
      onSelect: actions.subtask,
    },
    {
      id: 'convert',
      label: 'Convert To',
      icon: ArrowLeftRight,
      separatorBefore: true,
      disabled: true,
      hint: BACKEND,
    },
    {
      id: 'archive',
      label: 'Archive',
      icon: Archive,
      separatorBefore: true,
      disabled: true,
      hint: BACKEND,
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      danger: true,
      onSelect: actions.remove,
    },
  ]
}

export function buildSectionItems({ actions }) {
  return [
    { id: 'add', label: 'Add task', icon: Plus, onSelect: actions.addTask },
    {
      id: 'rename',
      label: 'Rename section',
      icon: Pencil,
      onSelect: actions.rename,
    },
    {
      id: 'delete',
      label: 'Delete section',
      icon: Trash2,
      danger: true,
      separatorBefore: true,
      onSelect: actions.remove,
    },
  ]
}
