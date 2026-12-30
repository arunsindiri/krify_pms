import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import NodeSettings from '@/modules/workflows/components/NodeSettings'
import {
  addNode,
  emptyWorkflow,
  nodeById,
  updateConfig,
  validateWorkflow,
} from '@/modules/workflows/model/workflowGraph'

let saved // the step's date after the last change
let issues

// Settings of a "Date & time" step after these ones: [type, settings].
function open(before, config = {}) {
  let added = { workflow: emptyWorkflow() }
  for (const [type, settings] of [...before, ['data.date', config]]) {
    added = addNode(
      added.workflow,
      type,
      added.nodeId ? { from: added.nodeId, output: 'main' } : undefined,
    )
    const { workflow, nodeId } = added
    const all = { ...nodeById(workflow, nodeId).config, ...settings }
    added.workflow = updateConfig(workflow, nodeId, all)
  }
  const id = added.nodeId
  function Panel() {
    const [workflow, setWorkflow] = useState(added.workflow)
    const node = nodeById(workflow, id)
    saved = node.config.date
    issues = validateWorkflow(workflow).nodes[id]
    return (
      <NodeSettings
        workflow={workflow}
        node={node}
        projects={[]}
        issues={[]}
        onConfig={(c) => setWorkflow((w) => updateConfig(w, id, c))}
        onRename={() => {}}
      />
    )
  }
  render(<Panel />)
}
const radio = (name) => screen.getByRole('radio', { name })
const STEP = 'Date from an earlier step'

describe('DateField', () => {
  it('starts with today, so nothing has to be typed', () => {
    open([['trigger.manual']])
    expect(radio('Today (the day it runs)')).toBeChecked()
    expect(saved).toBe('today')
    expect(issues).toBeUndefined()
    expect(radio(STEP)).toBeDisabled()
    expect(screen.queryByRole('radio', { name: 'Something else' })).toBeNull()
  })

  it('saves a day from the calendar, and asks for one until then', async () => {
    const user = userEvent.setup()
    open([['trigger.manual']])
    await user.click(radio('Pick a date'))
    expect(issues).toEqual(['Date is required.'])
    fireEvent.change(screen.getByLabelText('Date: day'), {
      target: { value: '2027-02-10' },
    })
    expect(saved).toBe('2027-02-10')
    expect(issues).toBeUndefined()
    await user.click(radio('Today (the day it runs)'))
    expect(saved).toBe('today')
  })

  it('offers the dates of earlier steps, but not dates written for reading', async () => {
    const user = userEvent.setup()
    open([
      ['trigger.task'],
      ['data.date', { operation: 'format', format: 'dddd' }],
      ['data.date'],
    ])
    await user.click(radio(STEP))
    expect(
      screen.getAllByRole('option', { name: /: / }).map((o) => o.textContent),
    ).toEqual([
      'Date & time 2: Result',
      'Task event: Due date',
      'Task event: Planned start',
    ])
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Date: from which step' }),
      'Task event: Due date',
    )
    expect(saved).toBe("{{ $('Task event').task.dueDate }}")
  })

  it('shows saved values the way they were chosen, and keeps other text', () => {
    open([['trigger.manual']], { date: '2027-02-10' })
    expect(radio('Pick a date')).toBeChecked()
    expect(screen.getByLabelText('Date: day')).toHaveValue('2027-02-10')
  })

  it('keeps text from before the choices', () => {
    open([['trigger.manual']], { date: 'now' })
    expect(radio('Something else')).toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Date or data' })).toHaveValue(
      'now',
    )
  })
})
