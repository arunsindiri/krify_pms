import { useState } from 'react'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import Textarea from '@/shared/ui/Textarea'

const MAX_NAME = 255
const MAX_DESCRIPTION = 10000

function CreateProjectFormBody({
  onClose,
  spaces,
  defaultSpaceId,
  onCreate,
  isSaving,
  error,
}) {
  const [name, setName] = useState('')
  const [spaceId, setSpaceId] = useState(defaultSpaceId ?? spaces[0]?.id ?? '')
  const [description, setDescription] = useState('')
  const [problem, setProblem] = useState('')

  function submit(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setProblem('Enter a project name.')
    if (trimmed.length > MAX_NAME) {
      return setProblem(`Use ${MAX_NAME} characters or fewer.`)
    }
    if (description.trim().length > MAX_DESCRIPTION) {
      return setProblem(
        `Description must be ${MAX_DESCRIPTION} characters or fewer.`,
      )
    }
    if (!spaceId) return setProblem('Choose a space.')
    setProblem('')
    onCreate({
      name: trimmed,
      spaceId,
      ...(description.trim() ? { description: description.trim() } : {}),
    })
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Input
        label="Project name"
        required
        autoFocus
        placeholder="Enter project name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={problem || undefined}
      />
      <Select
        label="Space (location)"
        value={spaceId}
        onChange={(event) => setSpaceId(event.target.value)}
      >
        {spaces.map((space) => (
          <option key={space.id} value={space.id}>
            {space.name}
          </option>
        ))}
      </Select>
      <Textarea
        label="Description"
        rows={3}
        placeholder="Optional summary of the project"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <DialogActions
        onCancel={onClose}
        submitLabel="Create"
        isLoading={isSaving}
        error={error}
      />
    </form>
  )
}

/**
 * The Create Project dialog (Figma 146:3914) aligned with POST /api/v1/projects:
 * sends only `spaceId`, `name`, and optional `description`.
 */
function CreateProjectDialog({
  open,
  onClose,
  spaces,
  defaultSpaceId,
  onCreate,
  isSaving = false,
  error,
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Create Project">
      {open && (
        <CreateProjectFormBody
          key={defaultSpaceId ?? 'default'}
          onClose={onClose}
          spaces={spaces}
          defaultSpaceId={defaultSpaceId}
          onCreate={onCreate}
          isSaving={isSaving}
          error={error}
        />
      )}
    </Dialog>
  )
}

export default CreateProjectDialog
