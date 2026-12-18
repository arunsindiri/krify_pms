import {
  addChecklist,
  addChecklistItem,
  removeChecklist,
  removeChecklistItem,
  renameChecklist,
  toggleChecklistItem,
} from '@/modules/work-items/model/taskChecklists'
import { applyLinks } from '@/modules/work-items/model/taskDependencies'
import { detailsOf } from '@/modules/work-items/model/taskDetails'
import {
  addComment,
  removeComment,
} from '@/modules/work-items/model/taskThread'

/**
 * What the Task Details panel can do to the open task, as plain functions over
 * the screen's callbacks. The panel owns no task state: each action builds the
 * change with the pure model rules and reports it, and the caller (the one
 * owner of the items) applies it, so grid and panel always show the same task.
 *
 * @param {object} args
 * @param {object} args.item The open task.
 * @param {object[]} args.items All items of the project (for dependencies).
 * @param {{ value: string, label: string }[]} args.people
 * @param {string} args.currentUserId Author of new comments.
 * @param {object} args.handlers The screen's callbacks: onItemChange,
 *   onDetailsChange, onAddSubtask, onMoveItem, onOpen, onNotice.
 */
export function useTaskDetailsActions({
  item,
  items,
  people,
  currentUserId,
  handlers,
}) {
  const itemId = item.id
  const details = detailsOf(item)
  const changeDetails = (patch) => handlers.onDetailsChange({ itemId, patch })
  return {
    changeValue: (fieldId, value) =>
      handlers.onItemChange({ itemId, fieldId, value }),
    changeDetails,
    changeSubtaskValue: (subtaskId, fieldId, value) =>
      handlers.onItemChange({ itemId: subtaskId, fieldId, value }),
    addChecklist: (title) =>
      changeDetails({ checklists: addChecklist(details.checklists, title) }),
    renameChecklist: (id, title) =>
      changeDetails({
        checklists: renameChecklist(details.checklists, id, title),
      }),
    removeChecklist: (id) =>
      changeDetails({ checklists: removeChecklist(details.checklists, id) }),
    addChecklistItem: (id, text) =>
      changeDetails({
        checklists: addChecklistItem(details.checklists, id, text),
      }),
    toggleChecklistItem: (id, itemId) =>
      changeDetails({
        checklists: toggleChecklistItem(details.checklists, id, itemId),
      }),
    removeChecklistItem: (id, itemId) =>
      changeDetails({
        checklists: removeChecklistItem(details.checklists, id, itemId),
      }),
    complete: (id, completed) =>
      handlers.onDetailsChange({ itemId: id, patch: { completed } }),
    addSubtask: (title) => handlers.onAddSubtask({ parentId: itemId, title }),
    addComment: (text, replyTo = null) =>
      changeDetails(
        addComment(details, { text, authorId: currentUserId, people, replyTo }),
      ),
    removeComment: (commentId) =>
      changeDetails(removeComment(details, commentId)),
    // the modal's whole selection of links: every task whose record changes is updated
    applyLinks: (selected) =>
      applyLinks(items, itemId, selected).forEach((change) =>
        handlers.onDetailsChange(change),
      ),
    moveToGroup: (groupId) =>
      handlers.onMoveItem({
        id: itemId,
        toGroupId: groupId,
        toParentId: null,
        beforeId: null,
      }),
    open: handlers.onOpen,
    reject: handlers.onNotice,
  }
}
