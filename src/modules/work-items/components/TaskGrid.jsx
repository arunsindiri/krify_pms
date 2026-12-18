import { useMemo } from 'react'
import DataGrid from '@/shared/ui/data-grid/DataGrid'
import { resolveGridMove } from '../model/gridMoves'
import { coerceValue } from '../model/fieldTypes'
import { buildTaskRows } from '../model/taskRows'
import { toggleSelection } from '../model/selection'
import { canAddSubtask } from '../model/taskDetails'
import { buildTaskColumns } from './taskColumns'
import SubtaskCreateRow from './SubtaskCreateRow'

const GROUP_PREFIX = 'group:'

/**
 * The work-item table: groups, tasks, subtasks, selection, filtering,
 * sorting, inline editing and movement, built on the generic DataGrid.
 *
 * Controlled and backend-independent. It owns no items: it renders `items`
 * and reports intent. The caller applies changes (today local state in the
 * preview; later TanStack Query mutations with optimistic updates):
 * - `onItemChange({ itemId, fieldId, value })` for an inline edit;
 * - `onMoveItem({ id, toGroupId, toParentId, beforeId })` for a validated item
 *   move (apply with `applyMove`);
 * - `onMoveGroup({ groupId, beforeGroupId })` for a group move (apply with
 *   `moveGroup`);
 * - `onMoveRejected(reason)` for a refused move (`describeMoveRejection` gives
 *   user text);
 * - `onViewChange(nextView)` for sorting, filter, expansion, selection and
 *   column changes.
 *
 * Unconfirmed business rules are options: `maxDepth` (no limit by default),
 * `canMoveItem(item)` and `isItemEditable(item, field)`.
 *
 * @param {object} props
 * @param {string} [props.label]
 * @param {object[]} props.groups
 * @param {object[]} props.items
 * @param {object[]} props.fields Field definitions; the first is the title.
 * @param {object} props.view See useTaskGridView.
 * @param {(next: object) => void} props.onViewChange
 * @param {(target: { kind: 'item' | 'group', id: string }, event: import('react').MouseEvent) => void} [props.onRowContextMenu] Context menu on a task or section row; `id` is the item id or the group id. Call `event.preventDefault()` to replace the browser menu.
 * @param {(group: { id: string, name: string, count: number }) => import('react').ReactNode} [props.renderGroup] Custom content of a section row (default: name and item count).
 * @param {(fieldId: string, event: import('react').MouseEvent) => void} [props.onColumnContextMenu] Context menu on a column header; `fieldId` is the column's field id. Call `event.preventDefault()` to replace the browser menu.
 * @param {{ value: string, label: string }[]} [props.people] The project's members (People columns).
 * @param {{ projectId: string, projectName: string, records: { id: string, title: string }[] }[]} [props.links] Linkable records of other projects (Connect columns).
 * @param {(itemId: string) => void} [props.onOpenItem] The name was clicked (opens the task's details).
 * @param {(itemId: string, completed: boolean) => void} [props.onToggleComplete] The completion circle was toggled.
 * @param {(itemId: string) => void} [props.onAddSubtask] The Add subtask action of a row was used; the caller then sets `creatingUnder`.
 * @param {string | null} [props.creatingUnder] The task a new subtask is being named under (shows the inline create row).
 * @param {(subtask: { parentId: string, title: string }) => void} [props.onCreateSubtask]
 * @param {() => void} [props.onCancelCreate]
 * @param {(rejection: { itemId: string, fieldId: string, error: string }) => void} [props.onValueRejected] A value the column's rules refused (it is not applied).
 */
