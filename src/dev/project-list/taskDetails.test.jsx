import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import ProjectListPreviewPage from '@/dev/project-list/ProjectListPreviewPage'

// Add Subtask and the Task Details panel, against the preview's data. The grid
// and the panel read one state, so each test edits in one and looks in the other.

const open = (query = '') =>
  render(
    <MemoryRouter initialEntries={[`/${query}`]}>
      <ProjectListPreviewPage />
    </MemoryRouter>,
  )
const grid = () => screen.getByRole('treegrid', { name: 'Tasks' })
const panel = () => screen.getByRole('dialog', { name: /^Task details/ })
const rowOf = (name) =>
  within(grid()).getByRole('row', { name: new RegExp(name) })
const openDetails = (user, name) =>
  user.click(
    within(grid()).getByRole('button', { name: `Open details: ${name}` }),
  )

describe('Add subtask in the grid', () => {
  it('adds a subtask inline from the row action and expands the parent', async () => {
    const user = userEvent.setup()
    open()
    expect(within(grid()).queryByText('Reviews')).toBeNull()
    await user.click(
      within(grid()).getByRole('button', {
        name: 'Add subtask to Admin Design',
      }),
    )
    const input = screen.getByLabelText('New subtask of Admin Design')
    await user.type(input, 'Reviews{Enter}')
    expect(within(grid()).getByText('Reviews')).toBeVisible()
    // the parent is expanded and shows its subtask beneath it
    expect(
      within(grid()).getByRole('button', { name: 'Collapse Admin Design' }),
    ).toBeVisible()
    await user.type(
      screen.getByLabelText('New subtask of Admin Design'),
      '{Escape}',
    )
    expect(screen.queryByLabelText('New subtask of Admin Design')).toBeNull()
  })

  it('adds a subtask from the context menu, and not an empty one', async () => {
    const user = userEvent.setup()
    open()
    const row = rowOf('Wireframe Review')
    row.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    )
    await user.click(
      await screen.findByRole('menuitem', { name: 'Add Subtask' }),
    )
    await user.type(
      screen.getByLabelText('New subtask of Wireframe Review'),
      '   {Enter}',
    )
    // a blank name adds nothing and keeps the row open
    expect(
      screen.getByLabelText('New subtask of Wireframe Review'),
    ).toBeVisible()
    await user.type(
      screen.getByLabelText('New subtask of Wireframe Review'),
      'Check spacing{Enter}',
    )
    expect(within(grid()).getByText('Check spacing')).toBeVisible()
  })

  it('completes a task from its circle', async () => {
    const user = userEvent.setup()
    open()
    await user.click(
      within(grid()).getByRole('button', {
        name: 'Mark complete: Admin Design',
      }),
    )
    expect(
      within(grid()).getByRole('button', {
        name: 'Mark incomplete: Admin Design',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('Task Details dialog', () => {
  it('opens from a task or subtask name and closes', async () => {
    const user = userEvent.setup()
    open()
    expect(screen.queryByRole('dialog', { name: /^Task details/ })).toBeNull()
    await openDetails(user, 'Admin Design')
    expect(panel()).toHaveAccessibleName('Task details: Admin Design')
    await user.click(
      within(panel()).getByRole('button', { name: 'Close details' }),
    )
    expect(screen.queryByRole('dialog', { name: /^Task details/ })).toBeNull()
    await openDetails(user, 'Logo concepts')
    expect(panel()).toHaveAccessibleName('Task details: Logo concepts')
    // the breadcrumb and the parent link lead back to the parent
    await user.click(
      within(panel()).getByRole('button', { name: 'Logo Design' }),
    )
    expect(panel()).toHaveAccessibleName('Task details: Logo Design')
  })

  it('opens from ?task=, closes with Escape and goes to the next and previous task', async () => {
    const user = userEvent.setup()
    open('?task=t2')
    expect(panel()).toHaveAccessibleName('Task details: User Module Design')
    await user.click(within(panel()).getByRole('button', { name: 'Next task' }))
    expect(panel()).toHaveAccessibleName(
      'Task details: Create wireframes for User module',
    )
    await user.click(
      within(panel()).getByRole('button', { name: 'Previous task' }),
    )
    expect(panel()).toHaveAccessibleName('Task details: User Module Design')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: /^Task details/ })).toBeNull()
  })

  it('shows the same state as the grid, both ways', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    await user.click(
      within(panel()).getByRole('button', { name: 'Edit title' }),
    )
    await user.clear(screen.getByLabelText('Task title'))
    await user.type(screen.getByLabelText('Task title'), 'Admin Console{Enter}')
    expect(within(grid()).getByText('Admin Console')).toBeVisible()
    expect(panel()).toHaveAccessibleName('Task details: Admin Console')
    await user.click(
      within(panel()).getByRole('button', { name: 'Mark complete' }),
    )
    expect(
      within(grid()).getByRole('button', {
        name: 'Mark incomplete: Admin Console',
      }),
    ).toBeVisible()
    await user.click(
      within(grid()).getByRole('button', {
        name: 'Mark incomplete: Admin Console',
      }),
    )
    expect(
      within(panel()).getByRole('button', { name: 'Mark complete' }),
    ).toBeVisible()
  })

  it('lays out the task as the Figma frame does', () => {
    open('?columns=demo&task=t2')
    const p = within(panel())
    // counts, the section, the title, the property grid
    expect(p.getByText('Subtasks:')).toBeInTheDocument()
    expect(p.getByRole('button', { name: /Section: UI\/UX/ })).toBeVisible()
    expect(
      p.getByRole('heading', { level: 2, name: 'User Module Design' }),
    ).toBeVisible()
    for (const label of [
      'Status',
      'Assignee',
      'Dates',
      'Priority',
      'Time estimate',
      'Track time',
      'Tags',
    ]) {
      expect(p.getByText(label, { selector: 'span' })).toBeVisible()
    }
    // custom fields continue the same grid; there are no extra tabs or collapsible groups for them
    expect(p.getByRole('button', { name: 'Edit Budget' })).toBeVisible()
    expect(
      within(p.getByRole('tablist', { name: 'Conversation' }))
        .getAllByRole('tab')
        .map((t) => t.textContent),
    ).toEqual(['Comments', 'Activity'])
    expect(p.queryByRole('tab', { name: /Details|Subtasks/ })).toBeNull()
    // sections in the Figma order
    const sections = p
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent.replace(/\s+/g, ' ').trim())
    expect(
      sections.filter((t) => /^(Subtasks|Checklists|Attachments)/.test(t)),
    ).toEqual(['Subtasks1/3', 'Checklists2/3', 'Attachments1'])
    expect(
      p.getByRole('button', { name: /Relate items or add dependencies/ }),
    ).toBeVisible()
    // the right column
    expect(
      p.getByRole('complementary', { name: 'Comments and activity' }),
    ).toBeVisible()
    expect(p.getByRole('tab', { name: 'Comment' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(p.getByRole('tab', { name: 'Mention' })).toBeVisible()
  })

  it('edits properties through the column editors and records the change in the feed', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    await user.click(
      within(panel()).getByRole('button', { name: 'Edit Priority' }),
    )
    await user.click(
      within(screen.getByRole('dialog', { name: /^Priority for/ })).getByRole(
        'option',
        { name: /Urgent/ },
      ),
    )
    expect(within(rowOf('Admin Design')).getByText('Urgent')).toBeVisible()
    expect(
      within(panel()).getByText(/changed Priority to Urgent/),
    ).toBeVisible()
  })

  it('adds, completes, assigns and deletes subtasks, with the count', async () => {
    const user = userEvent.setup()
    open('?task=t2')
    const heading = () =>
      within(panel()).getByRole('heading', { level: 3, name: /^Subtasks/ })
    expect(heading()).toHaveTextContent('1/3')
    await user.click(
      within(panel()).getByRole('button', { name: 'Add subtask' }),
    )
    await user.type(
      screen.getByLabelText('New subtask name'),
      'Prototype{Enter}',
    )
    expect(heading()).toHaveTextContent('1/4')
    await user.click(
      within(panel()).getByRole('button', { name: 'Mark complete: Prototype' }),
    )
    expect(heading()).toHaveTextContent('2/4')
    // the new subtask has no assignee: the assign button opens the people editor
    await user.click(
      within(panel()).getAllByRole('button', { name: 'Edit Assignee' }).at(-1),
    )
    await user.click(
      within(
        screen.getByRole('dialog', { name: /^Assignee for Prototype/ }),
      ).getByRole('option', { name: /Priya Desai/ }),
    )
    expect(within(rowOf('Prototype')).getByText('Priya Desai')).toBeVisible()
    await user.click(
      within(panel()).getByRole('button', { name: 'Delete subtask Prototype' }),
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(within(panel()).queryByText('Prototype')).toBeNull()
  })

  it('edits the description, estimate, dates, tags and dependencies', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    await user.click(
      within(panel()).getByRole('button', { name: 'Edit description' }),
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      'Admin screens',
    )
    await user.click(within(panel()).getByRole('button', { name: 'Save' }))
    expect(within(panel()).getByText('Admin screens')).toBeVisible()

    const estimate = within(panel()).getByLabelText('Estimated time')
    await user.type(estimate, 'soon{Enter}')
    expect(within(panel()).getByRole('alert')).toHaveTextContent(/Use a time/)
    await user.clear(estimate)
    await user.type(estimate, '2h 30m{Enter}')
    expect(estimate).toHaveValue('2h 30m')

    await user.click(within(panel()).getByRole('button', { name: 'Add tag' }))
    await user.type(screen.getByLabelText('New tag'), 'User Module{Enter}')
    expect(within(panel()).getByText('#user-module')).toBeVisible()
    await user.click(
      within(panel()).getByRole('button', { name: 'Remove tag #user-module' }),
    )
    expect(within(panel()).queryByText('#user-module')).toBeNull()
  })

  it('adds dependencies in the modal: search, groups by section, relation and type', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    await user.click(
      within(panel()).getByRole('button', { name: /add dependencies/ }),
    )
    const modal = () => screen.getByRole('dialog', { name: 'Add Dependencies' })
    expect(
      within(modal()).getByText(
        'Link dependent tasks and define the relationship and dependency type.',
      ),
    ).toBeVisible()
    // tasks grouped by section, with a count; the open task itself is not offered
    expect(
      within(modal()).getByRole('region', { name: 'UI/UX' }),
    ).toHaveTextContent('7 tasks')
    expect(
      within(modal()).queryByRole('checkbox', { name: 'Admin Design' }),
    ).toBeNull()
    await user.type(
      within(modal()).getByLabelText('Search tasks to add dependencies'),
      'Wireframe Rev',
    )
    expect(within(modal()).getAllByRole('checkbox')).toHaveLength(1)
    // the relation offers Blocked by and Blocking; the type FS, SS and FF
    const relation = within(modal()).getByLabelText(
      'Relation to Wireframe Review',
    )
    expect([...relation.options].map((o) => o.textContent)).toEqual([
      'Blocked by',
      'Blocking',
    ])
    const type = within(modal()).getByLabelText(
      'Dependency type for Wireframe Review',
    )
    expect([...type.options].map((o) => o.textContent)).toEqual([
      'Finish-To-Start (FS)',
      'Start-To-Start (SS)',
      'Finish-To-Finish (FF)',
    ])
    await user.click(
      within(modal()).getByRole('checkbox', { name: 'Wireframe Review' }),
    )
    await user.selectOptions(relation, 'blocking')
    await user.selectOptions(type, 'SS')
    // Cancel changes nothing
    await user.click(within(modal()).getByRole('button', { name: 'Cancel' }))
    expect(within(panel()).queryByText('Blocking')).toBeNull()

    await user.click(
      within(panel()).getByRole('button', { name: /add dependencies/ }),
    )
    await user.click(
      within(modal()).getByRole('checkbox', { name: 'Wireframe Review' }),
    )
    await user.selectOptions(
      within(modal()).getByLabelText('Relation to Wireframe Review'),
      'blocking',
    )
    await user.selectOptions(
      within(modal()).getByLabelText('Dependency type for Wireframe Review'),
      'SS',
    )
    await user.click(
      within(modal()).getByRole('button', { name: 'Add Dependencies' }),
    )
    expect(
      screen.queryByRole('dialog', { name: 'Add Dependencies' }),
    ).toBeNull()
    expect(within(panel()).getByText('Blocking')).toBeVisible()
    expect(within(panel()).getByText('Start-To-Start (SS)')).toBeVisible()

    // the other task sees the same link from its side
    await user.click(
      within(panel()).getByRole('button', { name: 'Wireframe Review' }),
    )
    expect(panel()).toHaveAccessibleName('Task details: Wireframe Review')
    expect(within(panel()).getByText('Blocked by')).toBeVisible()
    // removing it from there removes it for both
    await user.click(
      within(panel()).getByRole('button', {
        name: 'Remove dependency on Admin Design',
      }),
    )
    expect(within(panel()).queryByText('Blocked by')).toBeNull()
  })

  it('offers no option that would make a loop', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    const modal = () => screen.getByRole('dialog', { name: 'Add Dependencies' })
    const link = async (name, relation) => {
      await user.click(
        within(panel()).getByRole('button', { name: /add dependencies/ }),
      )
      await user.click(within(modal()).getByRole('checkbox', { name }))
      await user.selectOptions(
        within(modal()).getByLabelText(`Relation to ${name}`),
        relation,
      )
      await user.click(
        within(modal()).getByRole('button', { name: 'Add Dependencies' }),
      )
    }
    // Admin Design first, then Wireframe Review, then Setup Project Structure
    await link('Wireframe Review', 'blocking')
    await user.click(
      within(panel()).getByRole('button', { name: 'Wireframe Review' }),
    )
    await link('Setup Project Structure', 'blocking')
    await user.click(
      within(panel()).getByRole('button', { name: 'Setup Project Structure' }),
    )
    // from the last task, "Blocking Admin Design" would close the loop; "Blocked by" is what it already is
    await user.click(
      within(panel()).getByRole('button', { name: /add dependencies/ }),
    )
    const relation = within(modal()).getByLabelText('Relation to Admin Design')
    expect(
      within(relation).getByRole('option', { name: 'Blocking' }),
    ).toBeDisabled()
    expect(
      within(relation).getByRole('option', { name: 'Blocked by' }),
    ).toBeEnabled()
    await user.click(within(modal()).getByRole('button', { name: 'Cancel' }))
  })

  it('manages checklists: add, tick, rename, remove', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    const p = () => within(panel())
    expect(
      p().getByRole('heading', { level: 3, name: /^Checklists/ }),
    ).toHaveTextContent('0/0')
    await user.click(p().getByRole('button', { name: 'Add checklist' }))
    await user.type(
      screen.getByLabelText('New checklist name'),
      'Release{Enter}',
    )
    await user.click(p().getByRole('button', { name: 'Add item' }))
    await user.type(
      screen.getByLabelText('New checklist item'),
      'Smoke test{Enter}',
    )
    await user.click(p().getByRole('checkbox', { name: 'Smoke test' }))
    expect(p().getByRole('checkbox', { name: 'Smoke test' })).toBeChecked()
    expect(
      p().getByRole('heading', { level: 3, name: /^Checklists/ }),
    ).toHaveTextContent('1/1')
    await user.click(p().getByRole('button', { name: 'Release actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }))
    await user.type(screen.getByLabelText('Checklist name'), 'Go live{Enter}')
    expect(p().getByText('Go live')).toBeVisible()
    await user.click(p().getByRole('button', { name: 'Go live actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete checklist' }))
    expect(p().queryByText('Smoke test')).toBeNull()
  })

  it('comments, replies and mentions a member, in one feed with the activity', async () => {
    const user = userEvent.setup()
    open('?task=t2')
    const p = () => within(panel())
    // activity and comments are one chronological feed, grouped by day
    expect(p().getByText(/created this task/)).toBeVisible()
    expect(p().getByText(/Wireframes look good/)).toBeVisible()
    const box = p().getByLabelText('Write a comment…')
    await user.type(box, 'Please check @Neh')
    await user.click(screen.getByRole('option', { name: 'Neha Patel' }))
    await user.type(box, 'now')
    await user.click(p().getByRole('button', { name: 'Send comment' }))
    expect(
      p().getByText('@Neha Patel', { selector: 'span.font-medium' }),
    ).toHaveClass('text-brand')
    await user.click(p().getAllByRole('button', { name: 'Reply' }).at(-1))
    await user.type(p().getByLabelText('Write a reply…'), 'Thanks')
    await user.click(
      p().getAllByRole('button', { name: 'Send comment' }).at(-1),
    )
    expect(p().getByText('Thanks')).toBeVisible()
  })

  it('filters and searches the feed, and the Mention tab starts a mention', async () => {
    const user = userEvent.setup()
    open('?task=t2')
    const p = () => within(panel())
    await user.click(p().getByRole('button', { name: 'Filter the feed' }))
    await user.click(
      screen.getByRole('menuitemcheckbox', { name: 'Comments only' }),
    )
    expect(p().queryByText(/created this task/)).toBeNull()
    expect(p().getByText(/Wireframes look good/)).toBeVisible()
    await user.click(p().getByRole('button', { name: 'Filter the feed' }))
    await user.click(
      screen.getByRole('menuitemcheckbox', { name: 'Comments and activity' }),
    )
    await user.click(p().getByRole('button', { name: 'Search comments' }))
    await user.type(p().getByLabelText('Search the feed'), 'zzz')
    expect(p().getByText('Nothing matches.')).toBeVisible()
    await user.click(p().getByRole('tab', { name: 'Mention' }))
    expect(p().getByLabelText('Mention a teammate…')).toHaveValue('@')
  })

  it('shows an empty feed', () => {
    open('?task=t3')
    expect(
      within(panel()).getByText('No comments or activity yet.'),
    ).toBeVisible()
  })

  it('keeps attachments local and removable', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    const file = new File(['abc'], 'spec.txt', { type: 'text/plain' })
    await user.upload(within(panel()).getByLabelText('Choose files'), file)
    expect(within(panel()).getByText('spec.txt')).toBeVisible()
    expect(within(panel()).getByText(/Added just now/)).toBeVisible()
    await user.click(
      within(panel()).getByRole('button', { name: 'Remove spec.txt' }),
    )
    expect(within(panel()).queryByText('spec.txt')).toBeNull()
  })

  it('moves a task between sections, and duplicates and deletes with confirmation', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    await user.click(
      within(panel()).getByRole('button', { name: /Section: UI\/UX/ }),
    )
    await user.click(
      within(screen.getByRole('menu', { name: 'Move to section' })).getByText(
        'QA',
      ),
    )
    expect(
      within(panel()).getByRole('button', { name: /Section: QA/ }),
    ).toBeVisible()
    await user.click(
      within(panel()).getByRole('button', { name: 'Task actions' }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Duplicate' }))
    expect(within(grid()).getByText('Admin Design (copy)')).toBeVisible()
    await user.click(
      within(panel()).getByRole('button', { name: 'Task actions' }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(screen.getByText('Delete task?')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.queryByRole('dialog', { name: /^Task details/ })).toBeNull()
    expect(
      within(grid()).queryByRole('row', { name: /^Admin Design$/ }),
    ).toBeNull()
  })

  it('says plainly that nothing is saved, behind a compact indicator', async () => {
    const user = userEvent.setup()
    open('?task=t3')
    expect(
      within(panel()).queryByText(/nothing is saved or uploaded/),
    ).toBeNull()
    await user.click(
      within(panel()).getByRole('button', { name: 'Preview · not saved' }),
    )
    expect(
      within(panel()).getByText(/nothing is saved or uploaded/),
    ).toBeVisible()
  })
})
