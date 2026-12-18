import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import DataGridPreviewPage from './DataGridPreviewPage'
import { buildFlatPeople, flatRows } from './previewRows'
import { generateFields, generateWorkItems } from './fixtures'

// Smoke tests of the development preview. Browser behavior (virtualization,
// dragging, sticky columns, focus) is covered by the Playwright tests in e2e/.
describe('DataGridPreviewPage', () => {
  // These tests render hundreds of cells per interaction in jsdom; allow time
  // when the whole suite runs in parallel with coverage.
  it(
    'renders the TaskGrid with hierarchical rows by default',
    { timeout: 30000 },
    () => {
      render(<DataGridPreviewPage />)
      expect(screen.getByRole('treegrid')).toBeInTheDocument()
      expect(screen.getByText('Group 1')).toBeInTheDocument()
      expect(screen.getByText('No items in this group.')).toBeInTheDocument()
    },
  )

  it(
    'switches scenario, state and virtualization controls',
    { timeout: 30000 },
    async () => {
      const actor = userEvent.setup()
      render(<DataGridPreviewPage />)
      await actor.selectOptions(screen.getByLabelText('Scenario'), 'flat')
      expect(
        screen.getByRole('grid', { name: 'Simple flat table' }),
      ).toBeInTheDocument()
      await actor.selectOptions(screen.getByLabelText('State'), 'loading')
      expect(screen.getByRole('status')).toHaveTextContent('Loading rows')
      await actor.selectOptions(screen.getByLabelText('State'), 'error')
      expect(screen.getByRole('alert')).toBeInTheDocument()
      await actor.selectOptions(screen.getByLabelText('State'), 'ready')
      await actor.selectOptions(screen.getByLabelText('Scenario'), 'grouped')
      await actor.selectOptions(screen.getByLabelText('Items'), '5000')
      expect(screen.getByLabelText(/Virtualization \(required/)).toBeDisabled()
      await actor.selectOptions(screen.getByLabelText('Items'), '100')
      await actor.selectOptions(
        screen.getByLabelText('Columns', { selector: 'select' }),
        '15',
      )
      expect(screen.getAllByRole('columnheader')).toHaveLength(15)
      await actor.click(screen.getByLabelText('Virtualization'))
      expect(screen.getByLabelText('Virtualization')).not.toBeChecked()
    },
  )

  it(
    'expands, selects, sorts, filters, hides and pins through TaskGrid',
    { timeout: 30000 },
    async () => {
      const actor = userEvent.setup()
      render(<DataGridPreviewPage />)
      await actor.click(screen.getByRole('button', { name: 'Expand Task 2' }))
      expect(
        document.querySelectorAll('tr[data-row-id]').length,
      ).toBeGreaterThan(68)
      await actor.click(screen.getByRole('checkbox', { name: 'Select Task 2' }))
      expect(screen.getByTestId('stats')).toHaveTextContent('4 selected')
      await actor.click(screen.getByRole('button', { name: 'Estimate (h)' }))
      expect(
        screen.getByRole('columnheader', { name: 'Estimate (h)' }),
      ).toHaveAttribute('aria-sort', 'ascending')
      fireEvent.change(screen.getByLabelText('Filter title'), {
        target: { value: 'Subtask 1' },
      })
      expect(document.querySelectorAll('tr[data-row-id]').length).toBeLessThan(
        30,
      )
      fireEvent.change(screen.getByLabelText('Filter title'), {
        target: { value: '' },
      })
      await actor.selectOptions(screen.getByLabelText('Status filter'), 'done')
      await actor.selectOptions(screen.getByLabelText('Status filter'), '')
      await actor.click(screen.getByText('Columns', { selector: 'summary' }))
      await actor.click(screen.getByRole('checkbox', { name: 'Status' }))
      expect(
        screen.queryByRole('columnheader', { name: 'Status' }),
      ).not.toBeInTheDocument()
      await actor.click(screen.getByRole('button', { name: 'Pin Priority' }))
      await actor.click(screen.getByRole('button', { name: 'Pin Priority' }))
      await actor.click(screen.getByRole('button', { name: 'Expand all' }))
      await actor.click(screen.getByRole('button', { name: 'Collapse all' }))
    },
  )

  it(
    'edits and moves items and reports refused moves',
    { timeout: 30000 },
    async () => {
      const actor = userEvent.setup()
      render(<DataGridPreviewPage />)
      await actor.type(screen.getByLabelText('Max depth (blank: none)'), '1')
      const cell = (id, col) =>
        document.querySelector(
          `[data-grid-cell][data-row-id="${id}"][data-col-id="${col}"]`,
        )
      cell('wi-8', 'estimate').focus()
      await actor.keyboard('{Enter}{Control>}a{/Control}42{Enter}')
      expect(cell('wi-8', 'estimate')).toHaveTextContent('42')
      cell('wi-36', 'title').focus()
      await actor.keyboard('{Alt>}{ArrowRight}{/Alt}')
      expect(screen.getByTestId('message')).toHaveTextContent(
        'maximum nesting depth',
      )
      await actor.keyboard('{Alt>}{ArrowUp}{/Alt}')
      expect(screen.getByTestId('message')).toHaveTextContent('Moved.')
      cell('group:g-2', '__group__').focus()
      await actor.keyboard('{Alt>}{ArrowUp}{/Alt}')
      expect(document.querySelector('tr[data-row-id]').dataset.rowId).toBe(
        'group:g-2',
      )
    },
  )

  it('handles the flat scenario', { timeout: 30000 }, async () => {
    const actor = userEvent.setup()
    render(<DataGridPreviewPage />)
    await actor.selectOptions(screen.getByLabelText('Scenario'), 'flat')
    await actor.click(screen.getByRole('checkbox', { name: 'Select Person 1' }))
    expect(screen.getByRole('row', { selected: true })).toBeInTheDocument()
    await actor.click(screen.getByRole('button', { name: 'Name' }))
    await actor.click(screen.getByRole('button', { name: 'Name' }))
    await actor.selectOptions(screen.getByLabelText('Scenario'), 'grouped')
    fireEvent.change(screen.getByLabelText('Virtualization threshold'), {
      target: { value: '50' },
    })
    expect(screen.getByLabelText('Virtualization threshold')).toHaveValue(50)
  })

  it(
    'simulates a server rejection with a rollback',
    { timeout: 30000 },
    async () => {
      const actor = userEvent.setup()
      render(<DataGridPreviewPage />)
      await actor.click(
        screen.getByLabelText('Simulate server rejection of moves'),
      )
      const first = () =>
        document.querySelectorAll('tr[data-row-id]')[2].dataset.rowId
      const before = first()
      const cell = document.querySelector(
        '[data-grid-cell][data-row-id="wi-8"][data-col-id="title"]',
      )
      cell.focus()
      await actor.keyboard('{Alt>}{ArrowDown}{/Alt}')
      expect(screen.getByTestId('message')).toHaveTextContent('Moved.')
      expect(
        await screen.findByText(
          'Server rejected the move. Rolled back.',
          {},
          { timeout: 3000 },
        ),
      ).toBeInTheDocument()
      expect(first()).toBe(before)
    },
  )
})

describe('fixtures', () => {
  it('builds deterministic flat people and sorts them', () => {
    const people = buildFlatPeople(5)
    expect(people).toHaveLength(5)
    expect(flatRows(people, null).map((r) => r.id)).toEqual(
      people.map((p) => p.id),
    )
    const desc = flatRows(people, { columnId: 'age', direction: 'desc' }).map(
      (r) => r.data.age,
    )
    expect(desc).toEqual([...desc].sort((a, b) => b - a))
    const names = flatRows(people, { columnId: 'name', direction: 'asc' }).map(
      (r) => r.data.name,
    )
    expect(names).toEqual([...names].sort())
  })

  it('generates deterministic work items with an empty group, nesting and custom fields', () => {
    const a = generateWorkItems({ itemCount: 100, columnCount: 15 })
    const b = generateWorkItems({ itemCount: 100, columnCount: 15 })
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    expect(a.items).toHaveLength(100)
    expect(a.fields).toHaveLength(15)
    expect(new Set(a.items.map((i) => i.groupId)).size).toBe(
      a.groups.length - 1,
    )
    expect(a.items.some((i) => i.parentId)).toBe(true)
    expect(
      a.items.every(
        (i) =>
          !i.parentId ||
          a.items.find((p) => p.id === i.parentId).groupId === i.groupId,
      ),
    ).toBe(true)
    expect(generateFields(40).map((f) => f.type)).toContain('select')
    expect(generateFields(4)).toHaveLength(4)
  })
})
