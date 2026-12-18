import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import {
  describeAdminError,
  useCreateProjectGroup,
  useCreateStatusDefinition,
  useDeleteProjectGroup,
  useDeleteStatusDefinition,
  useMoveProjectGroup,
  useMoveStatusDefinition,
  useProject as useApiProject,
  useProjectGroups,
  useProjects as useApiProjects,
  useStatusDefinitions,
  useUpdateProject,
  useUpdateProjectGroup,
  useUpdateStatusDefinition,
  useWorkspace as useApiWorkspace,
  useWorkspaces as useApiWorkspaces,
} from '@/modules/admin'
import { NO_HOME_DATA } from '@/modules/workspace/model/homeData'

const HEALTH_TO_HOME_STATUS = {
  on_track: 'on-time',
  at_risk: 'at-risk',
  off_track: 'delayed',
}

const BACKEND_PRIORITY_TO_HOME = {
  urgent: 'urgent',
  high: 'high',
  normal: 'medium',
  low: 'low',
}

const TASKS_API_PENDING_NOTE =
  'Tasks, sections and custom columns will be editable once the work-items API is available.'

function mapHomeProjects(projects, spacesById) {
  return (projects ?? []).map((p) => {
    const space = spacesById.get(p.spaceId)
    return {
      id: p.id,
      code: p.code ?? '',
      name: p.name ?? '',
      category: p.category ? p.category.replace(/_/g, ' ') : 'Project',
      area: space?.name ?? 'Workspace',
      owner: { name: p.ownerId ? 'Assigned' : 'Unassigned' },
      status: HEALTH_TO_HOME_STATUS[p.health] ?? 'on-time',
      progress: p.progress ?? 0,
      dueDate: p.dueDate ?? '',
      priority: BACKEND_PRIORITY_TO_HOME[p.priority] ?? 'medium',
    }
  })
}

export function buildProjectFields(project, statusesOverride) {
  const rawStatuses = statusesOverride ?? project?.statuses ?? []
  const statusOptions = rawStatuses.map((s) => ({
    value: s.id,
    label: s.name,
    color: s.color || 'gray',
    category: s.category,
    showOnBoard: s.showOnBoard,
    isDefault: s.isDefault,
  }))
  const priorityOptions = (project?.priorities ?? []).map((p) => ({
    value: p.id,
    label: p.name,
    color: p.color || 'gray',
  }))
  const typeOptions = (project?.itemTypes ?? []).map((t) => ({
    value: t.id,
    label: t.name,
    color: t.color || 'gray',
  }))

  return [
    { id: 'title', label: 'Name', type: 'text', width: 430, editable: false },
    {
      id: 'status',
      label: 'Status',
      type: 'status',
      width: 160,
      config: { options: statusOptions },
    },
    {
      id: 'priority',
      label: 'Priority',
      type: 'priority',
      width: 160,
      config: { options: priorityOptions },
    },
    ...(typeOptions.length > 0
      ? [
          {
            id: 'itemType',
            label: 'Type',
            type: 'dropdown',
            width: 150,
            config: { options: typeOptions },
          },
        ]
      : []),
    {
      id: 'dueDate',
      label: 'Due date',
      type: 'date',
      display: 'short-date',
      width: 180,
    },
  ]
}

export function normalizeProjectScreenProps(
  project,
  space = null,
  { groups: groupsOverride, statuses: statusesOverride } = {},
) {
  const resolvedStatuses =
    Array.isArray(statusesOverride) && statusesOverride.length > 0
      ? statusesOverride
      : Array.isArray(project?.statuses)
        ? project.statuses
        : []
  const fields = buildProjectFields(project, resolvedStatuses)
  const groups =
    Array.isArray(groupsOverride) && groupsOverride.length > 0
      ? groupsOverride
      : Array.isArray(project?.groups)
        ? project.groups
        : []
  const archived = project.status === 'archived'
  const hasPerm = (code) =>
    Array.isArray(project.permissions)
      ? project.permissions.includes(code)
      : true
  const canCreateTask = !archived && hasPerm('work_item.create')
  const canUpdateProject = !archived && hasPerm('project.update')
  const canManageMembers = !archived && hasPerm('project.members.manage')

  return {
    project: {
      id: project.id,
      code: project.code ?? '',
      name: project.name ?? 'Untitled project',
      description: project.description ?? '',
      status: project.status ?? 'active',
      health: project.health ?? 'not_set',
      spaceId: project.spaceId ?? '',
      spaceName: space?.name ?? '',
      spaceTo: project.spaceId ? `/spaces/${project.spaceId}` : undefined,
      favorite: false,
      members: [],
    },
    groups,
    statuses: resolvedStatuses,
    items: [],
    fields,
    readOnly: archived,
    canCreateTask,
    canCreateSection: canUpdateProject,
    canManageProject: canUpdateProject,
    canManageMembers,
  }
}