export default function TaskGrid({
  label = 'Work items',
  groups,
  items,
  fields,
  view,
  onViewChange,
  onItemChange,
  onMoveItem,
  onMoveGroup,
  onMoveRejected,
  maxDepth = null,
  canMoveItem,
  isItemEditable,
  renderGroup,
  onRowContextMenu,
  onColumnContextMenu,
  people,
  links,
  onValueRejected,
  onOpenItem,
  onToggleComplete,
  onAddSubtask,
  creatingUnder = null,
  onCreateSubtask,
  onCancelCreate,
  creatingInGroup = null,
  onCreateGroupTask,
  onCancelCreateGroupTask,
  renderEmptyGroupRow,
  status,
  errorMessage,
  onRetry,
  virtualization,
  maxHeight,
}) {
  // What a column may need from its project (see model/fieldTypes).
  const ctx = useMemo(
    () => ({ fields, people, links }),
    [fields, people, links],
  )
  const rows = useMemo(
    () =>
      buildTaskRows({
        groups,
        items,
        fields,
        view,
        isDraggable: canMoveItem,
        people,
        links,
        creatingUnder,
        creatingInGroup,
      }),
    [
      groups,
      items,
      fields,
      view,
      canMoveItem,
      people,
      links,
      creatingUnder,
      creatingInGroup,
    ],
  )
  const titleActions = useMemo(
    () =>
      onOpenItem || onToggleComplete || onAddSubtask
        ? {
            onOpen: onOpenItem,
            onToggleComplete,
            onAddSubtask,
            canAddSubtask: (item) => canAddSubtask(items, item.id, maxDepth),
          }
        : undefined,
    [onOpenItem, onToggleComplete, onAddSubtask, items, maxDepth],
  )
  const columns = useMemo(
    () =>
      buildTaskColumns(fields, {
        onItemChange,
        isItemEditable,
        ctx,
        titleActions,
      }),
    [fields, onItemChange, isItemEditable, ctx, titleActions],
  )
  const fieldById = useMemo(
    () => new Map(fields.map((field) => [field.id, field])),
    [fields],
  )

  const patchView = (patch) => onViewChange({ ...view, ...patch })

  const resolve = (payload) =>
    resolveGridMove({
      items,
      groups,
      payload,
      sorting: view.sorting,
      maxDepth,
      canMoveItem,
    })

  const handleRowMove = (payload) => {
    const result = resolve(payload)
    if (result.rejected) onMoveRejected?.(result.rejected)
    else if (result.group) onMoveGroup?.(result.group)
    else onMoveItem?.(result.move)
  }

  return (
    <DataGrid
      label={label}
      columns={columns}
      rows={rows}
      status={status}
      errorMessage={errorMessage}
      onRetry={onRetry}
      columnState={view.columnState}
      onColumnStateChange={(columnState) => patchView({ columnState })}
      sorting={view.sorting}
      onSortingChange={(sorting) => patchView({ sorting })}
      onToggleExpanded={(rowId) => {
        const open = rowId.startsWith(GROUP_PREFIX)
          ? view.expanded[rowId] === false
          : !view.expanded[rowId]
        patchView({ expanded: { ...view.expanded, [rowId]: open } })
      }}
      onToggleSelected={(rowId) =>
        patchView({ selected: toggleSelection(items, view.selected, rowId) })
      }
      onCellCommit={
        onItemChange
          ? ({ rowId, columnId, value }) => {
              // the column's own rules decide what may be stored
              const result = coerceValue(fieldById.get(columnId), value, ctx)
              if (result.error) {
                onValueRejected?.({
                  itemId: rowId,
                  fieldId: columnId,
                  error: result.error,
                })
              } else {
                onItemChange({
                  itemId: rowId,
                  fieldId: columnId,
                  value: result.value,
                })
              }
            }
          : undefined
      }
      isCellEditable={(row, column) =>
        isItemEditable
          ? isItemEditable(row.data, fieldById.get(column.id))
          : true
      }
      onRowMove={onMoveItem || onMoveGroup ? handleRowMove : undefined}
      canDropRow={(payload) => !resolve(payload).rejected}
      onRowContextMenu={
        onRowContextMenu
          ? (row, event) =>
              onRowContextMenu(
                row.kind === 'group'
                  ? { kind: 'group', id: row.id.slice(GROUP_PREFIX.length) }
                  : { kind: 'item', id: row.id },
                event,
              )
          : undefined
      }
      onColumnContextMenu={
        onColumnContextMenu
          ? (column, event) => onColumnContextMenu(column.id, event)
          : undefined
      }
      getRowLabel={(row) =>
        row.kind === 'group'
          ? row.data.name
          : row.kind === 'create'
            ? row.data.groupId
              ? 'New task'
              : 'New subtask'
            : row.kind === 'empty'
              ? 'Empty group'
              : String(row.data?.values?.[fields[0].id] ?? row.id)
      }
      renderGroupRow={(row) =>
        renderGroup ? (
          renderGroup(row.data)
        ) : (
          <span>
            {row.data.name}{' '}
            <span className="text-xs font-normal text-fg-muted">
              {row.data.count} items
            </span>
          </span>
        )
      }
      renderCreateRow={(row) =>
        row.data.groupId ? (
          <SubtaskCreateRow
            groupName={
              groups.find((g) => g.id === row.data.groupId)?.name ?? 'section'
            }
            onCreate={(title) =>
              onCreateGroupTask?.({ groupId: row.data.groupId, title })
            }
            onCancel={() => onCancelCreateGroupTask?.()}
          />
        ) : (
          <SubtaskCreateRow
            parentTitle={String(
              items.find((i) => i.id === row.data.parentId)?.values[
                fields[0].id
              ] ?? '',
            )}
            onCreate={(title) =>
              onCreateSubtask?.({ parentId: row.data.parentId, title })
            }
            onCancel={() => onCancelCreate?.()}
          />
        )
      }
      renderEmptyRow={
        renderEmptyGroupRow
          ? (row) =>
              renderEmptyGroupRow(
                row.id.startsWith('empty:')
                  ? row.id.slice('empty:'.length)
                  : undefined,
              )
          : undefined
      }
      emptyMessage="No work items."
      emptyRowMessage="No items in this group."
      virtualization={virtualization}
      maxHeight={maxHeight}
    />
  )
}
