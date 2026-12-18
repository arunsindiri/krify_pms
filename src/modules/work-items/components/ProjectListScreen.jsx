import { useCallback, useRef, useState } from 'react'
import {
  BarChart3,
  Calendar,
  CheckSquare,
  FileText,
  KanbanSquare,
  LayoutGrid,
  List,
  Plus,
  Users,
} from 'lucide-react'
import ProjectHeader from '@/modules/work-items/components/project-list/ProjectHeader'
import ProjectToolbar from '@/modules/work-items/components/project-list/ProjectToolbar'
import {
  buildOptionItems,
  buildProjectItems,
  buildSectionItems,
  buildSortItems,
  buildTaskItems,
} from '@/modules/work-items/components/project-list/menuItems'
import {
  AddTaskDialog,
  PromptDialog,
} from '@/modules/work-items/components/project-list/projectListDialogs'
import DeleteGroupDialog from '@/modules/work-items/components/project-list/DeleteGroupDialog'
import GroupHeaderCell from '@/modules/work-items/components/project-list/GroupHeaderCell'
import ManageStatusesDialog from '@/modules/work-items/components/project-list/ManageStatusesDialog'
import ColumnManagerOverlays from '@/modules/work-items/components/columns/ColumnManagerOverlays'
import { useColumnManager } from '@/modules/work-items/components/columns/useColumnManager'
import CalendarView from '@/modules/work-items/components/calendar/CalendarView'
import BoardView from '@/modules/work-items/components/board/BoardView'
import ProjectOverview from '@/modules/work-items/components/overview/ProjectOverview'
import AddViewPopover from '@/modules/work-items/components/project-list/AddViewPopover'
import TaskDetailsPanel from '@/modules/work-items/components/task-details/TaskDetailsPanel'
import TaskGrid from '@/modules/work-items/components/TaskGrid'
import { buildBoard, columnValue } from '@/modules/work-items/model/board'
import { calendarFields } from '@/modules/work-items/model/calendar'
import { canAddSubtask } from '@/modules/work-items/model/taskDetails'
import { todayOf } from '@/shared/lib/date/days'
import Button from '@/shared/ui/Button'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import Dialog from '@/shared/ui/Dialog'
import EmptyState from '@/shared/ui/EmptyState'
import { MenuList } from '@/shared/ui/Menu'
import Tabs from '@/shared/ui/Tabs'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'list', label: 'List', icon: List },
  { id: 'board', label: 'Board', icon: KanbanSquare },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'gantt', label: 'Gantt', icon: BarChart3 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'docs', label: 'Docs', icon: FileText },
]
// The views that exist; the other tabs say they are not built yet.
const VIEW_IDS = ['overview', 'list', 'board', 'calendar']
// Section chip colors, cycled by position (token classes, kept here for Tailwind).
const SECTION_CHIPS = [
  'bg-brand-subtle text-brand',
  'bg-warning-subtle text-warning',
  'bg-success-subtle text-success',
  'bg-danger-subtle text-danger',
]

