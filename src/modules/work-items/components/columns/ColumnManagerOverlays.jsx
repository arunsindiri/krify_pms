import { ArrowDownAZ, ArrowUpAZ, EyeOff, Pencil, Trash2 } from 'lucide-react'
import AddColumnPopover from '@/modules/work-items/components/columns/AddColumnPopover'
import ColumnDialog from '@/modules/work-items/components/columns/ColumnDialog'
import ManageColumnsDialog from '@/modules/work-items/components/columns/ManageColumnsDialog'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'
import { MenuList } from '@/shared/ui/Menu'

/**
 * The popover, dialogs and header menu of the column tools (see
 * useColumnManager). `getAnchor` returns the "+" button the Add column menu
 * hangs from.
 */
function ColumnManagerOverlays({
  manager,
  getAnchor,
  fields,
  view,
  links,
  onManageStatuses,
}) {
  const menuField = manager.menu?.field
  const isTitle = menuField && fields[0].id === menuField.id
  const items = menuField
    ? [
        ...(!isTitle
          ? [
              {
                id: 'edit',
                label: 'Edit column…',
                icon: Pencil,
                onSelect: () =>
                  menuField.type === 'status' && onManageStatuses
                    ? onManageStatuses()
                    : manager.editColumn(menuField),
              },
            ]
          : []),
        ...(manager.canSort(menuField)
          ? [
              {
                id: 'asc',
                label: 'Sort ascending',
                icon: ArrowDownAZ,
                onSelect: () => manager.sortBy(menuField, 'asc'),
                separatorBefore: !isTitle,
              },
              {
                id: 'desc',
                label: 'Sort descending',
                icon: ArrowUpAZ,
                onSelect: () => manager.sortBy(menuField, 'desc'),
              },
            ]
          : []),
        ...(!isTitle
          ? [
              {
                id: 'hide',
                label: 'Hide column',
                icon: EyeOff,
                separatorBefore: true,
                onSelect: () => manager.hide(menuField),
              },
              {
                id: 'delete',
                label: 'Delete column…',
                icon: Trash2,
                danger: true,
                onSelect: () => manager.askDelete(menuField),
              },
            ]
          : []),
      ]
    : []
  return (
    <>
      {manager.picker && (
        <AddColumnPopover
          getAnchor={getAnchor}
          onClose={manager.closePicker}
          onPick={manager.pickType}
          onMore={() => {
            manager.closePicker()
            manager.openManage()
          }}
        />
      )}
      {manager.dialog && (
        <ColumnDialog
          key={manager.dialog.key}
          typeId={manager.dialog.typeId}
          field={manager.dialog.field}
          fields={fields}
          links={links}
          onClose={manager.closeDialog}
          onSubmit={manager.submitDialog}
        />
      )}
      {manager.managing && (
        <ManageColumnsDialog
          fields={fields}
          visibility={view.columnState.visibility}
          onClose={manager.closeManage}
          onEdit={manager.editColumn}
          onToggleVisible={manager.toggleVisible}
          onDelete={manager.askDelete}
          onManageStatuses={onManageStatuses}
        />
      )}
      {menuField && (
        <MenuList
          items={items}
          label={`Column ${menuField.label}`}
          position={manager.menu.position}
          onClose={manager.closeMenu}
        />
      )}
      <ConfirmDialog confirm={manager.confirm} onClose={manager.closeConfirm} />
    </>
  )
}

export default ColumnManagerOverlays
