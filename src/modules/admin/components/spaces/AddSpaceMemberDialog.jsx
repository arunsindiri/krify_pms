import { useMemo, useState } from 'react'
import { useUsers } from '@/modules/admin/api/adminQueries'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import { useDebouncedValue } from '@/modules/admin/lib/useDebouncedValue'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

/**
 * Adds an active user to a space with a space role (POST /space-members).
 * People come from the user directory search (needs org.users.read); people who
 * are already members are left out. The backend refuses a duplicate, an
 * archived space and a role of the wrong scope, and the dialog shows why.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {object[]} props.roles Space-scope roles.
 * @param {Set<string>} props.memberIds Users already in the space.
 * @param {(values: { userId: string, roleId: string }) => Promise<void>} props.onAdd
 */
function AddSpaceMemberDialog({
  open,
  onClose,
  roles,
  memberIds,
  onAdd,
  description = 'Give an active member access to this space.',
  roleLabel = 'Space role',
}) {
  const [search, setSearch] = useState('')
  const [userId, setUserId] = useState('')
  const [roleId, setRoleId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const debounced = useDebouncedValue(search.trim())
  const users = useUsers(
    { search: debounced, status: 'active' },
    { enabled: open },
  )
  const candidates = useMemo(
    () => users.users.filter((user) => !memberIds.has(user.id)),
    [users.users, memberIds],
  )
  // Default role: Member when the space roles include it, else the first one.
  const defaultRole = roles.find((r) => r.name === 'Member') ?? roles[0]
  const chosenRole = roleId || defaultRole?.id || ''

  const close = () => {
    setSearch('')
    setUserId('')
    setRoleId('')
    setError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (!userId || !chosenRole) return
    setError('')
    setSaving(true)
    try {
      await onAdd({ userId, roleId: chosenRole })
      close()
    } catch (err) {
      setError(describeAdminError(err).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Add member"
      description={description}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Find a person"
          type="search"
          placeholder="Name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Person"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          helperText={
            users.isPending
              ? 'Loading people…'
              : candidates.length === 0
                ? 'No one to add: everyone found is already a member.'
                : undefined
          }
        >
          <option value="">Choose a person</option>
          {candidates.map((user) => (
            <option key={user.id} value={user.id}>
              {displayName(user)} ({user.email})
            </option>
          ))}
        </Select>
        <Select
          label={roleLabel}
          value={chosenRole}
          onChange={(e) => setRoleId(e.target.value)}
        >
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </Select>
        <DialogActions
          onCancel={close}
          submitLabel="Add member"
          disabled={!userId || !chosenRole}
          isLoading={saving}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default AddSpaceMemberDialog
