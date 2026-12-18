import {
  useArchiveProject,
  useDeleteProject,
  useRestoreProject,
} from '@/modules/admin/api/projectQueries'
import ProjectFormDialog from '@/modules/admin/components/projects/ProjectFormDialog'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'

/**
 * Coordinates create, edit, archive, restore and delete dialogs for projects.
 */
function ProjectActionDialogs({
  target,
  onClose,
  onNotice,
  onDeleted,
  spaces,
  defaultSpaceId,
  ownerOptions,
}) {
  const archive = useArchiveProject()
  const restore = useRestoreProject()
  const remove = useDeleteProject()
  const kind = target?.kind
  const project = target?.project

  const confirmations = {
    archive: {
      title: 'Archive project?',
      description: project
        ? `${project.name} (${project.code}) will become read-only and hidden from default project lists. You can restore it later.`
        : '',
      confirmLabel: 'Archive',
      danger: true,
      onConfirm: async () => {
        await archive.mutateAsync({ id: project.id })
        onNotice?.(`${project.name} archived.`)
      },
    },
    restore: {
      title: 'Restore project?',
      description: project
        ? `${project.name} (${project.code}) will become editable and visible again.`
        : '',
      confirmLabel: 'Restore',
      onConfirm: async () => {
        await restore.mutateAsync({ id: project.id })
        onNotice?.(`${project.name} restored.`)
      },
    },
    delete: {
      title: 'Delete project?',
      description: project
        ? `Permanently delete ${project.name} (${project.code})? Only empty projects without work items can be deleted.`
        : '',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await remove.mutateAsync({ id: project.id })
        onNotice?.(`${project.name} deleted.`)
        onDeleted?.()
      },
    },
  }

  return (
    <>
      <ProjectFormDialog
        open={kind === 'create' || kind === 'edit'}
        mode={kind === 'edit' ? 'edit' : 'create'}
        project={project}
        spaces={spaces}
        defaultSpaceId={target?.spaceId ?? defaultSpaceId}
        ownerOptions={ownerOptions}
        onClose={onClose}
        onDone={(saved) =>
          onNotice?.(
            kind === 'edit'
              ? `Updated ${saved?.name ?? project?.name ?? 'project'}.`
              : `Created ${saved?.name ?? 'project'}.`,
          )
        }
      />

      <ConfirmDialog
        confirm={project ? (confirmations[kind] ?? null) : null}
        onClose={onClose}
        describeError={(err) => describeAdminError(err).message}
      />
    </>
  )
}

export default ProjectActionDialogs
