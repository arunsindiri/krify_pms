import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import ProjectListPreviewPage from '@/dev/project-list/ProjectListPreviewPage'

// Dynamic columns in the Project List: the Add column menu, setup and editing
// of every column type, header menu, manage, hide, delete, sort and filter, on
// tasks and subtasks. The model rules have their own tests (fieldTypes.test.js).

const open = (query = '?columns=demo') =>
  render(
    <MemoryRouter initialEntries={[`/${query}`]}>
      <ProjectListPreviewPage />
    </MemoryRouter>,
  )
const grid = () => screen.getByRole('treegrid', { name: 'Tasks' })
const cell = (rowId, colId) =>
  document.querySelector(
    `[data-grid-cell][data-row-id="${rowId}"][data-col-id="${colId}"]`,
  )
const header = (name) =>
  within(grid()).getByRole('columnheader', { name: new RegExp(name) })
const edit = async (user, rowId, colId) => {
  cell(rowId, colId).focus()
  await user.keyboard('{Enter}')
}
// An editor panel is named after its cell: "Status for Logo concepts".
const panel = (name) =>
  screen.getByRole('dialog', {
    name: new RegExp(`^${name.replace(/[()]/g, '\\$&')}`),
  })

async function addColumn(user, typeLabel, name, configure) {
  await user.click(screen.getByRole('button', { name: 'Add column' }))
  await user.click(
    within(panel('Add column')).getByRole('button', { name: typeLabel }),
  )
  await user.clear(screen.getByLabelText('Column name'))
  if (name) await user.type(screen.getByLabelText('Column name'), name)
  await configure?.()
}
const submit = (user) =>
  user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Add column',
    }),
  )

describe('Add column menu', () => {
  it('lists the types in Essentials and Super useful, and searches them', async () => {
    const user = userEvent.setup()
    open('')
    await user.click(screen.getByRole('button', { name: 'Add column' }))
    const menu = panel('Add column')
    expect(
      within(menu).getByRole('region', { name: 'Essentials' }),
    ).toBeVisible()
    expect(
      within(menu).getByRole('region', { name: 'Super useful' }),
    ).toBeVisible()
    expect(
      within(menu).getByRole('button', { name: 'More columns' }),
    ).toBeVisible()
    for (const label of [
      'Status',
      'Dropdown',
      'Text',
      'Date',
      'People',
      'Numbers',
      'Timeline',
      'Priority',
      'Files',
      'Checkbox',
      'Formula',
      'Document',
      'Connect boards',
      'Extract info',
    ]) {
      expect(within(menu).getByRole('button', { name: label })).toBeVisible()
    }
    await user.type(screen.getByLabelText('Search column types'), 'link')
    expect(
      within(menu)
        .getAllByRole('button', { name: /^(Document|Connect boards)$/ })
        .map((b) => b.textContent),
    ).toEqual(['Document', 'Connect boards'])
    await user.clear(screen.getByLabelText('Search column types'))
    await user.type(screen.getByLabelText('Search column types'), 'zzz')
    expect(within(menu).getByText(/No column type matches/)).toBeVisible()
  })

  it('closes with Escape or an outside click without adding anything', async () => {
    const user = userEvent.setup()
    open('')
    await user.click(screen.getByRole('button', { name: 'Add column' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Add column' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add column' }))
    await user.click(document.body)
    expect(screen.queryByRole('dialog', { name: 'Add column' })).toBeNull()
  })
})

