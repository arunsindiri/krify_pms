import { useState } from 'react'
import {
  useCreateProject,
  useUpdateProject,
} from '@/modules/admin/api/projectQueries'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Dialog from '@/shared/ui/Dialog'
import DialogActions from '@/shared/ui/DialogActions'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import Textarea from '@/shared/ui/Textarea'

const MAX_NAME = 255
const MAX_DESCRIPTION = 10000

const STATUS_TRANSITIONS = {
  draft: ['draft', 'active'],
  active: ['active', 'on_hold', 'completed'],
  on_hold: ['on_hold', 'active', 'completed'],
  completed: ['completed', 'active'],
}

const STATUS_LABELS = {
  draft: 'Draft',
  active: 'Active',
  on_hold: 'On hold',
  completed: 'Completed',
}

const HEALTH_OPTIONS = [
  { value: 'not_set', label: 'Not set' },
  { value: 'on_track', label: 'On track' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'off_track', label: 'Off track' },
]

const CATEGORY_OPTIONS = [
  { value: '', label: 'None' },
  { value: 'project', label: 'Project' },
  { value: 'project_maintenance', label: 'Project maintenance' },
  { value: 'krify_product', label: 'Krify product' },
  { value: 'other_company_product', label: 'Other company product' },
]

const PRIORITY_OPTIONS = [
  { value: '', label: 'None' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
]

function ProjectFormBody({
  mode,
  project,
  spaces = [],
  defaultSpaceId = '',
  ownerOptions = [],
  onClose,
  onDone,
}) {
  const isEdit = mode === 'edit'
  const create = useCreateProject()
  const update = useUpdateProject()

  const [spaceId, setSpaceId] = useState(
    project?.spaceId ?? defaultSpaceId ?? spaces[0]?.id ?? '',
  )
  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [status, setStatus] = useState(project?.status ?? 'active')
  const [health, setHealth] = useState(project?.health ?? 'not_set')
  const [category, setCategory] = useState(project?.category ?? '')
  const [priority, setPriority] = useState(project?.priority ?? '')
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? '')
  const [startDate, setStartDate] = useState(project?.startDate ?? '')
  const [dueDate, setDueDate] = useState(project?.dueDate ?? '')
  const [nameError, setNameError] = useState('')
  const [dateError, setDateError] = useState('')
  const [error, setError] = useState('')

  const saving = create.isPending || update.isPending
  const allowedStatuses = STATUS_TRANSITIONS[project?.status] ?? [
    project?.status ?? 'active',
  ]

  async function submit(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('Enter a project name.')
      return
    }
    if (trimmed.length > MAX_NAME) {
      setNameError(`Use ${MAX_NAME} characters or fewer.`)
      return
    }
    if (description.trim().length > MAX_DESCRIPTION) {
      setError(`Description must be ${MAX_DESCRIPTION} characters or fewer.`)
      return
    }
    if (isEdit && startDate && dueDate && dueDate < startDate) {
      setDateError('Due date must be on or after the start date.')
      return
    }
    if (!isEdit && !spaceId) {
      setError('Choose a space.')
      return
    }

    setNameError('')
    setDateError('')
    setError('')

    try {
      if (isEdit) {
        const changes = {
          name: trimmed,
          description: description.trim() || null,
          status,
          health,
          category: category || null,
          priority: priority || null,
          startDate: startDate || null,
          dueDate: dueDate || null,
        }
        if (ownerId) changes.ownerId = ownerId
        const saved = await update.mutateAsync({
          id: project.id,
          changes,
          version: project.version,
        })
        onDone?.(saved)
      } else {
        const created = await create.mutateAsync({
          spaceId,
          name: trimmed,
          description: description.trim() || undefined,
        })
        onDone?.(created)
      }
      onClose()
    } catch (err) {
      setError(describeAdminError(err).message)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {!isEdit && (
        <Select
          label="Space"
          value={spaceId}
          onChange={(e) => setSpaceId(e.target.value)}
          disabled={Boolean(defaultSpaceId)}
        >
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      )}

      <Input
        label="Project name"
        required
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Customer Portal"
        error={nameError || undefined}
      />

      <Textarea
        label="Description"
        rows={3}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Optional summary of the project"
      />

      {isEdit && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {allowedStatuses.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s] ?? s}
                </option>
              ))}
            </Select>
            <Select
              label="Health"
              value={health}
              onChange={(e) => setHealth(e.target.value)}
            >
              {HEALTH_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>

          {ownerOptions.length > 0 && (
            <Select
              label="Owner"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              helperText="Must be an active member of this project."
            >
              {ownerOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="Due date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              error={dateError || undefined}
            />
          </div>
        </>
      )}

      <DialogActions
        onCancel={onClose}
        submitLabel={isEdit ? 'Save changes' : 'Create project'}
        isLoading={saving}
        error={error}
      />
    </form>
  )
}

/**
 * Create or Edit project dialog aligned with POST /v1/projects and PATCH /v1/projects/{id}.
 */
function ProjectFormDialog({
  open,
  mode,
  project,
  spaces,
  defaultSpaceId,
  ownerOptions,
  onClose,
  onDone,
}) {
  const isEdit = mode === 'edit'
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit project' : 'Create project'}
      description={
        isEdit
          ? 'Update project details, status, health, or schedule.'
          : 'Create a project inside a space. Its code is generated automatically.'
      }
    >
      {open && (
        <ProjectFormBody
          key={`${mode}-${project?.id ?? defaultSpaceId ?? 'new'}-${project?.version ?? 0}`}
          mode={mode}
          project={project}
          spaces={spaces}
          defaultSpaceId={defaultSpaceId}
          ownerOptions={ownerOptions}
          onClose={onClose}
          onDone={onDone}
        />
      )}
    </Dialog>
  )
}

export default ProjectFormDialog
