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
  updateConfig,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'

let saved
let issues

// The settings of a "Set custom field" step after a new task.
function open() {
  const trigger = addNode(emptyWorkflow(), 'trigger.task')
  const added = addNode(trigger.workflow, 'krify.set_field', {
    from: trigger.nodeId,
    output: 'main',
  })
  const id = added.nodeId
  function Panel() {
    const [workflow, setWorkflow] = useState(added.workflow)
    const node = nodeById(workflow, id)
    saved = node.config
    issues = validateWorkflow(workflow, SAMPLE_PROJECTS).nodes[id]
    return (
      <NodeSettings
        workflow={workflow}
        node={node}
        projects={SAMPLE_PROJECTS}
        issues={[]}
        onConfig={(c) => setWorkflow((w) => updateConfig(w, id, c))}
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

describe('Set custom field', () => {
  it('offers the choices of a dropdown, and starts again for another field', async () => {
    open()
    await choose('Project', 'Roadscope')
    await choose('Field', 'Customer approval')
    await choose('Value', 'Approved')
    expect(saved).toMatchObject({ fieldId: 'fld-approval', value: 'Approved' })
    expect(issues).toBeUndefined()
    await choose('Field', 'Affected users')
    expect(saved.value).toBe('')
    expect(issues).toEqual(['Value is required.'])
  })

  it('wants a number for a number field', async () => {
    open()
    await choose('Project', 'Roadscope')
    await choose('Field', 'Affected users')
    const value = screen.getByRole('textbox', { name: 'Value' })
    await userEvent.type(value, 'many')
    expect(issues).toEqual(['Value must be a number.'])
    await userEvent.clear(value)
    await userEvent.type(value, '250')
    expect(issues).toBeUndefined()
  })

  it('offers today for a date, and says when a project has no fields', async () => {
    open()
    await choose('Project', 'Roadscope')
    await choose('Field', 'Go-live day')
    await userEvent.click(
      screen.getByRole('radio', { name: 'Today (the day it runs)' }),
    )
    expect(saved.value).toBe('today')
    await choose('Project', 'Subzillo')
    expect(saved).toMatchObject({ fieldId: '', value: '' })
    expect(
      screen.getByText('This project has no custom fields.'),
    ).toBeInTheDocument()
  })
})
