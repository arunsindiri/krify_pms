import {
  useCreateTeam,
  useDeleteTeam,
  useUpdateTeam,
} from '@/modules/admin/api/teamQueries'
import TeamFormDialog from '@/modules/admin/components/teams/TeamFormDialog'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import ConfirmDialog from '@/shared/ui/ConfirmDialog'

/**
 * Dialog coordinator for team create, edit (with If-Match version), and delete.
 * `target` is `{ kind: 'create' | 'edit' | 'delete', team? }` or null.
 */
function TeamActionDialogs({ target, onClose, onDone }) {
  const create = useCreateTeam()
  const update = useUpdateTeam()
  const remove = useDeleteTeam()
  const { kind, team } = target ?? {}

  const confirm =
    kind === 'delete' && team
      ? {
          title: 'Delete team?',
          description: `“${team.name}” and all of its team memberships will be permanently removed. This does not change anyone's space or project access.`,
          confirmLabel: 'Delete team',
          danger: true,
          onConfirm: async () => {
            await remove.mutateAsync({ id: team.id })
            onDone?.(`Deleted “${team.name}”.`, 'delete', team)
          },
        }
      : null

  return (
    <>
      <TeamFormDialog
        key={`${kind}-${team?.id ?? 'new'}-${team?.version ?? 0}`}
        open={kind === 'create' || kind === 'edit'}
        team={kind === 'edit' ? team : null}
        onClose={onClose}
        onSubmit={async ({ name, leadId }) => {
          if (kind === 'create') {
            const created = await create.mutateAsync({ name, leadId })
            onDone?.(`Created “${name}”.`, 'create', created)
          } else if (team) {
            const updated = await update.mutateAsync({
              id: team.id,
              version: team.version,
              name,
              leadId,
            })
            onDone?.(`Saved “${name}”.`, 'edit', updated)
          }
        }}
      />
      <ConfirmDialog
        confirm={confirm}
        onClose={onClose}
        describeError={(error) => describeAdminError(error).message}
      />
    </>
  )
}

export default TeamActionDialogs
