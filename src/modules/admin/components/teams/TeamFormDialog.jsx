import { useMemo, useRef, useState } from 'react'
import { useUsers } from '@/modules/admin/api/adminQueries'
import { useUsersByIds } from '@/modules/admin/api/workspaceQueries'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import { displayName } from '@/modules/admin/lib/format'
import {
  ADMIN_PERMISSIONS,
  useAdminPermissions,
} from '@/modules/admin/lib/permissions'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

const NAME_MAX = 255

/**
 * Creates a team (no `team`) or edits one: name (required, 1-255 chars) and
 * optional team lead (leadId: uuid | null) per the Teams OpenAPI schema.
 */
function TeamFormDialog({ open, team, onClose, onSubmit }) {
  const { can } = useAdminPermissions()
  const canReadUsers = can(ADMIN_PERMISSIONS.USERS_READ)
  const nameRef = useRef(null)
  const [values, setValues] = useState(null)
  const [nameError, setNameError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const usersQuery = useUsers(
    { status: 'active', pageSize: 200 },
    { enabled: open && canReadUsers },
  )
  const teamLeadId = team?.leadId ?? ''
  const currentLeadQuery = useUsersByIds(teamLeadId ? [teamLeadId] : [], {
    enabled: open && canReadUsers && Boolean(teamLeadId),
  })

  const leadOptions = useMemo(() => {
    const byId = new Map()
    for (const user of usersQuery.users) {
      byId.set(user.id, user)
    }
    if (teamLeadId && !byId.has(teamLeadId)) {
      const existing = currentLeadQuery.byId.get(teamLeadId)
      if (existing) byId.set(existing.id, existing)
    }
    return [...byId.values()].map((user) => ({
      id: user.id,
      label: `${displayName(user)}${user.email ? ` (${user.email})` : ''}`,
    }))
  }, [usersQuery.users, currentLeadQuery.byId, teamLeadId])

  const current = values ?? {
    name: team?.name ?? '',
    leadId: team?.leadId ?? '',
  }

  const set = (key) => (event) =>
    setValues({ ...current, [key]: event.target.value })

  const close = () => {
    setValues(null)
    setNameError('')
    setError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    const name = current.name.trim()
    if (!name) {
      setNameError('Enter a team name.')
      return
    }
    setNameError('')
    setError('')
    setSaving(true)
    try {
      await onSubmit({
        name,
        leadId: current.leadId ? current.leadId : null,
      })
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
      title={team ? 'Edit team' : 'Create team'}
      description={
        team
          ? 'Update the team name or assign a team lead.'
          : 'Create a team and optionally assign a team lead.'
      }
      initialFocusRef={nameRef}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          ref={nameRef}
          label="Team name"
          placeholder="e.g. Platform Engineering"
          value={current.name}
          maxLength={NAME_MAX}
          error={nameError}
          onChange={set('name')}
        />
        {canReadUsers ? (
          <Select
            label="Team lead (optional)"
            value={current.leadId}
            onChange={set('leadId')}
            disabled={usersQuery.isPending}
          >
            <option value="">
              {usersQuery.isPending ? 'Loading members…' : 'No team lead'}
            </option>
            {leadOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
        ) : null}
        <DialogActions
          onCancel={close}
          submitLabel={team ? 'Save changes' : 'Create team'}
          isLoading={saving}
          error={error}
        />
      </form>
    </Dialog>
  )
}

export default TeamFormDialog
