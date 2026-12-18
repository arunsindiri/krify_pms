import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { MAX_PAGE_SIZE } from '@/modules/admin/api/http'
import {
  PROJECT_LIST_STATUS,
  archiveProject,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  restoreProject,
  updateProject,
} from '@/modules/admin/api/projectApi'
import { ADMIN_KEYS, useAdminMutation } from '@/modules/admin/api/queryHelpers'

/** Cursor-paged project list (keeps previous rows visible while fetching next page). */
export function useProjects({
  spaceId,
  spaceIds,
  search,
  status,
  cursor,
  pageSize = 50,
  sort,
  enabled = true,
} = {}) {
  const filters = {
    spaceId: spaceId || '',
    spaceIds: spaceIds?.length ? spaceIds.join(',') : '',
    search: search || '',
    status: status || '',
    cursor: cursor || null,
    pageSize,
    sort: sort || '',
  }
  const query = useQuery({
    queryKey: ADMIN_KEYS.projects(filters),
    queryFn: ({ signal }) =>
      listProjects(
        { spaceId, spaceIds, search, status, cursor, limit: pageSize, sort },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled,
  })
  const projects = useMemo(() => query.data?.items ?? [], [query.data])
  return {
    ...query,
    projects,
    nextCursor: query.data?.nextCursor ?? null,
    hasMore: Boolean(query.data?.hasMore),
  }
}

/** Single project by UUID or code, including statuses, priorities, itemTypes and permissions. */
export function useProject(projectId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ADMIN_KEYS.project(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
    enabled: enabled && Boolean(projectId),
  })
}

/** Up to 200 projects (including archived) for Admin Dashboard counts and health breakdown. */
export function useProjectSummary({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.projects({ summary: true }),
    queryFn: ({ signal }) =>
      listProjects(
        { status: PROJECT_LIST_STATUS.ALL, limit: MAX_PAGE_SIZE },
        signal,
      ),
    enabled,
  })
  const summary = useMemo(() => {
    const items = query.data?.items ?? []
    const counts = {
      total: items.length,
      active: 0,
      draft: 0,
      onHold: 0,
      completed: 0,
      archived: 0,
      onTrack: 0,
      atRisk: 0,
      offTrack: 0,
    }
    for (const p of items) {
      if (p.status === 'active') counts.active += 1
      else if (p.status === 'draft') counts.draft += 1
      else if (p.status === 'on_hold') counts.onHold += 1
      else if (p.status === 'completed') counts.completed += 1
      else if (p.status === 'archived') counts.archived += 1

      if (p.health === 'on_track') counts.onTrack += 1
      else if (p.health === 'at_risk') counts.atRisk += 1
      else if (p.health === 'off_track') counts.offTrack += 1
    }
    return {
      items,
      hasMore: Boolean(query.data?.hasMore),
      ...counts,
    }
  }, [query.data])
  return { ...query, summary }
}

/** Active projects grouped by spaceId for the sidebar Spaces -> Projects tree. */
export function useSidebarProjects({ enabled = true } = {}) {
  const query = useQuery({
    queryKey: ADMIN_KEYS.projects({ sidebar: true }),
    queryFn: ({ signal }) => listProjects({ limit: MAX_PAGE_SIZE }, signal),
    enabled,
  })
  const bySpace = useMemo(() => {
    const map = new Map()
    for (const project of query.data?.items ?? []) {
      const list = map.get(project.spaceId) ?? []
      list.push(project)
      map.set(project.spaceId, list)
    }
    return map
  }, [query.data])
  return { ...query, bySpace }
}

const PROJECT_MUTATION_ROOTS = [
  ADMIN_KEYS.projectsRoot,
  ADMIN_KEYS.workspacesRoot,
  ADMIN_KEYS.projectMembersRoot,
]

export const useCreateProject = () =>
  useAdminMutation(createProject, PROJECT_MUTATION_ROOTS)
export const useUpdateProject = () =>
  useAdminMutation(updateProject, PROJECT_MUTATION_ROOTS)
export const useArchiveProject = () =>
  useAdminMutation(archiveProject, PROJECT_MUTATION_ROOTS)
export const useRestoreProject = () =>
  useAdminMutation(restoreProject, PROJECT_MUTATION_ROOTS)
export const useDeleteProject = () =>
  useAdminMutation(deleteProject, PROJECT_MUTATION_ROOTS)