/**
 * The Project List screen (Figma "Project List", node 139:48): project header
 * and breadcrumb, view tabs, task toolbar (Add task, Filter, Sort, Search,
 * Options), the grouped TaskGrid, an Add Section action, task, section and
 * project context menus, and custom fields. It is controlled and
 * backend-independent: it renders what it is given and reports intent through
 * callbacks, so the caller owns the data (a development fixture today, API
 * mutations later). It composes TaskGrid and shared UI only.
 *
 * @param {object} props
 * @param {{ code: string, name: string, favorite?: boolean, members?: string[] }} props.project
 * @param {object[]} props.groups
 * @param {object[]} props.items
 * @param {object[]} props.fields
 * @param {object} props.view TaskGrid view (see useTaskGridView).
 * @param {(next: object) => void} props.onViewChange
 * @param {'ready'|'loading'|'error'} [props.status]
 * @param {() => void} [props.onRetry]
 * @param {string} [props.notice] A status line shown under the toolbar.
 * @param {(task: { title: string, groupId: string, parentId?: string | null, afterId?: string }) => void} props.onAddTask With `afterId` the task goes right below that one, with its section and parent ("Create new task below").
 * @param {(name: string) => void} props.onAddSection
 * @param {(field: object) => void} props.onAddField A complete new column (stable id, type, config).
 * @param {(fieldId: string, changes: { label?: string, config?: object }) => void} props.onUpdateField
 * @param {(fieldId: string) => void} props.onDeleteField Removes the column and its values.
 * @param {{ value: string, label: string }[]} [props.people] The project's members (People columns).
 * @param {object[]} [props.links] Connectable projects and records (development fixtures).
 * @param {(action: { type: 'duplicate'|'delete', itemId: string }) => void} props.onTaskAction
 * @param {(subtask: { parentId: string, title: string }) => void} props.onAddSubtask A new subtask, named inline in the grid or in the details panel.
 * @param {(change: { itemId: string, patch: object }) => void} props.onDetailsChange Task details (completion, description, dates, time, comments...), see model/taskDetails.
 * @param {string} [props.currentUserId] Author of new comments (a member's value).
 * @param {string} [props.defaultOpenItemId] Opens this task's details at first.
 * @param {number | null} [props.maxDepth] Nesting limit, when the product sets one (none by default).
 * @param {'overview'|'list'|'board'|'calendar'} [props.activeView] The view tab shown (default "list").
 * @param {(viewId: string) => void} [props.onActiveViewChange] A view tab was chosen (the caller owns which view is shown).
 * @param {Date} [props.now] The date the Overview measures "due this week" from (default: today).
 * @param {string} [props.persistenceNote] Shown in the details panel, to say what is not saved.
 * @param {(action: { type: 'add-task'|'rename'|'delete', groupId: string, name?: string }) => void} props.onSectionAction
 * @param {(action: { type: string, name?: string }) => void} props.onProjectAction
 * Remaining props (onItemChange, onMoveItem, onMoveGroup, onMoveRejected,
 * virtualization, maxHeight) pass to TaskGrid.
 */