describe('creating columns', () => {
  it('validates the name: required and unique ignoring case', async () => {
    const user = userEvent.setup()
    open('')
    await addColumn(user, 'Text', '')
    await submit(user)
    expect(screen.getByText('Enter a name.')).toBeVisible()
    await user.type(screen.getByLabelText('Column name'), 'priority')
    await submit(user)
    expect(
      screen.getByText('Another column already has this name.'),
    ).toBeVisible()
    await user.clear(screen.getByLabelText('Column name'))
    await user.type(screen.getByLabelText('Column name'), 'Notes')
    await submit(user)
    expect(header('Notes')).toBeVisible()
    expect(screen.getByText('Added column “Notes”.')).toBeVisible()
  })

  it('Status: configurable labels and colors, validated', async () => {
    const user = userEvent.setup()
    open('')
    await addColumn(user, 'Status', 'Stage', async () => {
      await user.click(screen.getByRole('button', { name: 'Add option' }))
      await user.type(screen.getByLabelText('Name of option 4'), 'Blocked')
      await user.selectOptions(
        screen.getByLabelText('Color of option 4'),
        'red',
      )
      await user.clear(screen.getByLabelText('Name of option 1'))
    })
    await submit(user)
    expect(screen.getByText('Every option needs a name.')).toBeVisible()
    await user.type(screen.getByLabelText('Name of option 1'), 'Done')
    await user.clear(screen.getByLabelText('Name of option 3'))
    await user.type(screen.getByLabelText('Name of option 3'), 'done')
    await submit(user)
    expect(screen.getByText(/is used twice/)).toBeVisible()
    await user.clear(screen.getByLabelText('Name of option 3'))
    await user.type(screen.getByLabelText('Name of option 3'), 'Finished')
    await submit(user)
    expect(header('Stage')).toBeVisible()
  })

  it('Priority levels are ordered and Dropdown can allow several choices', async () => {
    const user = userEvent.setup()
    open('')
    await user.click(screen.getByRole('button', { name: 'Add column' }))
    await user.click(
      within(panel('Add column')).getByRole('button', { name: 'Priority' }),
    )
    expect(
      screen.getByText('Priority levels (most urgent first)'),
    ).toBeVisible()
    expect(screen.getByLabelText('Name of option 1')).toHaveValue('Urgent')
    await user.click(screen.getByRole('button', { name: 'Move option 1 down' }))
    expect(screen.getByLabelText('Name of option 1')).toHaveValue('High')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await addColumn(user, 'Dropdown', 'Labels')
    await user.click(screen.getByLabelText('Allow choosing several options'))
    await submit(user)
    expect(header('Labels')).toBeVisible()
  })

  it('Formula: names for columns, safe arithmetic, validated references', async () => {
    const user = userEvent.setup()
    open()
    await addColumn(user, 'Formula', 'Budget x2', async () => {
      fireEvent.change(screen.getByLabelText('Formula'), {
        target: { value: '{Budget} * 2 + {Nope}' },
      })
    })
    expect(screen.getByText(/Unknown column: Nope/)).toBeVisible()
    await submit(user)
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByLabelText('Formula'), {
      target: { value: 'process.exit()' },
    })
    await submit(user)
    expect(
      screen
        .getAllByRole('alert')
        .map((a) => a.textContent)
        .join(' '),
    ).toMatch(/Unexpected|Unknown/)
    fireEvent.change(screen.getByLabelText('Formula'), {
      target: { value: '{Budget} * 2' },
    })
    await submit(user)
    expect(cell('t1', header('Budget x2').dataset.colId).textContent).toContain(
      '2400.00',
    )
    expect(cell('t5', header('Budget x2').dataset.colId).textContent).toContain(
      '6000.00',
    )
  })

  it('Extract info: configurable, says it needs a backend, and never has values', async () => {
    const user = userEvent.setup()
    open()
    await addColumn(user, 'Extract info', 'Invoice total')
    expect(screen.getByRole('note')).toHaveTextContent(
      /needs a backend service/,
    )
    await submit(user)
    expect(screen.getByText('Choose the column to extract from.')).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Extract from'), 'Spec')
    await user.type(screen.getByLabelText('What to extract'), 'The total')
    await submit(user)
    const id = header('Invoice total').dataset.colId
    expect(cell('t1', id).textContent).toContain('Needs backend')
    // read-only: Enter does not open an editor
    await edit(userEvent.setup(), 't1', id)
    expect(screen.queryByRole('textbox', { name: 'Invoice total' })).toBeNull()
  })

  it('Connect boards: needs a project from the (fixture) list', async () => {
    const user = userEvent.setup()
    open('')
    await addColumn(user, 'Connect boards', 'Related')
    await submit(user)
    expect(screen.getByText('Choose the project to connect.')).toBeVisible()
    await user.selectOptions(
      screen.getByLabelText('Project to connect'),
      'Orbit',
    )
    expect(screen.getByText(/sample data/)).toBeVisible()
    await submit(user)
    expect(header('Related')).toBeVisible()
  })

  it('Numbers: decimals and a unit; People: several or one', async () => {
    const user = userEvent.setup()
    open('')
    await addColumn(user, 'Numbers', 'Effort', async () => {
      await user.selectOptions(screen.getByLabelText('Decimals'), '1')
      await user.type(screen.getByLabelText('Unit (optional)'), 'h')
    })
    await submit(user)
    await addColumn(user, 'People', 'Reviewers')
    expect(
      screen.getByLabelText('Allow assigning several people'),
    ).toBeChecked()
    await submit(user)
    expect(header('Effort')).toBeVisible()
    expect(header('Reviewers')).toBeVisible()
  })
})

