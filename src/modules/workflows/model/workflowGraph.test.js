// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { SAMPLE_PROJECTS } from '@/dev/workflows/sampleProjects'
import { buildSampleWorkflows } from '@/dev/workflows/sampleWorkflows'
import {
  GROUPS,
  NODE_TYPES,
  describeNode,
  outputsOf,
  readable,
} from '@/modules/workflows/model/nodeCatalog'
import {
  addNode,
  ancestors,
  availableData,
  canConnect,
  connect,
  dataToken,
  duplicateNode,
  emptyWorkflow,
  filterWorkflows,
  nodeById,
  removeNode,
  renameNode,
  tidyUp,
  updateConfig,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'

const ctx = { projects: SAMPLE_PROJECTS }

// trigger → IF → (true) subtask
function build() {
  let wf = emptyWorkflow()
  let r = addNode(wf, 'trigger.task')
  wf = r.workflow
  const trigger = r.nodeId
  r = addNode(wf, 'logic.if', { from: trigger, output: 'main' })
  wf = r.workflow
  const ifId = r.nodeId
  r = addNode(wf, 'krify.create_subtask', { from: ifId, output: 'true' })
  return { wf: r.workflow, trigger, ifId, subtask: r.nodeId }
}

describe('node catalogue', () => {
  it('lists every node type in a known group, with unique types', () => {
    const groups = new Set(GROUPS.map((g) => g.id))
    expect(NODE_TYPES.every((t) => groups.has(t.group))).toBe(true)
    expect(new Set(NODE_TYPES.map((t) => t.type)).size).toBe(NODE_TYPES.length)
    expect(NODE_TYPES.filter((t) => t.trigger).map((t) => t.label)).toEqual([
      'Manual trigger',
      'Task event',
      'Schedule',
      'Project created',
    ])
  })

  it('gives IF a true and a false output, and Switch one per path plus Otherwise', () => {
    expect(
      outputsOf({ type: 'logic.if', config: {} }).map((o) => o.id),
    ).toEqual(['true', 'false'])
    expect(
      outputsOf({
        type: 'logic.switch',
        config: { cases: ['critical', 'high'] },
      }).map((o) => o.label),
    ).toEqual(['critical', 'high', 'Otherwise'])
  })

  it('describes nodes in plain words', () => {
    expect(
      describeNode(
        {
          type: 'trigger.task',
          config: {
            event: 'moved',
            projectId: 'roadscope',
            sectionId: 'sec-qa',
          },
        },
        ctx,
      ),
    ).toBe('Task moved to QA in Roadscope')
    expect(
      describeNode({ type: 'logic.wait', config: { amount: 1, unit: 'days' } }),
    ).toBe('Wait 1 day')
    expect(
      describeNode({
        type: 'trigger.schedule',
        config: { every: 'weeks', weekday: 'friday', time: '17:00' },
      }),
    ).toBe('Every Friday at 17:00')
    expect(readable("Hi {{ $('Task overdue').task.assignee.name }}")).toBe(
      'Hi [Task overdue › name]',
    )
  })
})

describe('workflow graph', () => {
  it('adds connected nodes with unique names and branch positions', () => {
    const { wf, trigger, ifId, subtask } = build()
    expect(wf.nodes.map((n) => n.name)).toEqual([
      'Task event',
      'IF',
      'Create subtask',
    ])
    expect(wf.connections).toEqual([
      expect.objectContaining({ from: trigger, output: 'main', to: ifId }),
      expect.objectContaining({ from: ifId, output: 'true', to: subtask }),
    ])
    // the true branch goes up-right of the IF
    const ifNode = nodeById(wf, ifId)
    const subtaskNode = nodeById(wf, subtask)
    expect(subtaskNode.position.x).toBeGreaterThan(ifNode.position.x)
    expect(subtaskNode.position.y).toBeLessThan(ifNode.position.y)
    const again = addNode(wf, 'krify.create_subtask', {
      from: ifId,
      output: 'false',
    })
    expect(nodeById(again.workflow, again.nodeId).name).toBe('Create subtask 2')
  })

  it('fills a Krify node’s task with the task of the step before', () => {
    const { wf, ifId } = build()
    const r = addNode(wf, 'krify.get_task', { from: ifId, output: 'false' })
    expect(nodeById(r.workflow, r.nodeId).config.taskId).toBe(
      "{{ $('Task event').task.id }}",
    )
  })

  it('inserts a node in the middle of a connection', () => {
    const { wf, trigger, ifId } = build()
    const edge = wf.connections.find((c) => c.to === ifId)
    const r = addNode(wf, 'logic.wait', { edgeId: edge.id })
    const conns = r.workflow.connections.map((c) => [c.from, c.to])
    expect(conns).toContainEqual([trigger, r.nodeId])
    expect(conns).toContainEqual([r.nodeId, ifId])
    expect(conns).not.toContainEqual([trigger, ifId])
    // the IF moved right to make room
    expect(nodeById(r.workflow, ifId).position.x).toBeGreaterThan(
      nodeById(wf, ifId).position.x,
    )
  })

  it('refuses connections into a trigger, to itself or twice', () => {
    const { wf, trigger, ifId, subtask } = build()
    expect(canConnect(wf, subtask, 'main', trigger)).toBe(false)
    expect(canConnect(wf, subtask, 'main', subtask)).toBe(false)
    expect(canConnect(wf, ifId, 'true', subtask)).toBe(false)
    expect(canConnect(wf, ifId, 'false', subtask)).toBe(true)
    expect(canConnect(wf, ifId, 'nope', subtask)).toBe(false)
    expect(connect(wf, subtask, 'main', trigger)).toBe(wf)
  })

  it('removes a node with its connections, and duplicates one unconnected', () => {
    const { wf, ifId, subtask } = build()
    const removed = removeNode(wf, ifId)
    expect(removed.nodes).toHaveLength(2)
    expect(removed.connections).toHaveLength(0)
    const dup = duplicateNode(wf, subtask)
    expect(nodeById(dup.workflow, dup.nodeId).name).toBe('Create subtask 2')
    expect(dup.workflow.connections).toHaveLength(2)
  })

  it('renames a node and the expressions that use its data', () => {
    let { wf, subtask } = build()
    wf = updateConfig(wf, subtask, {
      ...nodeById(wf, subtask).config,
      name: dataToken('Task event', 'task.name'),
    })
    const trigger = wf.nodes[0].id
    const r = renameNode(wf, trigger, 'Task overdue')
    expect(r.error).toBeUndefined()
    expect(nodeById(r.workflow, subtask).config.name).toBe(
      "{{ $('Task overdue').task.name }}",
    )
    expect(renameNode(wf, trigger, 'if').error).toBe(
      'Another node already has this name.',
    )
    expect(renameNode(wf, trigger, '  ').error).toBe('Give the node a name.')
  })

  it('drops connections from Switch paths that were removed', () => {
    let wf = emptyWorkflow()
    let r = addNode(wf, 'trigger.manual')
    r = addNode(r.workflow, 'logic.switch', { from: r.nodeId, output: 'main' })
    const sw = r.nodeId
    r = addNode(r.workflow, 'krify.create_subtask', {
      from: sw,
      output: 'case1',
    })
    wf = r.workflow
    expect(wf.connections.some((c) => c.output === 'case1')).toBe(true)
    wf = updateConfig(wf, sw, { ...nodeById(wf, sw).config, cases: ['a'] })
    expect(wf.connections.some((c) => c.output === 'case1')).toBe(false)
  })

  it('knows which earlier data a node can use', () => {
    const { wf, subtask, trigger } = build()
    expect(ancestors(wf, subtask).map((n) => n.id)).toContain(trigger)
    const data = availableData(wf, subtask)
    // the IF passes data through, so only the trigger offers fields
    expect(data.map((g) => g.node.name)).toEqual(['Task event'])
    expect(data[0].fields.map((f) => f.path)).toContain('task.name')
  })

  it('tidies the nodes into columns from left to right', () => {
    const { wf, trigger, ifId, subtask } = build()
    const tidy = tidyUp({
      ...wf,
      nodes: wf.nodes.map((n) => ({ ...n, position: { x: 999, y: 999 } })),
    })
    const x = (id) => nodeById(tidy, id).position.x
    expect(x(trigger)).toBeLessThan(x(ifId))
    expect(x(ifId)).toBeLessThan(x(subtask))
  })
})

describe('validateWorkflow', () => {
  it('asks for a trigger, then for a step after it', () => {
    expect(validateWorkflow(emptyWorkflow()).workflow).toEqual([
      'Add a trigger to start the workflow.',
    ])
    const r = addNode(emptyWorkflow(), 'trigger.manual')
    expect(validateWorkflow(r.workflow).workflow).toEqual([
      'Add a step after the trigger.',
    ])
  })

  it('reports missing settings, loose nodes and data from later steps', () => {
    let { wf, subtask } = build()
    const issues = validateWorkflow(wf, SAMPLE_PROJECTS)
    expect(issues.nodes[subtask]).toEqual(['Subtask name is required.'])
    expect(issues.nodes[wf.nodes[1].id]).toEqual([
      'Condition 1 is not complete.',
    ])
    const loose = addNode(wf, 'krify.get_task', { position: { x: 0, y: 600 } })
    expect(
      validateWorkflow(loose.workflow, SAMPLE_PROJECTS).nodes[loose.nodeId],
    ).toContain('Not connected to a trigger, so it never runs.')
    wf = updateConfig(wf, subtask, {
      taskId: 'TSK-1005',
      name: "{{ $('Nowhere').name }}",
    })
    expect(validateWorkflow(wf, SAMPLE_PROJECTS).nodes[subtask]).toEqual([
      'Uses data from “Nowhere”, which does not run before it.',
    ])
  })

  it('accepts the project owner as assignee, but nobody outside the project', () => {
    const issues = (memberId) => {
      const start = addNode(emptyWorkflow(), 'trigger.task')
      const r = addNode(start.workflow, 'krify.assign_task', {
        from: start.nodeId,
        output: 'main',
      })
      const config = { projectId: 'roadscope', taskId: 'TSK-1001', memberId }
      const wf = updateConfig(r.workflow, r.nodeId, config)
      return validateWorkflow(wf, SAMPLE_PROJECTS).nodes[r.nodeId]
    }
    expect(issues('project-owner')).toBeUndefined()
    expect(issues('usr-sana')).toEqual(['Choose the assignee again.'])
  })

  it('accepts every sample workflow', () => {
    for (const wf of buildSampleWorkflows()) {
      expect([wf.name, validateWorkflow(wf, SAMPLE_PROJECTS).count]).toEqual([
        wf.name,
        0,
      ])
    }
  })
})

describe('filterWorkflows', () => {
  it('searches names and node names, filters by status and sorts', () => {
    const list = buildSampleWorkflows()
    expect(filterWorkflows(list, { search: 'no such step' })).toHaveLength(0)
    expect(
      filterWorkflows(list, { search: 'bugs to priya' }).map((w) => w.name),
    ).toEqual(['New task: give it an owner'])
    expect(filterWorkflows(list, { status: 'active' })).toHaveLength(2)
    expect(filterWorkflows(list, { sort: 'name' })[0].name).toBe(
      'New story: add standard subtasks',
    )
  })
})
