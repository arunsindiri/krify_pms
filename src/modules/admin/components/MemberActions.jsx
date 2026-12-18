import { useState } from 'react'
import { Pencil, ShieldCheck } from 'lucide-react'
import {
  useChangeOrganisationRole,
  useSetUserStatus,
  useUpdateUser,
} from '@/modules/admin/api/adminQueries'
import ChangeRoleDialog from '@/modules/admin/components/ChangeRoleDialog'
import ConfirmStatusDialog from '@/modules/admin/components/ConfirmStatusDialog'
import EditMemberDialog from '@/modules/admin/components/EditMemberDialog'
import Button from '@/shared/ui/Button'

/**
 * The write actions on one member (edit, change role, deactivate or
 * reactivate), each behind its own permission flag, with their dialogs and the
 * outcome line. It owns the dialog state and the mutations.
 *
 * @param {object} props
 * @param {object} props.user
 * @param {object | null} props.membership
 * @param {string} [props.roleName]
 * @param {object[]} props.roles Organisation roles to choose from.
 * @param {{ edit: boolean, changeRole: boolean, toggleStatus: boolean }} props.can
 */
function MemberActions({ user, membership, roleName, roles, can }) {
  const updateUser = useUpdateUser()
  const changeRole = useChangeOrganisationRole()
  const setStatus = useSetUserStatus()
  const [editing, setEditing] = useState(false)
  const [roleTarget, setRoleTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [notice, setNotice] = useState('')

  // The grid row shape the dialogs share with the Members list.
  const memberRow = {
    id: user.id,
    user,
    membership,
    roleName: roleName ?? '',
  }
  const active = user.status === 'active'

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {can.edit && (
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => setEditing(true)}
          >
            <Pencil className="size-4" aria-hidden="true" /> Edit member
          </Button>
        )}
        {can.changeRole && (
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => setRoleTarget(memberRow)}
          >
            <ShieldCheck className="size-4" aria-hidden="true" /> Change role
          </Button>
        )}
        {can.toggleStatus && (
          <Button
            variant={active ? 'danger' : 'secondary'}
            onClick={() =>
              setStatusTarget({
                member: memberRow,
                status: active ? 'deactivated' : 'active',
              })
            }
          >
            {active ? 'Deactivate' : 'Reactivate'}
          </Button>
        )}
      </div>

      {notice && (
        <p role="status" className="basis-full text-sm text-fg-secondary">
          {notice}
        </p>
      )}

      <EditMemberDialog
        key={`edit-${user.version}`}
        user={user}
        open={editing}
        isSaving={updateUser.isPending}
        onClose={() => setEditing(false)}
        onSubmit={async (values) => {
          await updateUser.mutateAsync(values)
          setNotice('Member updated.')
        }}
      />
      <ChangeRoleDialog
        key={`role-${roleTarget?.id ?? 'closed'}`}
        member={roleTarget}
        roles={roles}
        isSaving={changeRole.isPending}
        onClose={() => setRoleTarget(null)}
        onSubmit={async (values) => {
          await changeRole.mutateAsync(values)
          setNotice('Role updated.')
        }}
      />
      <ConfirmStatusDialog
        key={`status-${statusTarget?.member.id ?? 'closed'}`}
        target={statusTarget}
        isSaving={setStatus.isPending}
        onClose={() => setStatusTarget(null)}
        onConfirm={async (values) => {
          await setStatus.mutateAsync(values)
          setNotice(
            values.status === 'active'
              ? 'Member reactivated.'
              : 'Member deactivated.',
          )
        }}
      />
    </>
  )
}

export default MemberActions