function useRealHome(spaceId) {
  const projectsQuery = useApiProjects({ spaceId, pageSize: 100 })
  const spaceQuery = useApiWorkspace(spaceId, { enabled: Boolean(spaceId) })
  const spacesQuery = useApiWorkspaces({ pageSize: 200 })

  return useMemo(() => {
    if (projectsQuery.isPending || (spaceId && spaceQuery.isPending)) {
      return { status: 'loading', space: null, data: NO_HOME_DATA }
    }
    if (projectsQuery.isError) {
      return { status: 'error', space: null, data: NO_HOME_DATA }
    }
    const spacesById = new Map((spacesQuery.spaces ?? []).map((s) => [s.id, s]))
    const mapped = mapHomeProjects(projectsQuery.projects, spacesById)
    let onTime = 0
    let atRisk = 0
    let delayed = 0
    for (const p of projectsQuery.projects) {
      if (p.health === 'on_track') onTime += 1
      else if (p.health === 'at_risk') atRisk += 1
      else if (p.health === 'off_track') delayed += 1
    }
    const spaceObj = spaceQuery.data
      ? {
          code: spaceQuery.data.name.slice(0, 3).toUpperCase(),
          name: spaceQuery.data.name,
        }
      : null

    return {
      status: 'ready',
      space: spaceObj,
      data: {
        ...NO_HOME_DATA,
        projects: mapped,
        health: {
          total: projectsQuery.projects.length,
          onTime,
          atRisk,
          delayed,
        },
      },
    }
  }, [
    projectsQuery.isPending,
    projectsQuery.isError,
    projectsQuery.projects,
    spaceId,
    spaceQuery.isPending,
    spaceQuery.data,
    spacesQuery.spaces,
  ])
}

