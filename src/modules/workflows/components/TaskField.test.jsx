import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SAMPLE_PROJECTS, SAMPLE_TASKS } from '@/dev/workflows/sampleProjects'
import NodeSettings from '@/modules/workflows/components/NodeSettings'
import { setWorkflowSampleData } from '@/modules/workflows/data/workflowDb'
import {
  addNode,
  emptyWorkflow,
  nodeById,
  updateConfig,
} from '@/modules/workflows/model/workflowGraph'

// The sample store, also when .env.local points at the automation backend.
vi.mock('@/shared/config/env', async (importOriginal) => {
  const original = await importOriginal()
  return { ...original, env: { ...original.env, automationApiUrl: '' } }
})

let saved // the step's settings after the last change

function open(trigger, type, config = {}) {
  const first = addNode(emptyWorkflow(), trigger)
  const step = addNode(first.workflow, type, {
    from: first.nodeId,
    output: 'main',
  })
  const start = updateConfig(step.workflow, step.nodeId, {
    ...nodeById(step.workflow, step.nodeId).config,
    ...config,
  })
  function Panel() {
    const [workflow, setWorkflow] = useState(start)
    const node = nodeById(workflow, step.nodeId)
    saved = node.config
    return (
      <NodeSettings
        workflow={workflow}
        node={node}
        projects={SAMPLE_PROJECTS}
        issues={[]}
        onConfig={(c) => setWorkflow((w) => updateConfig(w, step.nodeId, c))}
        onRename={() => {}}
      />
    )
  }
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <Panel />
    </QueryClientProvider>,
  )
}

const tasksShown = async () =>
  within(await screen.findByRole('list', { name: 'Tasks' }))
    .getAllByRole('button')
    .map((b) => b.textContent)

beforeEach(() => {
  window.localStorage.clear()
  setWorkflowSampleData({ projects: SAMPLE_PROJECTS, tasks: SAMPLE_TASKS })
})

describe('TaskField', () => {
  it('finds a task by name and saves its ID', async () => {
    const user = userEvent.setup()
    open('trigger.manual', 'krify.get_task')
    expect(
      screen.getByRole('radio', { name: 'The task from an earlier step' }),
    ).toBeDisabled()
    expect(await tasksShown()).toHaveLength(SAMPLE_TASKS.length)
    await user.type(
      screen.getByRole('searchbox', { name: 'Search for task' }),
      'play',
    )
    await waitFor(async () =>
      expect(await tasksShown()).toEqual([
        'Playlist sharingTuneConnect · Urgent · Sana Ali',
      ]),
    )
    await user.click(screen.getByRole('button', { name: /Playlist sharing/ }))
    expect(saved.taskId).toBe('TSK-1005')
    expect(await screen.findByText('Playlist sharing')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change' }))
    expect(saved.taskId).toBe('')
  })

  it('uses the task of the trigger by default', async () => {
    const user = userEvent.setup()
    open('trigger.task', 'krify.assign_task')
    expect(
      screen.getByRole('radio', { name: 'The task from an earlier step' }),
    ).toBeChecked()
    expect(saved.taskId).toBe("{{ $('Task event').task.id }}")
    // a new project keeps it: it is not a task of the old project
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Project' }),
      'tuneconnect',
    )
    expect(saved.taskId).toBe("{{ $('Task event').task.id }}")
  })

  it('offers only the tasks of the project in Assign task', async () => {
    const user = userEvent.setup()
    open('trigger.manual', 'krify.assign_task', {
      projectId: 'tuneconnect',
      taskId: 'TSK-1005',
    })
    expect(await screen.findByText('Playlist sharing')).toBeInTheDocument()
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Project' }),
      'roadscope',
    )
    expect(saved.taskId).toBe('')
    const tasks = await tasksShown()
    expect(tasks).toHaveLength(
      SAMPLE_TASKS.filter((t) => t.project.id === 'roadscope').length,
    )
    expect(tasks.join()).not.toContain('Playlist')
  })

  it('warns before the run about data that is not a task', async () => {
    const user = userEvent.setup()
    open('trigger.manual', 'krify.assign_task', {
      projectId: 'tuneconnect',
      taskId: "{{ $('Manual trigger').startedBy }}",
    })
    expect(
      screen.getByText(/“Started by” from Manual trigger is not a task/),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'A specific task' }))
    await user.click(
      await screen.findByRole('button', { name: /Playlist sharing/ }),
    )
    expect(saved.taskId).toBe('TSK-1005')
    expect(screen.queryByText(/is not a task/)).toBeNull()
  })

  it('says when the saved task does not exist', async () => {
    open('trigger.manual', 'krify.get_task', { taskId: 'TSK-9' })
    expect(
      await screen.findByText('There is no task “TSK-9”. Choose another one.'),
    ).toBeInTheDocument()
  })
})
