import {
  useArchiveWorkspace,
  useCreateWorkspace,
  useDeleteWorkspace,
  useRestoreWorkspace,
  useUpdateWorkspace,
} from '@/modules/admin/api/workspaceQueries'
import SpaceFormDialog from '@/modules/admin/components/spaces/SpaceFormDialog'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'

/**
 * The dialog for whichever space action is open, and the mutation behind it.
 * `target` is `{ kind: 'create' | 'edit' | 'archive' | 'restore' | 'delete',
 * space? }` or null; `onDone(message, kind, space)` reports the outcome so the
 * screen can show a status line (and leave a page after a delete).
 */
function SpaceActionDialogs({ target, onClose, onDone }) {
  const create = useCreateWorkspace()
  const update = useUpdateWorkspace()
  const archive = useArchiveWorkspace()
  const restore = useRestoreWorkspace()
  const remove = useDeleteWorkspace()
  const { kind, space } = target ?? {}

  const confirmations = {
    archive: {
      title: 'Archive space?',
      description: `${space?.name} becomes read-only and is hidden from the default list. You can restore it later.`,
      confirmLabel: 'Archive',
      onConfirm: async () => {
        await archive.mutateAsync({ id: space.id })
        onDone(`Archived “${space.name}”.`, kind, space)
      },
    },
    restore: {
      title: 'Restore space?',
      description: `${space?.name} becomes editable again.`,
      confirmLabel: 'Restore',
      onConfirm: async () => {
        await restore.mutateAsync({ id: space.id })
        onDone(`Restored “${space.name}”.`, kind, space)
      },
    },
    delete: {
      title: 'Delete space?',
      description: `${space?.name} will be deleted. This works only for a space without projects; archive it instead to keep its history.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await remove.mutateAsync({ id: space.id })
        onDone(`Deleted “${space.name}”.`, kind, space)
      },
    },
  }

  return (
    <>
      <SpaceFormDialog
        key={`${kind}-${space?.id ?? 'new'}-${space?.version ?? 0}`}
        open={kind === 'create' || kind === 'edit'}
        space={kind === 'edit' ? space : null}
        onClose={onClose}
        onSubmit={async ({ name, description }) => {
          if (kind === 'create') {
            await create.mutateAsync({ name, description })
            onDone(`Added “${name}”.`, kind)
          } else {
            // null clears the description; the backend treats absent as unchanged
            await update.mutateAsync({
              id: space.id,
              version: space.version,
              changes: { name, description: description || null },
            })
            onDone(`Saved “${name}”.`, kind, space)
          }
        }}
      />
      <ConfirmDialog
        confirm={confirmations[kind] ?? null}
        onClose={onClose}
        describeError={(error) => describeAdminError(error).message}
      />
    </>
  )
}

export default SpaceActionDialogs