function ProjectListScreen({
  project,
  groups,
  items,
  fields,
  view,
  onViewChange,
  status = 'ready',
  onRetry,
  notice,
  onAddTask,
  onAddSection,
  onAddField,
  onUpdateField,
  onDeleteField,
  people,
  links = [],
  onTaskAction,
  onAddSubtask,
  onDetailsChange,
  currentUserId,
  defaultOpenItemId = null,
  maxDepth = null,
  persistenceNote,
  activeView = 'list',
  onActiveViewChange,
  now,
  onSectionAction,
  onProjectAction,
  canCreateTask = true,
  canCreateSection = true,
  canManageProject = true,
  readOnly = false,
  statuses,
  statusesState,
  onCreateStatus,
  onUpdateStatus,
  onDeleteStatus,
  onMoveStatus,
  onRenameProject,
  onShare,
  ...gridProps
}) {
  // Dialog and menu state: what is open right now.
  const [prompt, setPrompt] = useState(null)
  const [deleteGroup, setDeleteGroup] = useState(null)
  const [statusesOpen, setStatusesOpen] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [adding, setAdding] = useState(null) // { groupId? }
  const [infoOpen, setInfoOpen] = useState(false)
  const [contextMenu, setContextMenu] = useState(null)
  const [localNotice, setLocalNotice] = useState('')
  const [openId, setOpenId] = useState(defaultOpenItemId)
  const [creatingUnder, setCreatingUnder] = useState(null)
  const [creatingInGroup, setCreatingInGroup] = useState(null)
  const [addingView, setAddingView] = useState(false)

  const addButtonRef = useRef(null)
  const getAddButton = useCallback(() => addButtonRef.current, [])
  const say = setLocalNotice
  const columns = useColumnManager({
    fields,
    view,
    onViewChange,
    onAddField,
    onUpdateField,
    onDeleteField,
    onNotice: say,
  })
  // A subtask is named inline under its parent, which opens to show it.
  const expandItem = (itemId) =>
    onViewChange({ ...view, expanded: { ...view.expanded, [itemId]: true } })
  const startSubtask = (itemId) => {
    expandItem(itemId)
    setCreatingUnder(itemId)
  }
  const createSubtask = (subtask) => {
    onAddSubtask(subtask)
    expandItem(subtask.parentId)
  }
  const requestDelete = (itemId) =>
    confirmDelete(
      'Delete task?',
      'The task and its subtasks will be deleted.',
      () => onTaskAction({ type: 'delete', itemId }),
    )
  const taskUrl = (itemId) => {
    const url = new URL(window.location.href)
    url.searchParams.set('task', itemId)
    return url.toString()
  }
  const copyTaskLink = (itemId) => {
    navigator.clipboard?.writeText(taskUrl(itemId))
    say('Link copied.')
  }
  const openItem = items.find((i) => i.id === openId)
  const askForSection = () =>
    setPrompt({
      title: 'Add section',
      label: 'Section name',
      submitLabel: 'Add section',
      onSubmit: onAddSection,
    })
  const confirmDelete = (title, description, onConfirm) =>
    setConfirm({
      title,
      description,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm,
    })

  const projectItems = buildProjectItems({
    project,
    actions: {
      favorite: () => onProjectAction({ type: 'favorite' }),
      rename: () =>
        setPrompt({
          title: 'Rename project',
          label: 'Project name',
          initial: project.name,
          onSubmit: (name) => onProjectAction({ type: 'rename', name }),
        }),
      copyLink: () => {
        navigator.clipboard?.writeText(window.location.href)
        say('Link copied.')
      },
      customFields: columns.openAddColumn,
      info: () => setInfoOpen(true),
      duplicate: () => onProjectAction({ type: 'duplicate' }),
      archive: () =>
        setConfirm({
          title: 'Archive project?',
          description: `${project.name} will be hidden from active projects.`,
          confirmLabel: 'Archive',
          onConfirm: () => onProjectAction({ type: 'archive' }),
        }),
      remove: () =>
        confirmDelete(
          'Delete project?',
          `${project.name} and its tasks will be deleted.`,
          () => onProjectAction({ type: 'delete' }),
        ),
    },
  })

  // The task menu (Figma), for a row's right-click and the dialog's "…" button.
  const taskMenu = (item) =>
    buildTaskItems({
      item,
      groups,
      canAddSubtask: canAddSubtask(items, item.id, maxDepth),
      actions: {
        copyName: () => {
          navigator.clipboard?.writeText(
            String(item.values[fields[0].id] ?? ''),
          )
          say('Name copied.')
        },
        open: () => setOpenId(item.id),
        openInNewTab: () => window.open(taskUrl(item.id), '_blank', 'noopener'),
        copyLink: () => copyTaskLink(item.id),
        moveTo: (groupId) =>
          gridProps.onMoveItem?.({
            id: item.id,
            toGroupId: groupId,
            toParentId: null,
            beforeId: null,
          }),
        duplicate: () => onTaskAction({ type: 'duplicate', itemId: item.id }),
        createBelow: () =>
          setPrompt({
            title: 'Create new task below',
            label: 'Task name',
            submitLabel: 'Add task',
            onSubmit: (title) =>
              onAddTask({
                title,
                groupId: item.groupId,
                parentId: item.parentId,
                afterId: item.id,
              }),
          }),
        subtask: () => startSubtask(item.id),
        remove: () => requestDelete(item.id),
      },
    })

  const hasTasks = items.length > 0
  const hasSections = groups.length > 0
  const empty = status === 'ready' && !hasTasks && !hasSections
  const allowCreateTask = canCreateTask && !readOnly
  const allowCreateSection = canCreateSection && !readOnly

  const startGroupTask = (groupId) => {
    if (!allowCreateTask) return
    setCreatingUnder(null)
    if (view.expanded[`group:${groupId}`] === false) {
      onViewChange({
        ...view,
        expanded: { ...view.expanded, [`group:${groupId}`]: true },
      })
    }
    setCreatingInGroup(groupId)
  }

  const sectionMenuItems = (group) => {
    const itemsList = buildSectionItems({
      actions: {
        addTask: () => startGroupTask(group.id),
        rename: () =>
          setPrompt({
            title: 'Rename section',
            label: 'Section name',
            initial: group.name,
            onSubmit: (name) =>
              onSectionAction({ type: 'rename', groupId: group.id, name }),
          }),
        remove: () => setDeleteGroup(group),
      },
    })
    return itemsList.filter((item) => {
      if (item.id === 'add') return allowCreateTask
      if (item.id === 'rename' || item.id === 'delete')
        return allowCreateSection
      return true
    })
  }

  // Right-click on a task or section row (the grid reports which one).
  function onRowContextMenu(target, event) {
    event.preventDefault()
    const position = { x: event.clientX, y: event.clientY }
    if (target.kind === 'group') {
      const group = groups.find((g) => g.id === target.id)
      if (!group) return
      const sectionItems = sectionMenuItems(group)
      if (sectionItems.length === 0) return
      setContextMenu({
        position,
        label: `Section ${group.name}`,
        items: sectionItems,
      })
      return
    }
    const item = items.find((i) => i.id === target.id)
    if (!item) return
    setContextMenu({
      position,
      label: `Task ${item.values[fields[0].id]}`,
      items: taskMenu(item),
    })
  }
  const board =
    activeView === 'board'
      ? buildBoard({ items, fields, view, ctx: { fields, people, links } })
      : null
  const shownNotice = notice || localNotice
  // The Calendar edits the same items as the List: a date is the due-date column's
  // value, a start date a task detail, through the same callbacks as everywhere.
  const dueField = calendarFields(fields).due
  const reschedule = ({ itemId, due, startDate }) => {
    gridProps.onItemChange?.({ itemId, fieldId: dueField.id, value: due })
    if (startDate !== undefined)
      onDetailsChange({ itemId, patch: { startDate } })
  }

  return (
    <div className="flex flex-col gap-3 p-6 font-ui">
      <ProjectHeader
        project={project}
        menuItems={projectItems}
        onFavorite={() => onProjectAction({ type: 'favorite' })}
        onShare={onShare ?? (() => say('Sharing needs a backend API.'))}
        onCustomize={columns.openManage}
        canRename={canManageProject && !readOnly}
        onRename={
          onRenameProject ??
          ((name) => onProjectAction({ type: 'rename', name }))
        }
      />

      <Tabs
        label="Project views"
        tabs={[...TABS, { id: 'view', label: '+ View' }]}
        value={activeView}
        idPrefix="project-view"
        onChange={(id) => {
          if (id === 'view') setAddingView(true)
          else if (VIEW_IDS.includes(id)) onActiveViewChange?.(id)
          else {
            say(
              `${TABS.find((t) => t.id === id)?.label ?? 'This'} view is not built yet.`,
            )
          }
        }}
      />
      {addingView && (
        <AddViewPopover
          getAnchor={() => document.getElementById('project-view-tab-view')}
          onClose={() => setAddingView(false)}
          onPick={(id) => {
            setAddingView(false)
            if (['list', 'board', 'calendar'].includes(id))
              onActiveViewChange?.(id)
            else if (id === 'dashboard') onActiveViewChange?.('overview')
          }}
        />
      )}

      {activeView !== 'overview' && (
        <ProjectToolbar
          fields={fields}
          view={view}
          onViewChange={onViewChange}
          sortItems={buildSortItems({ fields, view, onViewChange })}
          optionItems={buildOptionItems({
            fields,
            items,
            groups,
            view,
            onViewChange,
            onAddColumn: columns.openAddColumn,
            onManageColumns: columns.openManage,
            onManageStatuses: statuses
              ? () => setStatusesOpen(true)
              : undefined,
          })}
          addItems={[
            { id: 'section', label: 'Add section', onSelect: askForSection },
          ]}
          onAddTask={() => setAdding({})}
          hasTasks={hasTasks}
          canAddTask={allowCreateTask}
          canAddSection={allowCreateSection}
          people={people}
          links={links}
        />
      )}

      {readOnly && (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-fg-secondary"
        >
          This project is archived and read-only.
        </p>
      )}

      {shownNotice && (
        <p role="status" className="text-sm text-fg-secondary">
          {shownNotice}
        </p>
      )}

      <div
        id="project-view-panel"
        role="tabpanel"
        aria-labelledby={`project-view-tab-${activeView}`}
      >
        {activeView === 'overview' && (
          <ProjectOverview
            items={items}
            fields={fields}
            people={people}
            onOpenTask={setOpenId}
            now={now}
            status={status}
            readOnly={readOnly}
            canCreateTask={allowCreateTask}
            onCreateTask={() => setAdding({})}
          />
        )}
        {activeView === 'board' &&
          status === 'ready' &&
          (board ? (
            <div className="space-y-3">
              {!hasTasks && (
                <EmptyState
                  compact
                  icon={KanbanSquare}
                  title="No tasks on the board yet"
                  description={
                    readOnly
                      ? 'This project is archived and read-only.'
                      : 'Create your first task to populate the board columns.'
                  }
                  actions={
                    allowCreateTask ? (
                      <Button size="sm" onClick={() => setAdding({})}>
                        Create First Task
                      </Button>
                    ) : null
                  }
                />
              )}
              <BoardView
                board={board}
                fields={fields}
                ctx={{ fields, people, links }}
                menuFor={taskMenu}
                onOpen={setOpenId}
                canAddTask={allowCreateTask}
                onMove={(itemId, value) =>
                  gridProps.onItemChange?.({
                    itemId,
                    fieldId: board.field.id,
                    value,
                  })
                }
                canMoveColumn={
                  canManageProject && !readOnly && Boolean(onMoveStatus)
                }
                onMoveColumn={(fromId, toId) => {
                  if (!statuses || !onMoveStatus) return
                  const fromIdx = statuses.findIndex((s) => s.id === fromId)
                  const toIdx = statuses.findIndex((s) => s.id === toId)
                  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx)
                    return
                  const moved = statuses[fromIdx]
                  const afterId =
                    fromIdx < toIdx
                      ? toId
                      : toIdx === 0
                        ? null
                        : statuses[toIdx - 1].id
                  onMoveStatus({
                    id: moved.id,
                    afterId,
                    version: moved.version,
                  }).catch(() => {})
                }}
                onAddTask={(column) =>
                  setPrompt({
                    title: `Add task to ${column.label}`,
                    label: 'Task name',
                    submitLabel: 'Add task',
                    onSubmit: (title) =>
                      onAddTask({
                        title,
                        groupId: groups[0]?.id,
                        values: { [board.field.id]: columnValue(column.id) },
                      }),
                  })
                }
              />
            </div>
          ) : (
            <EmptyState
              compact
              icon={KanbanSquare}
              title="Board requires a Status column"
              description="Add a Status column to this project to group tasks on the board."
            />
          ))}
        {activeView === 'calendar' && (
          <CalendarView
            items={items}
            groups={groups}
            fields={fields}
            view={view}
            ctx={{ fields, people, links }}
            today={now ? todayOf(now) : undefined}
            status={status}
            readOnly={readOnly}
            canAddTask={allowCreateTask}
            onCreateTask={() => setAdding({})}
            onOpen={setOpenId}
            onAddTask={(day) => allowCreateTask && setAdding({ day })}
            onReschedule={reschedule}
          />
        )}
        {activeView === 'list' &&
          (empty ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks yet"
              description={
                readOnly
                  ? 'This project is archived and read-only.'
                  : 'Create your first task or add a section to start organizing work.'
              }
              actions={
                !readOnly && (allowCreateTask || allowCreateSection) ? (
                  <>
                    {allowCreateTask && (
                      <Button onClick={() => setAdding({})}>
                        Create First Task
                      </Button>
                    )}
                    {allowCreateSection && (
                      <Button variant="secondary" onClick={askForSection}>
                        Add Section
                      </Button>
                    )}
                  </>
                ) : null
              }
            />
          ) : (
            <div className="relative">
              <TaskGrid
                label="Tasks"
                groups={groups}
                items={items}
                fields={fields}
                view={view}
                onViewChange={onViewChange}
                status={status}
                onRetry={onRetry}
                errorMessage="The tasks could not be loaded."
                onRowContextMenu={onRowContextMenu}
                onColumnContextMenu={columns.onColumnContextMenu}
                people={people}
                links={links}
                onValueRejected={({ error }) => say(error)}
                maxDepth={maxDepth}
                onOpenItem={setOpenId}
                onToggleComplete={(itemId, completed) =>
                  onDetailsChange({ itemId, patch: { completed } })
                }
                onAddSubtask={startSubtask}
                creatingUnder={creatingUnder}
                onCreateSubtask={createSubtask}
                onCancelCreate={() => setCreatingUnder(null)}
                creatingInGroup={creatingInGroup}
                onCreateGroupTask={({ groupId, title }) =>
                  onAddTask({ title, groupId })
                }
                onCancelCreateGroupTask={() => setCreatingInGroup(null)}
                renderEmptyGroupRow={(groupId) =>
                  allowCreateTask && groupId ? (
                    <button
                      type="button"
                      onClick={() => startGroupTask(groupId)}
                      title="Add task"
                      className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-sm text-fg-muted hover:bg-page hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
                    >
                      <Plus className="size-3.5" aria-hidden="true" /> Add task
                    </button>
                  ) : (
                    'No items in this group.'
                  )
                }
                renderGroup={(group) => {
                  const index = Math.max(
                    0,
                    groups.findIndex((g) => g.id === group.id),
                  )
                  return (
                    <GroupHeaderCell
                      group={group}
                      chipClass={SECTION_CHIPS[index % SECTION_CHIPS.length]}
                      canCreateTask={allowCreateTask}
                      canManageSection={allowCreateSection}
                      onRename={(name) =>
                        onSectionAction({
                          type: 'rename',
                          groupId: group.id,
                          name,
                        })
                      }
                      onAddTask={() => startGroupTask(group.id)}
                      menuItems={sectionMenuItems(group)}
                    />
                  )
                }}
                {...gridProps}
              />
              <button
                ref={addButtonRef}
                type="button"
                aria-label="Add column"
                aria-haspopup="dialog"
                aria-expanded={columns.picker}
                onClick={columns.openAddColumn}
                className="absolute top-0 right-0 z-30 flex size-10 items-center justify-center rounded-tr-xl border-b border-l border-border bg-page text-fg-secondary hover:bg-brand-subtle hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
      </div>

      {status === 'ready' &&
        activeView === 'list' &&
        !empty &&
        allowCreateSection && (
          <div>
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={askForSection}
            >
              <Plus className="size-4" aria-hidden="true" /> Add Section
            </Button>
          </div>
        )}

      {contextMenu && (
        <MenuList
          items={contextMenu.items}
          label={contextMenu.label}
          position={contextMenu.position}
          onClose={() => setContextMenu(null)}
        />
      )}
      {openItem && (
        <TaskDetailsPanel
          key={openItem.id}
          item={openItem}
          items={items}
          groups={groups}
          fields={fields}
          ctx={{ fields, people, links }}
          project={project}
          currentUserId={currentUserId ?? people?.[0]?.value ?? ''}
          onClose={() => setOpenId(null)}
          maxDepth={maxDepth}
          persistenceNote={persistenceNote}
          handlers={{
            onItemChange: gridProps.onItemChange,
            onDetailsChange,
            onAddSubtask: createSubtask,
            onMoveItem: gridProps.onMoveItem,
            onOpen: setOpenId,
            onNotice: say,
            onDuplicate: (itemId) =>
              onTaskAction({ type: 'duplicate', itemId }),
            onRequestDelete: requestDelete,
            onCopyLink: copyTaskLink,
            getMenuItems: taskMenu,
          }}
        />
      )}
      <ColumnManagerOverlays
        manager={columns}
        getAnchor={getAddButton}
        fields={fields}
        view={view}
        links={links}
        onManageStatuses={
          statuses
            ? () => {
                columns.closeManage()
                setStatusesOpen(true)
              }
            : undefined
        }
      />
      <DeleteGroupDialog
        key={deleteGroup?.id ?? 'none'}
        group={deleteGroup}
        groups={groups}
        onClose={() => setDeleteGroup(null)}
        onConfirm={({ group, moveItemsTo }) =>
          onSectionAction({
            type: 'delete',
            groupId: group.id,
            moveItemsTo,
          })
        }
      />
      {statuses && (
        <ManageStatusesDialog
          open={statusesOpen}
          statuses={statuses}
          statusesState={statusesState}
          canManage={canManageProject && !readOnly}
          onClose={() => setStatusesOpen(false)}
          onCreate={onCreateStatus}
          onUpdate={onUpdateStatus}
          onDelete={onDeleteStatus}
          onMove={onMoveStatus}
        />
      )}
      <PromptDialog
        key={prompt ? prompt.title + (prompt.initial ?? '') : 'none'}
        prompt={prompt}
        onClose={() => setPrompt(null)}
      />
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      <AddTaskDialog
        open={Boolean(adding)}
        groups={groups}
        defaultGroupId={adding?.groupId}

        onClose={() => setAdding(null)}
        onAdd={(task) =>
          onAddTask(
            adding?.day && dueField
              ? { ...task, values: { [dueField.id]: adding.day } }
              : task,
          )
        }
      />
      <Dialog
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="List info"
      >
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
          <dt className="text-fg-muted">Project</dt>
          <dd>
            {project.code} · {project.name}
          </dd>
          <dt className="text-fg-muted">Sections</dt>
          <dd>{groups.length}</dd>
          <dt className="text-fg-muted">Tasks</dt>
          <dd>{items.filter((i) => !i.parentId).length}</dd>
          <dt className="text-fg-muted">Subtasks</dt>
          <dd>{items.filter((i) => i.parentId).length}</dd>
          <dt className="text-fg-muted">Fields</dt>
          <dd>{fields.length}</dd>
        </dl>
      </Dialog>
    </div>
  )
}

export default ProjectListScreen