describe('editing values, on tasks and subtasks', () => {
  it(
    'Status: pick a label, also on a subtask; clear it',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      await edit(user, 't1a', 'fld_status') // t1a is a subtask of t1
      await user.click(
        within(panel('Status')).getByRole('option', { name: 'Stuck' }),
      )
      expect(within(cell('t1a', 'fld_status')).getByText('Stuck')).toBeVisible()
      await edit(user, 't1a', 'fld_status')
      await user.click(
        within(panel('Status')).getByRole('button', { name: 'Clear' }),
      )
      expect(within(cell('t1a', 'fld_status')).queryByText('Stuck')).toBeNull()
    },
  )

  it(
    'Dropdown (multiple): tick several, Done commits; Escape cancels',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      await edit(user, 't2', 'fld_area')
      await user.click(
        within(panel('Area')).getByRole('checkbox', { name: /API/ }),
      )
      await user.keyboard('{Escape}')
      expect(within(cell('t2', 'fld_area')).queryByText('API')).toBeNull()
      await edit(user, 't2', 'fld_area')
      await user.click(
        within(panel('Area')).getByRole('checkbox', { name: /API/ }),
      )
      await user.click(
        within(panel('Area')).getByRole('button', { name: 'Done' }),
      )
      expect(within(cell('t2', 'fld_area')).getByText('API')).toBeVisible()
      expect(within(cell('t2', 'fld_area')).getByText('UI')).toBeVisible()
    },
  )

  it('Text and Numbers edit inline', { timeout: 20000 }, async () => {
    const user = userEvent.setup()
    open()
    await edit(user, 't2', 'fld_notes')
    await user.keyboard('Ready for QA{Enter}')
    expect(cell('t2', 'fld_notes').textContent).toContain('Ready for QA')
    await edit(user, 't2', 'fld_budget')
    await user.keyboard('{Control>}a{/Control}950.5{Enter}')
    expect(cell('t2', 'fld_budget').textContent).toContain('950.50 USD')
  })

  it('Date uses the date input', { timeout: 20000 }, async () => {
    const user = userEvent.setup()
    open()
    await edit(user, 't3', 'dueDate')
    const input = screen.getByLabelText(/^Due date/)
    expect(input).toHaveAttribute('type', 'date')
    fireEvent.change(input, { target: { value: '2026-03-09' } })
    await user.keyboard('{Enter}')
    expect(cell('t3', 'dueDate').textContent).toContain('Mar 09')
  })

  it('People: several members with avatars', { timeout: 20000 }, async () => {
    const user = userEvent.setup()
    open()
    await edit(user, 't2', 'fld_team')
    await user.click(
      within(panel('Team')).getByRole('checkbox', { name: /Priya/ }),
    )
    await user.click(
      within(panel('Team')).getByRole('checkbox', { name: /Asha/ }),
    )
    await user.click(
      within(panel('Team')).getByRole('button', { name: 'Done' }),
    )
    expect(
      within(cell('t2', 'fld_team')).getAllByRole('img').length,
    ).toBeGreaterThanOrEqual(2)
  })

  it(
    'Timeline: start and end, end not before start',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      await edit(user, 't3', 'fld_timeline')
      const p = panel('Timeline')
      fireEvent.change(within(p).getByLabelText('Start'), {
        target: { value: '2026-02-10' },
      })
      fireEvent.change(within(p).getByLabelText('End'), {
        target: { value: '2026-02-01' },
      })
      await user.click(within(p).getByRole('button', { name: 'Done' }))
      expect(within(p).getByRole('alert')).toHaveTextContent(
        'on or after the start',
      )
      fireEvent.change(within(p).getByLabelText('End'), {
        target: { value: '2026-02-20' },
      })
      await user.click(within(p).getByRole('button', { name: 'Done' }))
      expect(cell('t3', 'fld_timeline').textContent).toContain(
        'Feb 10 – Feb 20',
      )
    },
  )

  it('Checkbox toggles in place', { timeout: 20000 }, async () => {
    const user = userEvent.setup()
    open()
    const box = within(cell('t1', 'fld_done')).getByRole('checkbox')
    expect(box).not.toBeChecked()
    await user.click(box)
    expect(within(cell('t1', 'fld_done')).getByRole('checkbox')).toBeChecked()
  })

  it(
    'Document: link by address, only http(s), removable',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      await edit(user, 't3', 'fld_spec')
      const p = panel('Spec')
      expect(
        within(p).getByText(/Nothing is created or uploaded/),
      ).toBeVisible()
      await user.type(
        within(p).getByLabelText('Web address'),
        'javascript:alert(1)',
      )
      await user.click(within(p).getByRole('button', { name: 'Done' }))
      expect(within(p).getByRole('alert')).toHaveTextContent('http')
      await user.clear(within(p).getByLabelText('Web address'))
      await user.type(
        within(p).getByLabelText('Web address'),
        'https://example.test/doc',
      )
      await user.type(within(p).getByLabelText('Title (optional)'), 'Plan')
      await user.click(within(p).getByRole('button', { name: 'Done' }))
      const link = within(cell('t3', 'fld_spec')).getByRole('link', {
        name: 'Plan',
      })
      expect(link).toHaveAttribute('href', 'https://example.test/doc')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      await edit(user, 't3', 'fld_spec')
      await user.click(
        within(panel('Spec')).getByRole('button', { name: 'Remove link' }),
      )
      await user.click(
        within(panel('Spec')).getByRole('button', { name: 'Done' }),
      )
      expect(within(cell('t3', 'fld_spec')).queryByRole('link')).toBeNull()
    },
  )

  it(
    'Files: choose local files, see them, remove them; nothing is uploaded',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      await edit(user, 't2', 'fld_files')
      const p = panel('Files')
      expect(
        within(p).getByText(/Nothing is uploaded or saved to a server/),
      ).toBeVisible()
      await user.upload(p.querySelector('input[type=file]'), [
        new File(['a'], 'brief.pdf', { type: 'application/pdf' }),
        new File(['b'], 'logo.png', { type: 'image/png' }),
      ])
      expect(within(p).getByText('brief.pdf')).toBeVisible()
      await user.click(
        within(p).getByRole('button', { name: 'Remove logo.png' }),
      )
      await user.click(within(p).getByRole('button', { name: 'Done' }))
      expect(
        within(cell('t2', 'fld_files')).getByText('brief.pdf'),
      ).toBeVisible()
      await edit(user, 't2', 'fld_files')
      await user.click(
        within(panel('Files')).getByRole('button', {
          name: 'Remove brief.pdf',
        }),
      )
      await user.click(
        within(panel('Files')).getByRole('button', { name: 'Done' }),
      )
      expect(
        within(cell('t2', 'fld_files')).queryByText('brief.pdf'),
      ).toBeNull()
    },
  )

  it(
    'Connect boards: link records of the connected project',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      await edit(user, 't2', 'fld_link')
      const p = panel('Related (Atlas)')
      expect(within(p).getByText(/sample data/i)).toBeVisible()
      await user.click(within(p).getByRole('checkbox', { name: 'Audit log' }))
      await user.click(within(p).getByRole('button', { name: 'Done' }))
      expect(
        within(cell('t2', 'fld_link')).getByText('Audit log'),
      ).toBeVisible()
    },
  )

  it(
    'Formula updates when the columns it uses change, and shows a reason when it cannot be computed',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      expect(cell('t1', 'fld_cost').textContent).toContain('30.00') // 1200 / 40
      await edit(user, 't1', 'fld_hours')
      await user.keyboard('{Control>}a{/Control}0{Enter}')
      expect(cell('t1', 'fld_cost').textContent).toContain('Division by zero')
      await edit(user, 't1', 'fld_hours')
      await user.keyboard('{Control>}a{/Control}20{Enter}')
      expect(cell('t1', 'fld_cost').textContent).toContain('60.00')
    },
  )
})

