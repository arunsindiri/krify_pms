import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SAMPLE_PROJECTS } from '@/dev/workflows/sampleProjects'
import NodeSettings from '@/modules/workflows/components/NodeSettings'
import {
  addNode,
  emptyWorkflow,
  nodeById,
  projectsOfWorkflow,
  updateConfig,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'

const PROJECT = "{{ $('Project created').project.id }}"
let current

// Project created → Create section → the step of `type`, with its settings.
function open(type) {
  const start = addNode(emptyWorkflow(), 'trigger.project')
  const section = addNode(start.workflow, 'krify.create_section', {
    from: start.nodeId,
    output: 'main',
  })
  const last = addNode(section.workflow, type, {
    from: section.nodeId,
    output: 'main',
  })
  function Panel() {
    const [workflow, setWorkflow] = useState(last.workflow)
    current = {
      workflow,
      section: nodeById(workflow, section.nodeId).config,
      saved: nodeById(workflow, last.nodeId).config,
      issues: validateWorkflow(workflow, SAMPLE_PROJECTS).nodes[last.nodeId],
    }
    return (
      <NodeSettings
        workflow={workflow}
        node={nodeById(workflow, last.nodeId)}
        projects={SAMPLE_PROJECTS}
        issues={[]}
        onConfig={(c) => setWorkflow((w) => updateConfig(w, last.nodeId, c))}
        onRename={() => {}}
      />
    )
  }
  render(<Panel />)
}
const choose = (label, option) =>
  userEvent.selectOptions(
    screen.getByRole('combobox', { name: label }),
    screen.getByRole('option', { name: option }),
  )

describe('steps for a project that was created just now', () => {
  it('can use that project, its new section and its owner', async () => {
    open('krify.create_task')
    expect(current.section.projectId).toBe(PROJECT) // filled in by itself
    await choose('Project', 'Project of “Project created”')
    await choose('Section', 'Section of “Create section”')
    await choose('Assignee', 'Project owner')
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Task name' }),
      'Kick-off',
    )
    expect(current.saved).toMatchObject({
      projectId: PROJECT,
      sectionId: "{{ $('Create section').section.id }}",
      assigneeId: 'project-owner',
    })
    expect(current.issues).toBeUndefined()
    expect(projectsOfWorkflow(current.workflow)).toEqual([])
  })

  it('wants an https address for a webhook', async () => {
    open('http.webhook')
    const address = screen.getByRole('textbox', { name: 'Address' })
    await userEvent.type(address, 'http://chat.test/x')
    await choose('What to send', 'All data of the step before')
    expect(current.issues).toEqual(['The address must start with https://'])
    await userEvent.clear(address)
    await userEvent.type(address, 'https://chat.test/x')
    expect(current.issues).toBeUndefined()
  })
})
