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
 * Adds an active organisation user to a team (POST /teams/{teamId}/members).
 * Filters out users already present in `memberIds` and displays backend
 * validation or duplicate errors cleanly.
 */
function AddTeamMemberDialog({ open, onClose, memberIds, onAdd }) {
  const [search, setSearch] = useState('')
  const [userId, setUserId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const debounced = useDebouncedValue(search.trim())

  const users = useUsers(
    { search: debounced, status: 'active', pageSize: 100 },
    { enabled: open },
  )

  const candidates = useMemo(
    () => users.users.filter((user) => !memberIds.has(user.id)),
    [users.users, memberIds],
  )

  const close = () => {
    setSearch('')
    setUserId('')
    setError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (!userId) return
    setError('')
    setSaving(true)
    try {
      await onAdd({ userId })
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
      title="Add team member"
      description="Select an active organisation member to add to this team."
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
          label="Member"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          disabled={users.isPending || candidates.length === 0}
        >
          <option value="">
            {users.isPending
              ? 'Loading members…'
              : candidates.length === 0
                ? 'No available members found'
                : 'Select a member'}
          </option>
          {candidates.map((user) => (
            <option key={user.id} value={user.id}>
              {displayName(user)} ({user.email})
            </option>
          ))}
        </Select>
        <DialogActions
          onCancel={close}
          submitLabel="Add member"
          isLoading={saving}
          disabled={!userId}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default AddTeamMemberDialog