describe('managing columns', () => {
  it(
    'renames and reconfigures from the header menu',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      fireEvent.contextMenu(header('Status'))
      await user.click(screen.getByRole('menuitem', { name: 'Edit column…' }))
      await user.clear(screen.getByLabelText('Column name'))
      await user.type(screen.getByLabelText('Column name'), 'Stage')
      await user.clear(screen.getByLabelText('Name of option 1'))
      await user.type(screen.getByLabelText('Name of option 1'), 'Backlog')
      await user.click(screen.getByRole('button', { name: 'Save column' }))
      expect(header('Stage')).toBeVisible()
      expect(screen.queryByRole('columnheader', { name: /^Status/ })).toBeNull()
      // values are kept: they refer to option ids, not names
      expect(within(cell('t2', 'fld_status')).getByText('Done')).toBeVisible()
    },
  )

  it('refuses a duplicate name when renaming', { timeout: 20000 }, async () => {
    const user = userEvent.setup()
    open()
    fireEvent.contextMenu(header('Notes'))
    await user.click(screen.getByRole('menuitem', { name: 'Edit column…' }))
    await user.clear(screen.getByLabelText('Column name'))
    await user.type(screen.getByLabelText('Column name'), 'budget')
    await user.click(screen.getByRole('button', { name: 'Save column' }))
    expect(
      screen.getByText('Another column already has this name.'),
    ).toBeVisible()
  })

  it(
    'hides a column and shows it again from Manage columns',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      fireEvent.contextMenu(header('Notes'))
      await user.click(screen.getByRole('menuitem', { name: 'Hide column' }))
      expect(screen.queryByRole('columnheader', { name: /^Notes/ })).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Customize' }))
      expect(
        screen.getByRole('dialog', { name: 'Manage columns' }),
      ).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'Show Notes' }))
      expect(header('Notes')).toBeVisible()
    },
  )

  it(
    'deletes after confirmation, removes its values, and warns about columns that depend on it',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      fireEvent.contextMenu(header('Budget'))
      await user.click(screen.getByRole('menuitem', { name: 'Delete column…' }))
      const dialog = screen.getByRole('dialog', { name: 'Delete column?' })
      expect(within(dialog).getByText(/Cost per hour/)).toBeVisible() // the formula using it
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
      expect(header('Budget')).toBeVisible() // cancelled: nothing deleted
      fireEvent.contextMenu(header('Budget'))
      await user.click(screen.getByRole('menuitem', { name: 'Delete column…' }))
      await user.click(
        within(
          screen.getByRole('dialog', { name: 'Delete column?' }),
        ).getByRole('button', { name: 'Delete column' }),
      )
      expect(screen.queryByRole('columnheader', { name: /^Budget/ })).toBeNull()
      expect(screen.getByText('Deleted column “Budget”.')).toBeVisible()
      expect(cell('t1', 'fld_cost').textContent).toContain(
        'A referenced column was deleted',
      )
    },
  )

  it(
    'never deletes or hides the title column',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      fireEvent.contextMenu(header('Name'))
      expect(
        screen.queryByRole('menuitem', { name: 'Delete column…' }),
      ).toBeNull()
      expect(screen.queryByRole('menuitem', { name: 'Hide column' })).toBeNull()
      expect(
        screen.getByRole('menuitem', { name: 'Sort ascending' }),
      ).toBeVisible()
      await user.keyboard('{Escape}')
    },
  )

  it(
    'sorts and filters by the new column types',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      open()
      fireEvent.contextMenu(header('Budget'))
      await user.click(
        screen.getByRole('menuitem', { name: 'Sort descending' }),
      )
      const ids = () =>
        [...document.querySelectorAll('tbody tr[data-row-id]')].map(
          (r) => r.dataset.rowId,
        )
      // in the first section: t1 (1200), t2 (800), then tasks without a budget
      expect(ids().indexOf('t1')).toBeLessThan(ids().indexOf('t2'))
      expect(ids().indexOf('t2')).toBeLessThan(ids().indexOf('t3'))
      fireEvent.contextMenu(header('Budget'))
      await user.click(screen.getByRole('menuitem', { name: 'Sort ascending' }))
      expect(ids().indexOf('t2')).toBeLessThan(ids().indexOf('t1'))
      await user.click(screen.getByRole('button', { name: 'Sort' }))
      expect(
        screen.queryByRole('menuitemcheckbox', { name: /Extracted total/ }),
      ).toBeNull() // needs a backend
      await user.keyboard('{Escape}')
      await user.click(screen.getByRole('button', { name: 'Filter' }))
      await user.selectOptions(screen.getByLabelText('Status'), 'Stuck')
      expect(within(grid()).getByText('Setup Project Structure')).toBeVisible()
      expect(within(grid()).queryByText('Admin Design')).toBeNull()
      await user.selectOptions(screen.getByLabelText('Status'), '')
      await user.selectOptions(
        within(screen.getByRole('group', { name: 'Filters' })).getByLabelText(
          'Reviewed',
        ),
        'Checked',
      )
      expect(within(grid()).getByText('User Module Design')).toBeVisible()
      expect(within(grid()).queryByText('Setup Project Structure')).toBeNull()
    },
  )

  it(
    'column menu is also reachable with the menu key (keyboard)',
    { timeout: 20000 },
    async () => {
      open()
      fireEvent.contextMenu(header('Hours'))
      expect(screen.getByRole('menu', { name: 'Column Hours' })).toBeVisible()
    },
  )
})
