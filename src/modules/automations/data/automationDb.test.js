import {
  SAMPLE_PROJECTS,
  buildSampleRules,
} from '@/dev/automations/sampleAutomations'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  STORAGE_KEY,
  __resetAutomationDbCache,
  setAutomationSampleData,
  createAutomation,
  deleteAutomation,
  listAutomations,
  listProjects,
  resetAutomations,
  updateAutomation,
} from '@/modules/automations/data/automationDb'

const input = {
  name: 'Mine',
  projectId: 'roadscope',
  trigger: { type: 'task_created', config: {} },
  actions: [{ id: 'a1', type: 'mark_complete', config: {} }],
}

beforeEach(() => {
  window.localStorage.clear()
  setAutomationSampleData({
    projects: SAMPLE_PROJECTS,
    buildRules: buildSampleRules,
  })
})

describe('automation fake database', () => {
  it('seeds the sample rules on first use and stores them', async () => {
    const rules = await listAutomations()
    expect(rules).toHaveLength(6)
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY)).rules,
    ).toHaveLength(6)
    expect(await listProjects()).toHaveLength(5)
  })

  it('creates, updates and deletes rules, and keeps them across reloads', async () => {
    const created = await createAutomation(input, 'Asha')
    expect(created).toMatchObject({
      name: 'Mine',
      createdBy: 'Asha',
      enabled: true,
      runCount: 0,
    })

    const updated = await updateAutomation(created.id, {
      enabled: false,
      runCount: 99,
    })
    expect(updated.enabled).toBe(false)
    expect(updated.runCount).toBe(0) // statistics are not writable

    __resetAutomationDbCache() // simulate a page reload
    expect(
      (await listAutomations()).find((r) => r.id === created.id).enabled,
    ).toBe(false)

    await deleteAutomation(created.id)
    expect((await listAutomations()).some((r) => r.id === created.id)).toBe(
      false,
    )
  })

  it('returns copies, so callers cannot change stored data', async () => {
    const [first] = await listAutomations()
    first.name = 'changed'
    expect((await listAutomations()).some((r) => r.name === 'changed')).toBe(
      false,
    )
  })

  it('rejects unknown rules and projects with readable errors', async () => {
    await expect(updateAutomation('missing', {})).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    await expect(
      createAutomation({ ...input, projectId: 'x' }),
    ).rejects.toMatchObject({
      code: 'INVALID_PROJECT',
    })
  })

  it('restores the sample after a reset', async () => {
    await createAutomation(input)
    expect(await resetAutomations()).toHaveLength(6)
    expect(await listAutomations()).toHaveLength(6)
  })

  it('falls back to memory when storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    await createAutomation(input)
    expect(await listAutomations()).toHaveLength(7)
  })
})
