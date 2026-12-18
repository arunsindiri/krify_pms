import { useRef, useState } from 'react'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Invites a user (POST /users/invitations): email (required), display name and
 * organisation role (both optional; the backend defaults the role to Member).
 * Closing resets the form because the parent unmounts the body with `open`.
 */
function InviteMemberDialog({ open, onClose, roles, onInvite, isInviting }) {
  const emailRef = useRef(null)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [roleId, setRoleId] = useState('')
  const [emailError, setEmailError] = useState('')
  const [submitError, setSubmitError] = useState('')

  const close = () => {
    setEmail('')
    setDisplayName('')
    setRoleId('')
    setEmailError('')
    setSubmitError('')
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    const trimmed = email.trim()
    if (!EMAIL_PATTERN.test(trimmed)) {
      setEmailError('Enter a valid email address.')
      return
    }
    setEmailError('')
    setSubmitError('')
    try {
      await onInvite({
        email: trimmed,
        displayName: displayName.trim(),
        roleId,
      })
      close()
    } catch (error) {
      setSubmitError(describeAdminError(error).message)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Invite member"
      description="They join as Invited and are linked the first time they sign in with Google."
      initialFocusRef={emailRef}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          ref={emailRef}
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
          autoComplete="off"
        />
        <Input
          label="Name (optional)"
          value={displayName}
          maxLength={255}
          onChange={(e) => setDisplayName(e.target.value)}
        />
        <Select
          label="Role"
          value={roleId}
          onChange={(e) => setRoleId(e.target.value)}
          helperText="Defaults to Member when left unset."
        >
          <option value="">Default (Member)</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </Select>
        <DialogActions
          onCancel={close}
          submitLabel="Send invitation"
          isLoading={isInviting}
          error={submitError}
        />
      </form>
    </Dialog>
  )
}

export default InviteMemberDialog
