// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  notATask,
  taskMode,
  taskSources,
} from '@/modules/workflows/model/taskChoice'
import {
  addNode,
  availableData,
  emptyWorkflow,
} from '@/modules/workflows/model/workflowGraph'

// The data a step after these ones can use.
function dataAfter(...types) {
  let workflow = emptyWorkflow()
  let from
  for (const type of [...types, 'krify.get_task']) {
    const added = addNode(
      workflow,
      type,
      from ? { from, output: 'main' } : undefined,
    )
    workflow = added.workflow
    from = added.nodeId
  }
  return availableData(workflow, from)
}

describe('task choice', () => {
  it('offers the tasks of earlier steps, closest first', () => {
    const data = dataAfter(
      'trigger.task',
      'krify.find_tasks',
      'krify.create_subtask',
    )
    expect(taskSources(data)).toEqual([
      {
        token: "{{ $('Create subtask').subtask.id }}",
        label: 'Create subtask: the new subtask',
      },
      {
        token: "{{ $('Find tasks').tasks[0].id }}",
        label: 'Find tasks: the first task found',
      },
      { token: "{{ $('Task event').task.id }}", label: 'Task event' },
      {
        token: "{{ $('Task event').task.parent.id }}",
        label: 'Task event: the parent task',
      },
    ])
    expect(taskSources(dataAfter('trigger.manual'))).toEqual([])
  })

  it('recognises how a saved value was chosen', () => {
    const sources = taskSources(dataAfter('trigger.task'))
    expect(taskMode('', sources)).toBe('step')
    expect(taskMode('', [])).toBe('task')
    expect(taskMode("{{ $('Task event').task.id }}", sources)).toBe('step')
    expect(taskMode('TSK-1005', sources)).toBe('task')
    expect(taskMode("{{ $('Date & time').result }}", sources)).toBe('custom')
  })

  it('knows data that is not a task, and leaves data it cannot know', () => {
    const manual = dataAfter('trigger.manual')
    expect(notATask("{{ $('Manual trigger').startedBy }}", manual)).toEqual({
      node: 'Manual trigger',
      label: 'Started by',
    })
    expect(notATask('TSK-1005', manual)).toBeNull()
    const event = dataAfter('trigger.task')
    expect(notATask("{{ $('Task event').task.id }}", event)).toBeNull()
    expect(notATask("{{ $('Task event').task.name }}", event)).not.toBeNull()
    const date = dataAfter('trigger.manual', 'data.date')
    expect(notATask("{{ $('Date & time').result }}", date)).toBeNull()
  })
})
