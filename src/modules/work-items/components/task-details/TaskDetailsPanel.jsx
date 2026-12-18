import { useEffect, useRef, useState } from 'react'
import AttachmentsSection from '@/modules/work-items/components/task-details/AttachmentsSection'
import ChecklistsSection from '@/modules/work-items/components/task-details/ChecklistsSection'
import CommentsPanel from '@/modules/work-items/components/task-details/CommentsPanel'
import DependenciesSection from '@/modules/work-items/components/task-details/DependenciesSection'
import DescriptionSection from '@/modules/work-items/components/task-details/DescriptionSection'
import DetailsHeader from '@/modules/work-items/components/task-details/DetailsHeader'
import SubtasksSection from '@/modules/work-items/components/task-details/SubtasksSection'
import TaskSummary from '@/modules/work-items/components/task-details/TaskSummary'
import { useTaskDetailsActions } from '@/modules/work-items/components/task-details/useTaskDetailsActions'
import {
  adjacentItems,
  ancestorsOf,
  canAddSubtask,
  detailsOf,
  splitFields,
  subtaskProgress,
} from '@/modules/work-items/model/taskDetails'

/**
 * The Task Details dialog (Figma node 155:6636): a large dialog over a dimmed
 * page, full screen on a phone. A header bar (previous and next task,
 * breadcrumb, Share, copy link, actions, close) over two columns: the task on
 * the left (counts, section, title, properties, description, subtasks,
 * dependencies, checklists, attachments) and, on the right, Comments with the
 * activity feed and the composer. Each column scrolls on its own.
 *
 * It owns no task data. `item` and `items` are the screen's; every edit is
 * reported through `handlers`, so the grid and the dialog are two views of one
 * state. Everything here is frontend-only until the task APIs exist: the
 * `persistenceNote` says so (behind the header's preview indicator).
 *
 * @param {object} props
 * @param {object} props.item The open task or subtask.
 * @param {object[]} props.items
 * @param {object[]} props.groups
 * @param {object[]} props.fields
 * @param {object} props.ctx `{ fields, people, links }`.
 * @param {{ code: string, name: string }} props.project
 * @param {string} props.currentUserId
 * @param {() => void} props.onClose
 * @param {number | null} [props.maxDepth] Nesting limit, when the product sets one.
 * @param {string} [props.persistenceNote]
 * @param {object} props.handlers onItemChange, onDetailsChange, onAddSubtask,
 *   onMoveItem, onOpen, onNotice, onDuplicate, onRequestDelete, onCopyLink.
 */
function TaskDetailsPanel({
  item,
  items,
  groups,
  fields,
  ctx,
  project,
  currentUserId,
  onClose,
  maxDepth = null,
  persistenceNote,
  handlers,
}) {
  const titleFieldId = fields[0].id
  const people = ctx.people ?? []
  const details = detailsOf(item)
  const actions = useTaskDetailsActions({
    item,
    items,
    people,
    currentUserId,
    handlers,
  })
  const { summary, custom } = splitFields(fields)
  const parents = ancestorsOf(items, item.id)
  const { total: subtaskTotal } = subtaskProgress(items, item.id)
  const { prev, next } = adjacentItems(items, groups, item.id)
  const panelRef = useRef(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const title = String(item.values[titleFieldId] ?? '')

  // Focus moves into the dialog when it opens and back to where it was on close.
  useEffect(() => {
    const before = document.activeElement
    panelRef.current?.focus()
    return () => before?.focus?.()
  }, [])

  const menuItems = handlers.getMenuItems(item)

  return (
    <div
      className="fixed inset-0 z-40 bg-fg/40 backdrop-blur-[2px]"
      onPointerDown={(event) =>
        event.target === event.currentTarget && onClose()
      }
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Task details: ${title}`}
        onKeyDown={(event) => {
          // Escape closes the dialog, unless a menu or editor has used it (a field
          // being edited cancels its own edit first)
          if (
            event.key === 'Escape' &&
            !event.defaultPrevented &&
            !event.target.closest('input, textarea, select')
          ) {
            onClose()
          }
        }}
        className="absolute inset-0 flex flex-col overflow-hidden bg-surface font-ui shadow-2xl outline-none sm:inset-x-[5.45vw] sm:inset-y-[6.86vh] sm:rounded-2xl"
      >
        <DetailsHeader
          project={project}
          parents={parents}
          titleFieldId={titleFieldId}
          menuItems={menuItems}
          preview={
            persistenceNote
              ? { open: noteOpen, onToggle: () => setNoteOpen(!noteOpen) }
              : undefined
          }
          prev={prev}
          next={next}
          onOpen={handlers.onOpen}
          onShare={() => handlers.onNotice('Sharing needs a backend API.')}
          onCopyLink={() => handlers.onCopyLink(item.id)}
          onClose={onClose}
        />
        {noteOpen && persistenceNote && (
          <p
            id="task-preview-note"
            className="shrink-0 border-b border-border bg-warning-subtle px-5 py-1.5 text-xs text-fg-secondary"
          >
            {persistenceNote}
          </p>
        )}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_30rem] lg:overflow-hidden">
          <div className="space-y-8 px-8 py-7 lg:min-h-0 lg:overflow-y-auto">
            <TaskSummary
              item={item}
              parent={parents.at(-1)}
              title={title}
              details={details}
              subtaskTotal={subtaskTotal}
              summary={summary}
              custom={custom}
              ctx={ctx}
              groups={groups}
              actions={actions}
            />
            <div className="border-t border-border pt-6">
              <DescriptionSection
                value={details.description}
                onSave={(description) => actions.changeDetails({ description })}
              />
            </div>
            <SubtasksSection
              item={item}
              items={items}
              titleFieldId={titleFieldId}
              assigneeField={summary.assignee}
              ctx={ctx}
              canAdd={canAddSubtask(items, item.id, maxDepth)}
              actions={{
                open: handlers.onOpen,
                addSubtask: actions.addSubtask,
                complete: actions.complete,
                remove: handlers.onRequestDelete,
                changeSubtaskValue: actions.changeSubtaskValue,
                reject: actions.reject,
              }}
            />
            <DependenciesSection
              item={item}
              items={items}
              groups={groups}
              titleFieldId={titleFieldId}
              actions={actions}
            />
            <ChecklistsSection
              checklists={details.checklists}
              actions={actions}
            />
            <AttachmentsSection
              attachments={details.attachments}
              onChange={(attachments) => actions.changeDetails({ attachments })}
            />
          </div>
          <div className="min-h-96 border-t border-border lg:min-h-0 lg:border-t-0 lg:border-l">
            <CommentsPanel
              details={details}
              people={people}
              currentUserId={currentUserId}
              actions={actions}
            />
          </div>
        </div>
      </section>
    </div>
  )
}

export default TaskDetailsPanel