function useRealProject(projectId) {
  const query = useApiProject(projectId)
  const resolvedProjectId = query.data?.id ?? projectId
  const groupsQuery = useProjectGroups(resolvedProjectId, {
    enabled: Boolean(query.data?.id),
  })
  const statusesQuery = useStatusDefinitions(resolvedProjectId, {
    enabled: Boolean(query.data?.id),
  })
  const spaceQuery = useApiWorkspace(query.data?.spaceId, {
    enabled: Boolean(query.data?.spaceId),
  })
  const createGroup = useCreateProjectGroup()
  const updateGroup = useUpdateProjectGroup()
  const deleteGroup = useDeleteProjectGroup()
  const moveGroup = useMoveProjectGroup()
  const updateProject = useUpdateProject()
  const createStatus = useCreateStatusDefinition()
  const updateStatus = useUpdateStatusDefinition()
  const deleteStatus = useDeleteStatusDefinition()
  const moveStatus = useMoveStatusDefinition()
  const [notice, setNotice] = useState('')

  const normalized = useMemo(
    () =>
      query.data
        ? normalizeProjectScreenProps(query.data, spaceQuery.data ?? null, {
            groups: groupsQuery.data ? groupsQuery.groups : undefined,
            statuses: statusesQuery.data ? statusesQuery.statuses : undefined,
          })
        : null,
    [
      query.data,
      spaceQuery.data,
      groupsQuery.data,
      groupsQuery.groups,
      statusesQuery.data,
      statusesQuery.statuses,
    ],
  )

  const handleAddSection = useCallback(
    async (name) => {
      if (!resolvedProjectId) return
      setNotice('')
      try {
        await createGroup.mutateAsync({
          projectId: resolvedProjectId,
          name,
        })
        setNotice(`Added section “${name}”.`)
      } catch (err) {
        setNotice(describeAdminError(err).message)
      }
    },
    [createGroup, resolvedProjectId],
  )

  const handleSectionAction = useCallback(
    async ({ type, groupId, name, moveItemsTo }) => {
      if (!resolvedProjectId) return
      const group = normalized?.groups.find((g) => g.id === groupId)
      if (!group) return
      if (type === 'rename') {
        setNotice('')
        try {
          await updateGroup.mutateAsync({
            projectId: resolvedProjectId,
            groupId,
            version: group.version,
            changes: { name },
          })
          setNotice(`Renamed section to “${name}”.`)
        } catch (err) {
          setNotice(describeAdminError(err).message)
        }
      } else if (type === 'delete') {
        await deleteGroup.mutateAsync({
          projectId: resolvedProjectId,
          groupId,
          moveItemsTo,
        })
        setNotice(`Deleted section “${group.name}”.`)
      }
    },
    [deleteGroup, normalized?.groups, resolvedProjectId, updateGroup],
  )

  const handleMoveGroup = useCallback(
    async ({ groupId, beforeGroupId }) => {
      if (!resolvedProjectId || !normalized) return
      const group = normalized.groups.find((g) => g.id === groupId)
      if (!group) return
      const remaining = normalized.groups.filter((g) => g.id !== groupId)
      let afterId
      if (beforeGroupId == null) {
        afterId = remaining[remaining.length - 1]?.id ?? null
      } else {
        const idx = remaining.findIndex((g) => g.id === beforeGroupId)
        afterId = idx <= 0 ? null : remaining[idx - 1].id
      }
      setNotice('')
      try {
        await moveGroup.mutateAsync({
          projectId: resolvedProjectId,
          groupId,
          afterId,
          version: group.version,
        })
      } catch (err) {
        setNotice(describeAdminError(err).message)
      }
    },
    [moveGroup, normalized, resolvedProjectId],
  )

  const handleRenameProject = useCallback(
    async (name) => {
      if (!query.data?.id) return
      try {
        await updateProject.mutateAsync({
          id: query.data.id,
          version: query.data.version,
          changes: { name },
        })
        setNotice(`Renamed project to “${name}”.`)
      } catch (err) {
        throw new Error(describeAdminError(err).message, { cause: err })
      }
    },
    [query.data, updateProject],
  )

  const handleCreateStatus = useCallback(
    async (values) => {
      await createStatus.mutateAsync({
        projectId: resolvedProjectId,
        ...values,
      })
      setNotice(`Added status “${values.name}”.`)
    },
    [createStatus, resolvedProjectId],
  )

  const handleUpdateStatus = useCallback(
    async ({ statusItem, changes }) => {
      const payload = { ...changes }
      // Backend forbids changing category while work items use the status.
      if ((statusItem.itemCount ?? 0) > 0) {
        delete payload.category
      }
      await updateStatus.mutateAsync({
        id: statusItem.id,
        projectId: resolvedProjectId,
        version: statusItem.version,
        changes: payload,
      })
      setNotice(`Updated status “${payload.name ?? statusItem.name}”.`)
    },
    [resolvedProjectId, updateStatus],
  )

  const handleDeleteStatus = useCallback(
    async ({ statusItem, moveItemsTo }) => {
      await deleteStatus.mutateAsync({
        id: statusItem.id,
        projectId: resolvedProjectId,
        moveItemsTo,
      })
      setNotice(`Deleted status “${statusItem.name}”.`)
    },
    [deleteStatus, resolvedProjectId],
  )

  const handleMoveStatus = useCallback(
    async ({ id, afterId, version }) => {
      try {
        await moveStatus.mutateAsync({
          id,
          projectId: resolvedProjectId,
          afterId,
          version,
        })
      } catch (err) {
        setNotice(describeAdminError(err).message)
        throw err
      }
    },
    [moveStatus, resolvedProjectId],
  )

  const statusesState = useMemo(
    () => ({
      isPending: statusesQuery.isPending,
      isFetching: statusesQuery.isFetching,
      isError: statusesQuery.isError,
      error: statusesQuery.error,
      hasData: Boolean(statusesQuery.data),
      refetch: statusesQuery.refetch,
    }),
    [
      statusesQuery.isPending,
      statusesQuery.isFetching,
      statusesQuery.isError,
      statusesQuery.error,
      statusesQuery.data,
      statusesQuery.refetch,
    ],
  )

  return useMemo(() => {
    if (query.isPending) return { status: 'loading' }
    if (query.isError) {
      if (query.error?.response?.status === 404) {
        return { status: 'not-found' }
      }
      return { status: 'error', error: query.error }
    }
    if (!normalized) return { status: 'not-found' }

    const pendingAction = () => setNotice(TASKS_API_PENDING_NOTE)

    return {
      status: 'ready',
      props: {
        ...normalized,
        status: 'ready',
        notice,
        people: [],
        onAddTask: pendingAction,
        onAddSection: handleAddSection,
        onAddField: pendingAction,
        onUpdateField: pendingAction,
        onDeleteField: pendingAction,
        onTaskAction: pendingAction,
        onAddSubtask: pendingAction,
        onDetailsChange: pendingAction,
        onSectionAction: handleSectionAction,
        onProjectAction: (action) => {
          if (action?.type === 'rename' && action.name) {
            return handleRenameProject(action.name)
          }
          return pendingAction()
        },
        onRenameProject: handleRenameProject,
        onItemChange: pendingAction,
        onMoveItem: pendingAction,
        onMoveGroup: handleMoveGroup,
        onMoveRejected: pendingAction,
        onCreateStatus: handleCreateStatus,
        onUpdateStatus: handleUpdateStatus,
        onDeleteStatus: handleDeleteStatus,
        onMoveStatus: handleMoveStatus,
        statusesState,
      },
    }
  }, [
    query.isPending,
    query.isError,
    query.error,
    normalized,
    notice,
    handleAddSection,
    handleSectionAction,
    handleMoveGroup,
    handleRenameProject,
    handleCreateStatus,
    handleUpdateStatus,
    handleDeleteStatus,
    handleMoveStatus,
    statusesState,
  ])
}

// THE seam between the workspace screens (Home, the sidebar's Spaces and
// Projects, the Project List) and where their data comes from.
export const API_WORKSPACE_SOURCE = Object.freeze({
  kind: 'api',
  useSpaces: () => null,
  useHome: useRealHome,
  useProject: useRealProject,
})

const WorkspaceSourceContext = createContext(API_WORKSPACE_SOURCE)

export const WorkspaceSourceProvider = WorkspaceSourceContext.Provider
export const useWorkspaceSource = () => useContext(WorkspaceSourceContext)
