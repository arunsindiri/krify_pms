import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SAMPLE_PROJECTS } from '@/dev/workflows/sampleProjects'
import { buildSampleWorkflows } from '@/dev/workflows/sampleWorkflows'
import WorkflowsPage from '@/modules/workflows/components/WorkflowsPage'
import { setWorkflowSampleData } from '@/modules/workflows/data/workflowDb'
import { useCurrentUser } from '@/modules/auth'

vi.mock('@/modules/auth', async (importOriginal) => ({
  ...(await importOriginal()),
  useCurrentUser: vi.fn(),
}))

// These tests are about the editor, not about which steps the sidebar offers.
vi.mock('@/modules/workflows/components/sidebarItems', () => {
  const item = (label, type) => ({
    label,
    type,
    description: '',
    icon: () => null,
  })
  return {
    SIDEBAR_GROUPS: [
      {
        id: 'trigger',
        label: 'When',
        items: [
          item('Task event', 'trigger.task'),
          item('Schedule', 'trigger.schedule'),
        ],
      },
      {
        id: 'logic',
        label: 'If',
        items: [item('IF', 'logic.if'), item('Wait', 'logic.wait')],
      },
      {
        id: 'krify',
        label: 'Then',
        items: [item('Create subtask', 'krify.create_subtask')],
      },
    ],
  }
})

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <WorkflowsPage />
    </QueryClientProvider>,
  )
}

const rows = () => screen.getAllByRole('row').slice(1)
const canvas = () => screen.getByRole('region', { name: 'Workflow canvas' })
const panel = () => screen.getByRole('complementary', { name: 'Node panel' })

beforeEach(() => {
  window.localStorage.clear()
  setWorkflowSampleData({
    projects: SAMPLE_PROJECTS,
    buildWorkflows: buildSampleWorkflows,
  })
  vi.mocked(useCurrentUser).mockReturnValue({
    me: { user: { displayName: 'Asha Test' } },
  })
})

describe('WorkflowsPage', () => {
  it('lists the sample workflows with their trigger and status', async () => {
    renderPage()
    expect(
      await screen.findByRole('button', {
        name: 'New task: give it an owner',
      }),
    ).toBeInTheDocument()
    expect(rows()).toHaveLength(5)
    expect(screen.getAllByText('Task created · Roadscope')).toHaveLength(4)
    const dueDate = screen
      .getByRole('button', { name: 'New task: set a due date' })
      .closest('tr')
    expect(within(dueDate).getByText('Active')).toBeInTheDocument()
    expect(screen.getByText('2 active · 3 inactive')).toBeInTheDocument()
  })

  it('searches and filters by status', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'New task: give it an owner' })
    // search opens from the icon button beside Sort, as in Asana
    await user.click(screen.getByRole('button', { name: 'Search workflows' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search workflows' }),
      'bugs to priya',
    )
    expect(rows()).toHaveLength(1)
    await user.clear(
      screen.getByRole('searchbox', { name: 'Search workflows' }),
    )
    await user.click(screen.getByRole('button', { name: 'Filter' }))
    await user.click(screen.getByRole('menuitem', { name: 'Status' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Inactive' }))
    expect(rows()).toHaveLength(3)
    await user.click(
      screen.getByRole('button', { name: 'Clear Status: Inactive' }),
    )
    expect(rows()).toHaveLength(5)
  })

  it('builds a workflow on the canvas: trigger, IF, subtask with data, then saves it', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'New task: give it an owner' })
    await user.click(screen.getByRole('button', { name: /Create workflow/ }))

    // a new workflow starts by choosing its trigger
    expect(
      within(panel()).getByRole('heading', {
        name: 'What triggers this workflow?',
      }),
    ).toBeInTheDocument()
    expect(
      within(panel()).queryByRole('button', { name: /Create subtask/ }),
    ).toBeNull()
    await user.click(
      within(panel()).getByRole('button', { name: /^Task event/ }),
    )
    expect(
      within(canvas()).getByRole('button', {
        name: /^Task event: Task created · any project/,
      }),
    ).toBeInTheDocument()
    await user.selectOptions(
      within(panel()).getByRole('combobox', { name: 'Event' }),
      'overdue',
    )

    // the + of the trigger's output adds the next node, connected
    await user.click(
      screen.getByRole('button', { name: 'Add a node after Task event' }),
    )
    expect(
      within(panel()).queryByRole('button', { name: /^Schedule/ }),
    ).toBeNull()
    await user.click(within(panel()).getByRole('button', { name: /^IF/ }))
    await user.type(
      within(panel()).getByRole('textbox', { name: 'Condition 1 value' }),
      'High',
    )
    await user.type(
      within(panel()).getByRole('textbox', { name: 'Condition 1 compare to' }),
      'High',
    )

    // IF has a true and a false output
    expect(
      screen.getByRole('button', { name: 'Add a node after IF (false)' }),
    ).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Add a node after IF (true)' }),
    )
    await user.type(
      within(panel()).getByRole('searchbox', { name: 'Search nodes' }),
      'subtask',
    )
    await user.click(
      within(panel()).getByRole('button', { name: /^Create subtask/ }),
    )

    // the new step already uses the task of the trigger
    expect(screen.getByRole('button', { name: '1 issue' })).toBeInTheDocument()

    // activating is blocked while something is missing
    await user.click(screen.getByRole('switch', { name: 'Active' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Fix 1 issue before activating this workflow.',
    )

    // data from the trigger goes into the subtask's name
    await user.click(
      within(panel()).getByRole('button', {
        name: 'Insert data into Subtask name',
      }),
    )
    await user.click(
      within(panel()).getByRole('button', {
        name: 'Insert Task name from Task event',
      }),
    )
    expect(
      within(panel()).getByRole('textbox', { name: 'Subtask name' }),
    ).toHaveValue("{{ $('Task event').task.name }}")
    expect(
      within(panel()).getByText('Uses: [Task event › name]'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'Active' }))
    expect(screen.getByRole('switch', { name: 'Active' })).toHaveAttribute(
      'aria-checked',
      'true',
    )

    await user.clear(screen.getByRole('textbox', { name: 'Workflow name' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Workflow name' }),
      'Escalate overdue',
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Workflow saved')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to workflows' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(
      await screen.findByRole('button', { name: 'Escalate overdue' }),
    ).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('button', { name: 'Escalate overdue' }).closest('tr'),
      ).getByText('Active'),
    ).toBeInTheDocument()
    // many steps: allow for a busy machine running the whole suite
  }, 30000)

  it('edits connections: insert a node between two, delete a connection, delete a node', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(
      await screen.findByRole('button', {
        name: 'New story: add standard subtasks',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Add a node between Add “Design” and Add “Build”',
      }),
    )
    expect(
      within(panel()).getByText('Between “Add “Design”” and “Add “Build””'),
    ).toBeInTheDocument()
    await user.click(within(panel()).getByRole('button', { name: /^Wait/ }))
    expect(
      screen.getByRole('button', {
        name: 'Delete connection from Add “Design” to Wait',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Delete connection from Wait to Add “Build”',
      }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Delete connection from Wait to Add “Build”',
      }),
    )
    // that step and the one after it are no longer reached from the trigger
    expect(
      screen
        .getByRole('button', { name: /^Add “Build”:/ })
        .closest('[data-node-id]'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: /issues?$/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete Add “Build”' }))
    expect(screen.queryByRole('button', { name: /^Add “Build”:/ })).toBeNull()
  })

  it('renames a node and keeps the data references working', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(
      await screen.findByRole('button', {
        name: 'New task: give it an owner',
      }),
    )
    await user.click(screen.getByRole('button', { name: /^Task created:/ }))
    const name = within(panel()).getByRole('textbox', { name: 'Node name' })
    await user.clear(name)
    await user.type(name, 'Late task{Enter}')
    await user.click(screen.getByRole('button', { name: /^Which type\?:/ }))
    expect(
      within(panel()).getByRole('textbox', { name: 'Value to check' }),
    ).toHaveValue("{{ $('Late task').task.type }}")
    expect(screen.queryByRole('button', { name: /issues?$/ })).toBeNull()
  })

  it('asks before leaving with unsaved changes', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(
      await screen.findByRole('button', { name: 'New task: set a due date' }),
    )
    await user.type(screen.getByRole('textbox', { name: 'Workflow name' }), '!')
    await user.click(screen.getByRole('button', { name: 'Back to workflows' }))
    const confirm = await screen.findByRole('dialog', {
      name: 'Leave without saving?',
    })
    await user.click(
      within(confirm).getByRole('button', { name: 'Leave without saving' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(
      screen.getByRole('button', { name: 'New task: set a due date' }),
    ).toBeInTheDocument()
  })

  it('does not activate a workflow with issues from the list, and duplicates and deletes', async () => {
    const user = userEvent.setup()
    window.localStorage.clear()
    setWorkflowSampleData({
      projects: SAMPLE_PROJECTS,
      buildWorkflows: () => {
        const workflow = buildSampleWorkflows()[2]
        return [
          {
            ...workflow,
            nodes: workflow.nodes.map((n) =>
              n.id === 'design'
                ? { ...n, config: { ...n.config, name: '' } }
                : n,
            ),
          },
        ]
      },
    })
    renderPage()
    await user.click(
      await screen.findByRole('button', {
        name: 'New story: add standard subtasks actions',
      }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Activate' }))
    expect(screen.getByRole('status')).toHaveTextContent(
      '“New story: add standard subtasks” has 1 issue. Open it and fix them before activating.',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'New story: add standard subtasks actions',
      }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Duplicate' }))
    expect(
      await screen.findByRole('button', {
        name: 'New story: add standard subtasks (copy)',
      }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'New story: add standard subtasks actions',
      }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const confirm = await screen.findByRole('dialog', {
      name: 'Delete workflow?',
    })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('button', {
          name: 'New story: add standard subtasks',
        }),
      ).toBeNull(),
    )
    expect(rows()).toHaveLength(1)
  })
})
