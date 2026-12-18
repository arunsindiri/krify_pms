import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DataGrid from './DataGrid'
import { useColumnState } from './useColumnState'

const columns = [
  {
    id: 'name',
    header: 'Name',
    accessor: (d) => d.name,
    width: 200,
    sortable: true,
  },
  { id: 'role', header: 'Role', accessor: (d) => d.role, width: 120 },
  { id: 'age', header: 'Age', accessor: (d) => d.age, width: 80, align: 'end' },
]
const people = [
  { id: 'p1', data: { name: 'Ada', role: 'Engineer', age: 36 } },
  { id: 'p2', data: { name: 'Grace', role: 'Admiral', age: 45 } },
  { id: 'p3', data: { name: 'Linus', role: null, age: 30 } },
]

const cell = (rowId, colId) =>
  document.querySelector(
    `[data-grid-cell][data-row-id="${rowId}"][data-col-id="${colId}"]`,
  )

describe('DataGrid: structure and semantics', () => {
  it('is a named grid with logical row and column counts and indexes', () => {
    render(<DataGrid label="People" columns={columns} rows={people} />)
    const grid = screen.getByRole('grid', { name: 'People' })
    expect(grid).toHaveAttribute('aria-rowcount', '4')
    expect(grid).toHaveAttribute('aria-colcount', '3')
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Name', 'Role', 'Age'])
    const rows = within(grid).getAllByRole('row')
    expect(rows.map((r) => r.getAttribute('aria-rowindex'))).toEqual([
      '1',
      '2',
      '3',
      '4',
    ])
    expect(screen.getByRole('gridcell', { name: 'Ada' })).toHaveAttribute(
      'aria-colindex',
      '1',
    )
  })

  it('renders accessor values, custom cells and empty values', () => {
    const custom = [
      ...columns.slice(0, 1),
      {
        id: 'role',
        header: 'Role',
        accessor: (d) => d.role,
        cell: ({ data, value }) => <b>{`${data.name}:${value}`}</b>,
      },
    ]
    render(<DataGrid label="People" columns={custom} rows={people} />)
    expect(screen.getByText('Ada:Engineer')).toBeInTheDocument()
    expect(cell('p3', 'name')).toHaveTextContent('Linus')
    expect(cell('p3', 'role')).toHaveTextContent('Linus:null')
  })

  it('renders cells of columns without an accessor, and groups without data', () => {
    const cols = [
      { id: 'x', header: 'X', cell: ({ row }) => <i>{`cell ${row.id}`}</i> },
    ]
    render(
      <DataGrid
        label="N"
        columns={cols}
        rows={[
          { id: 'a', data: {} },
          { id: 'g', kind: 'group', data: null },
        ]}
      />,
    )
    expect(screen.getByText('cell a')).toBeInTheDocument()
    expect(screen.getByText('g')).toBeInTheDocument()
  })

  it('uses the treegrid role and levels when rows are expandable or grouped', () => {
    const rows = [
      { id: 'g', kind: 'group', data: { label: 'Group A' } },
      {
        id: 'a',
        data: { name: 'Parent' },
        expandable: true,
        expanded: true,
        depth: 0,
      },
      { id: 'b', data: { name: 'Child' }, depth: 1 },
    ]
    render(<DataGrid label="Tree" columns={columns} rows={rows} />)
    expect(screen.getByRole('treegrid', { name: 'Tree' })).toBeInTheDocument()
    const levels = screen
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.getAttribute('aria-level'))
    expect(levels).toEqual(['1', '2', '3'])
    expect(screen.getAllByRole('row')[2]).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getAllByRole('row')[3]).not.toHaveAttribute('aria-expanded')
  })

  it('numbers levels from 1 without groups', () => {
    const rows = [
      { id: 'a', data: { name: 'P' }, expandable: true, expanded: false },
      { id: 'b', data: { name: 'C' }, depth: 1 },
    ]
    render(<DataGrid label="Tree" columns={columns} rows={rows} />)
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((r) => r.getAttribute('aria-level')),
    ).toEqual(['1', '2'])
  })
})

describe('DataGrid: states', () => {
  it('shows a loading indicator instead of the grid', () => {
    const { container } = render(
      <DataGrid
        label="People"
        columns={columns}
        rows={people}
        status="loading"
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Loading rows')
    expect(container.firstChild).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('shows a user-safe error with an optional retry', async () => {
    const onRetry = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="People"
        columns={columns}
        rows={people}
        status="error"
        errorMessage="Could not load."
        onRetry={onRetry}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    rerender(
      <DataGrid
        label="People"
        columns={columns}
        rows={people}
        status="error"
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument()
  })

  it('shows an empty message, with a default and a custom text', () => {
    const { rerender } = render(
      <DataGrid label="People" columns={columns} rows={[]} />,
    )
    expect(screen.getByText('No items to display.')).toBeInTheDocument()
    rerender(
      <DataGrid
        label="People"
        columns={columns}
        rows={[]}
        emptyMessage="Nobody here."
      />,
    )
    expect(screen.getByText('Nobody here.')).toBeInTheDocument()
  })

  it('says so when no column is visible or there are none', () => {
    const { rerender } = render(
      <DataGrid
        label="People"
        columns={columns}
        rows={people}
        columnState={{ visibility: { name: false, role: false, age: false } }}
      />,
    )
    expect(screen.getByText('No columns are visible.')).toBeInTheDocument()
    rerender(<DataGrid label="People" columns={[]} rows={people} />)
    expect(screen.getByText('No columns are visible.')).toBeInTheDocument()
  })

  it('renders group and empty marker rows', () => {
    const rows = [
      { id: 'g', kind: 'group', data: { label: 'Group A' } },
      { id: 'e', kind: 'empty', data: null },
    ]
    const { rerender } = render(
      <DataGrid
        label="G"
        columns={columns}
        rows={rows}
        emptyRowMessage="Empty group."
      />,
    )
    expect(screen.getByText('Group A')).toBeInTheDocument()
    expect(screen.getByText('Empty group.')).toBeInTheDocument()
    rerender(
      <DataGrid
        label="G"
        columns={columns}
        rows={rows}
        renderGroupRow={(row) => <i>{`custom ${row.id}`}</i>}
      />,
    )
    expect(screen.getByText('custom g')).toBeInTheDocument()
  })
})

describe('DataGrid: invalid input', () => {
  let errorSpy
  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => errorSpy.mockRestore())

  it('ignores duplicate and invalid row and column ids and reports them', () => {
    const rows = [
      ...people,
      { id: 'p1', data: { name: 'Dup' } },
      { data: { name: 'No id' } },
    ]
    const cols = [
      ...columns,
      { id: 'name', header: 'Again' },
      { header: 'No id' },
    ]
    render(<DataGrid label="People" columns={cols} rows={rows} />)
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    expect(screen.getAllByRole('row')).toHaveLength(4)
    expect(screen.queryByText('Dup')).not.toBeInTheDocument()
    const messages = errorSpy.mock.calls.map((call) => call[0]).join('\n')
    expect(messages).toMatch(/Duplicate row id "p1"/)
    expect(messages).toMatch(/Duplicate column id "name"/)
    expect(messages).toMatch(/invalid id/)
  })

  it('stays quiet for valid input', () => {
    render(<DataGrid label="People" columns={columns} rows={people} />)
    expect(errorSpy).not.toHaveBeenCalled()
  })
})

describe('DataGrid: sorting', () => {
  it('shows the controlled indicator and reports the next sorting', async () => {
    const onSortingChange = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="P"
        columns={columns}
        rows={people}
        sorting={null}
        onSortingChange={onSortingChange}
      />,
    )
    const header = screen.getByRole('columnheader', { name: 'Name' })
    expect(header).toHaveAttribute('aria-sort', 'none')
    expect(
      screen.getByRole('columnheader', { name: 'Role' }),
    ).not.toHaveAttribute('aria-sort')
    await userEvent.click(screen.getByRole('button', { name: 'Name' }))
    expect(onSortingChange).toHaveBeenLastCalledWith({
      columnId: 'name',
      direction: 'asc',
    })
    rerender(
      <DataGrid
        label="P"
        columns={columns}
        rows={people}
        sorting={{ columnId: 'name', direction: 'asc' }}
        onSortingChange={onSortingChange}
      />,
    )
    expect(header).toHaveAttribute('aria-sort', 'ascending')
    await userEvent.click(screen.getByRole('button', { name: 'Name' }))
    expect(onSortingChange).toHaveBeenLastCalledWith({
      columnId: 'name',
      direction: 'desc',
    })
    rerender(
      <DataGrid
        label="P"
        columns={columns}
        rows={people}
        sorting={{ columnId: 'name', direction: 'desc' }}
        onSortingChange={onSortingChange}
      />,
    )
    expect(header).toHaveAttribute('aria-sort', 'descending')
    await userEvent.click(screen.getByRole('button', { name: 'Name' }))
    expect(onSortingChange).toHaveBeenLastCalledWith(null)
  })

  it('does not sort without a callback or on non-sortable columns', () => {
    render(
      <DataGrid
        label="P"
        columns={columns}
        rows={people}
        sorting={{ columnId: 'name', direction: 'asc' }}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Name' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    render(
      <DataGrid
        label="P2"
        columns={columns}
        rows={people}
        onSortingChange={() => {}}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Role' }),
    ).not.toBeInTheDocument()
  })

  it('sorts from the keyboard on a header cell, ignoring non-sortable columns', async () => {
    const onSortingChange = vi.fn()
    render(
      <DataGrid
        label="P"
        columns={columns}
        rows={people}
        onSortingChange={onSortingChange}
      />,
    )
    await userEvent.tab()
    expect(cell('__header__', 'name')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(onSortingChange).toHaveBeenLastCalledWith({
      columnId: 'name',
      direction: 'asc',
    })
    await userEvent.keyboard(' ')
    expect(onSortingChange).toHaveBeenCalledTimes(2)
    await userEvent.keyboard('{ArrowRight}{Enter}')
    expect(onSortingChange).toHaveBeenCalledTimes(2)
  })

  it('does nothing on Enter in a header when sorting is not wired', async () => {
    render(<DataGrid label="P" columns={columns} rows={people} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(cell('__header__', 'name')).toHaveFocus()
  })
})

describe('DataGrid: selection', () => {
  const rows = [
    { id: 'a', data: { name: 'All' }, selection: 'all' },
    { id: 'b', data: { name: 'Some' }, selection: 'some' },
    { id: 'c', data: { name: 'None' } },
  ]

  it('shows no selection column without a callback', () => {
    render(<DataGrid label="S" columns={columns} rows={rows} />)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getAllByRole('row')[1]).not.toHaveAttribute('aria-selected')
  })

  it('renders tri-state checkboxes named after the row and reports toggles by id', async () => {
    const onToggleSelected = vi.fn()
    render(
      <DataGrid
        label="S"
        columns={columns}
        rows={rows}
        onToggleSelected={onToggleSelected}
      />,
    )
    expect(screen.getByRole('grid')).toHaveAttribute(
      'aria-multiselectable',
      'true',
    )
    expect(screen.getByRole('checkbox', { name: 'Select All' })).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Select Some' }).indeterminate,
    ).toBe(true)
    expect(
      screen.getByRole('checkbox', { name: 'Select None' }),
    ).not.toBeChecked()
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((r) => r.getAttribute('aria-selected')),
    ).toEqual(['true', 'false', 'false'])
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select None' }))
    expect(onToggleSelected).toHaveBeenCalledWith('c')
  })

  it('toggles from the keyboard with Space on a body cell, not on groups', async () => {
    const onToggleSelected = vi.fn()
    const withGroup = [
      { id: 'g', kind: 'group', data: { label: 'G' } },
      ...rows,
    ]
    render(
      <DataGrid
        label="S"
        columns={columns}
        rows={withGroup}
        onToggleSelected={onToggleSelected}
      />,
    )
    cell('g', '__group__').focus()
    await userEvent.keyboard(' ')
    expect(onToggleSelected).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowDown} ')
    expect(onToggleSelected).toHaveBeenCalledWith('a')
  })

  it('uses getRowLabel for names when given', () => {
    render(
      <DataGrid
        label="S"
        columns={columns}
        rows={rows}
        onToggleSelected={() => {}}
        getRowLabel={(row) => `row ${row.id}`}
      />,
    )
    expect(
      screen.getByRole('checkbox', { name: 'Select row a' }),
    ).toBeInTheDocument()
  })
})

describe('DataGrid: expansion and hierarchy', () => {
  const rows = [
    { id: 'g', kind: 'group', data: { label: 'Group A' }, expanded: true },
    {
      id: 'p',
      data: { name: 'Parent' },
      expandable: true,
      expanded: false,
      depth: 0,
    },
    { id: 'q', data: { name: 'Leaf' }, depth: 0 },
    { id: 'c', data: { name: 'Child' }, depth: 2 },
  ]

  it('shows chevrons, indentation and reports toggles by id', async () => {
    const onToggleExpanded = vi.fn()
    render(
      <DataGrid
        label="T"
        columns={columns}
        rows={rows}
        onToggleExpanded={onToggleExpanded}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Expand Parent' }))
    expect(onToggleExpanded).toHaveBeenLastCalledWith('p')
    await userEvent.click(
      screen.getByRole('button', { name: 'Collapse Group A' }),
    )
    expect(onToggleExpanded).toHaveBeenLastCalledWith('g')
    const indent = cell('c', 'name').querySelector('[style*="padding-left"]')
    expect(indent).toHaveStyle({ paddingLeft: '40px' })
    expect(
      screen.queryByRole('button', { name: /Leaf/ }),
    ).not.toBeInTheDocument()
  })

  it('renders a static chevron when expansion is not wired', () => {
    render(<DataGrid label="T" columns={columns} rows={rows} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('expands and collapses with Right and Left on the first cell only', async () => {
    const onToggleExpanded = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="T"
        columns={columns}
        rows={rows}
        onToggleExpanded={onToggleExpanded}
      />,
    )
    cell('p', 'name').focus()
    await userEvent.keyboard('{ArrowLeft}') // collapsed: nothing to collapse
    expect(onToggleExpanded).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    expect(onToggleExpanded).toHaveBeenCalledWith('p')
    rerender(
      <DataGrid
        label="T"
        columns={columns}
        rows={rows.map((r) => (r.id === 'p' ? { ...r, expanded: true } : r))}
        onToggleExpanded={onToggleExpanded}
      />,
    )
    cell('p', 'name').focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onToggleExpanded).toHaveBeenCalledTimes(2)
    cell('p', 'role').focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onToggleExpanded).toHaveBeenCalledTimes(2)
    expect(cell('p', 'name')).toHaveFocus()
  })

  it('expands and collapses a group row, and toggles it with Enter', async () => {
    const onToggleExpanded = vi.fn()
    render(
      <DataGrid
        label="T"
        columns={columns}
        rows={rows}
        onToggleExpanded={onToggleExpanded}
      />,
    )
    cell('g', '__group__').focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onToggleExpanded).toHaveBeenLastCalledWith('g')
    await userEvent.keyboard('{Enter}')
    expect(onToggleExpanded).toHaveBeenCalledTimes(2)
  })

  it('treats a group as expanded unless told otherwise and reflects collapse', async () => {
    const onToggleExpanded = vi.fn()
    render(
      <DataGrid
        label="T"
        columns={columns}
        rows={[
          { id: 'g', kind: 'group', data: { label: 'G' }, expanded: false },
        ]}
        onToggleExpanded={onToggleExpanded}
      />,
    )
    cell('g', '__group__').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onToggleExpanded).toHaveBeenCalledWith('g')
    expect(screen.getByRole('button', { name: 'Expand G' })).toBeInTheDocument()
  })
})

describe('DataGrid: column state', () => {
  it('applies order, visibility, sizing and pinning from controlled state', () => {
    render(
      <DataGrid
        label="C"
        columns={columns}
        rows={people}
        columnState={{
          order: ['age', 'name', 'role'],
          visibility: { role: false },
          sizing: { age: 300 },
          pinned: ['age'],
        }}
      />,
    )
    const headers = screen.getAllByRole('columnheader')
    expect(headers.map((h) => h.textContent)).toEqual(['Age', 'Name'])
    expect(headers[0]).toHaveStyle({ width: '300px', left: '0px' })
    expect(headers[0].className).toMatch(/sticky/)
    expect(headers[1]).not.toHaveStyle({ left: '0px' })
    expect(screen.getByRole('grid')).toHaveAttribute('aria-colcount', '2')
  })

  it('has no resize handles without onColumnStateChange', () => {
    render(<DataGrid label="C" columns={columns} rows={people} />)
    expect(screen.queryByTestId('resize-name')).not.toBeInTheDocument()
  })

  it('resizes with Shift+Arrow on a header cell, never below the minimum width', async () => {
    const onColumnStateChange = vi.fn()
    render(
      <DataGrid
        label="C"
        columns={columns}
        rows={people}
        columnState={{ sizing: { role: 65 } }}
        onColumnStateChange={onColumnStateChange}
      />,
    )
    cell('__header__', 'name').focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(onColumnStateChange).toHaveBeenLastCalledWith({
      sizing: { role: 65, name: 210 },
    })
    await userEvent.keyboard('{ArrowRight}')
    cell('__header__', 'role').focus()
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    expect(onColumnStateChange).toHaveBeenLastCalledWith({
      sizing: { role: 60 },
    })
  })

  it('ignores Shift+Arrow on a header when resizing is not wired, and keys outside cells', async () => {
    render(<DataGrid label="C" columns={columns} rows={people} />)
    cell('__header__', 'name').focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(cell('__header__', 'name')).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' })
    expect(cell('__header__', 'name')).toHaveFocus()
  })

  it('resizes with the pointer', () => {
    const onColumnStateChange = vi.fn()
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    render(
      <DataGrid
        label="C"
        columns={columns}
        rows={people}
        onColumnStateChange={onColumnStateChange}
      />,
    )
    const handle = screen.getByTestId('resize-role')
    fireEvent(
      handle,
      new MouseEvent('pointerdown', { bubbles: true, clientX: 100 }),
    )
    fireEvent(
      handle,
      new MouseEvent('pointermove', { bubbles: true, clientX: 140 }),
    )
    expect(onColumnStateChange).toHaveBeenLastCalledWith({
      sizing: { role: 160 },
    })
    fireEvent(
      handle,
      new MouseEvent('pointerup', { bubbles: true, clientX: 140 }),
    )
    fireEvent(
      handle,
      new MouseEvent('pointermove', { bubbles: true, clientX: 300 }),
    )
    expect(onColumnStateChange).toHaveBeenCalledTimes(1)
    delete Element.prototype.setPointerCapture
    delete Element.prototype.releasePointerCapture
  })

  it('works end to end with useColumnState, including columns added later', async () => {
    function Harness({ extra }) {
      const cols = extra
        ? [...columns, { id: 'extra', header: 'Extra', accessor: () => 'x' }]
        : columns
      const state = useColumnState(columns)
      return (
        <>
          <button onClick={() => state.setColumnVisible('role', false)}>
            hide
          </button>
          <button onClick={() => state.togglePinned('age')}>pin</button>
          <DataGrid
            label="H"
            columns={cols}
            rows={people}
            columnState={state.columnState}
            onColumnStateChange={state.onColumnStateChange}
          />
        </>
      )
    }
    const { rerender } = render(<Harness />)
    await userEvent.click(screen.getByText('hide'))
    expect(
      screen.queryByRole('columnheader', { name: 'Role' }),
    ).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('pin'))
    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Age')
    rerender(<Harness extra />)
    expect(
      screen.getAllByRole('columnheader').map((h) => h.textContent),
    ).toEqual(['Age', 'Name', 'Extra'])
  })
})

describe('DataGrid: keyboard and focus', () => {
  it('has one tab stop, starting at the first header cell', async () => {
    render(
      <>
        <button>before</button>
        <DataGrid label="K" columns={columns} rows={people} />
        <button>after</button>
      </>,
    )
    expect(
      document.querySelectorAll('[data-grid-cell][tabindex="0"]'),
    ).toHaveLength(1)
    await userEvent.tab()
    await userEvent.tab()
    expect(cell('__header__', 'name')).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByText('after')).toHaveFocus()
  })

  it('moves with arrows, Home, End, Ctrl+Home, Ctrl+End and pages', async () => {
    render(<DataGrid label="K" columns={columns} rows={people} />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')
    expect(cell('p1', 'name')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    expect(cell('p1', 'age')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(cell('p1', 'name')).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(cell('p1', 'age')).toHaveFocus()
    await userEvent.keyboard('{Control>}{End}{/Control}')
    expect(cell('p3', 'age')).toHaveFocus()
    await userEvent.keyboard('{Control>}{Home}{/Control}')
    expect(cell('__header__', 'name')).toHaveFocus()
    await userEvent.keyboard('{PageDown}')
    expect(cell('p1', 'name')).toHaveFocus()
    await userEvent.keyboard('{PageUp}')
    expect(cell('__header__', 'name')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}')
    expect(cell('__header__', 'name')).toHaveFocus()
  })

  it('scrolls the body back to the top when focus goes to the header', async () => {
    render(<DataGrid label="K" columns={columns} rows={people} />)
    const scroller = screen.getByRole('grid').parentElement
    scroller.scrollTop = 500
    cell('p2', 'name').focus()
    await userEvent.keyboard('{Control>}{Home}{/Control}')
    expect(cell('__header__', 'name')).toHaveFocus()
    expect(scroller.scrollTop).toBe(0)
  })

  it('follows a mouse click on a cell as the new tab stop', async () => {
    render(<DataGrid label="K" columns={columns} rows={people} />)
    await userEvent.click(cell('p2', 'role'))
    expect(cell('p2', 'role')).toHaveAttribute('tabindex', '0')
    expect(cell('__header__', 'name')).toHaveAttribute('tabindex', '-1')
  })

  it('enters interactive cell content with Enter and leaves with Escape', async () => {
    const custom = [
      {
        id: 'name',
        header: 'Name',
        accessor: (d) => d.name,
        cell: ({ value }) => (
          <>
            <span>{value}</span>
            <button tabIndex={-1}>edit</button>
          </>
        ),
      },
    ]
    render(<DataGrid label="K" columns={custom} rows={people} />)
    cell('p1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getAllByRole('button', { name: 'edit' })[0]).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}x')
    expect(screen.getAllByRole('button', { name: 'edit' })[0]).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(cell('p1', 'name')).toHaveFocus()
    await userEvent.keyboard('{Enter}{Escape}')
    expect(cell('p1', 'name')).toHaveFocus()
  })

  it('does nothing on Enter in a cell without interactive content', async () => {
    render(<DataGrid label="K" columns={columns} rows={people} />)
    cell('p1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    expect(cell('p1', 'name')).toHaveFocus()
  })

  it('keeps the focused row when rows are reordered', () => {
    const { rerender } = render(
      <DataGrid label="K" columns={columns} rows={people} />,
    )
    cell('p3', 'name').focus()
    rerender(
      <DataGrid
        label="K"
        columns={columns}
        rows={[people[2], people[0], people[1]]}
      />,
    )
    expect(cell('p3', 'name')).toHaveFocus()
  })

  it('moves focus to the row that took the place of a removed focused row', () => {
    const { rerender } = render(
      <DataGrid label="K" columns={columns} rows={people} />,
    )
    cell('p2', 'role').focus()
    rerender(
      <DataGrid label="K" columns={columns} rows={[people[0], people[2]]} />,
    )
    expect(cell('p3', 'role')).toHaveFocus()
    rerender(<DataGrid label="K" columns={columns} rows={[people[0]]} />)
    expect(cell('p1', 'role')).toHaveFocus()
  })

  it('falls back to the header when every row is removed', () => {
    const { rerender } = render(
      <DataGrid label="K" columns={columns} rows={people} />,
    )
    cell('p1', 'name').focus()
    rerender(
      <DataGrid
        label="K"
        columns={columns}
        rows={[{ id: 'e', kind: 'empty', data: null }]}
      />,
    )
    expect(cell('__header__', 'name')).toHaveFocus()
  })

  it('moves focus to a neighbouring column when the focused column is hidden', () => {
    const { rerender } = render(
      <DataGrid label="K" columns={columns} rows={people} />,
    )
    cell('p1', 'role').focus()
    rerender(
      <DataGrid
        label="K"
        columns={columns}
        rows={people}
        columnState={{ visibility: { role: false } }}
      />,
    )
    expect(cell('p1', 'age')).toHaveFocus()
  })

  it('does not steal focus when focus is outside the grid', () => {
    const { rerender } = render(
      <>
        <button>out</button>
        <DataGrid label="K" columns={columns} rows={people} />
      </>,
    )
    screen.getByText('out').focus()
    rerender(
      <>
        <button>out</button>
        <DataGrid label="K" columns={columns} rows={[people[0]]} />
      </>,
    )
    expect(screen.getByText('out')).toHaveFocus()
  })

  it('stops restoring focus after focus leaves the grid', async () => {
    vi.useFakeTimers()
    const { rerender } = render(
      <>
        <button>out</button>
        <DataGrid label="K" columns={columns} rows={people} />
      </>,
    )
    cell('p2', 'name').focus()
    act(() => screen.getByText('out').focus())
    act(() => vi.runAllTimers())
    rerender(
      <>
        <button>out</button>
        <DataGrid label="K" columns={columns} rows={[people[0]]} />
      </>,
    )
    expect(screen.getByText('out')).toHaveFocus()
    vi.useRealTimers()
  })

  it('skips empty marker rows when moving', async () => {
    const rows = [
      { id: 'a', data: { name: 'A' } },
      { id: 'e', kind: 'empty', data: null },
      { id: 'b', data: { name: 'B' } },
    ]
    render(<DataGrid label="K" columns={columns} rows={rows} />)
    cell('a', 'name').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(cell('b', 'name')).toHaveFocus()
  })
})

describe('DataGrid: virtualization', () => {
  const many = Array.from({ length: 500 }, (_, i) => ({
    id: `r${i}`,
    data: { name: `Row ${i}`, role: 'x', age: i },
  }))

  beforeEach(() => {
    // jsdom has no layout: give every element a 400 px height so the virtualizer
    // sees a viewport (10 rows of 40 px).
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
  })

  const bodyRows = () => document.querySelectorAll('tbody tr[data-row-id]')

  it('renders only a window of rows with logical row indexes and spacers', () => {
    render(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={{ threshold: 100 }}
      />,
    )
    expect(bodyRows().length).toBeGreaterThan(5)
    expect(bodyRows().length).toBeLessThan(40)
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '501')
    expect(bodyRows()[0]).toHaveAttribute('aria-rowindex', '2')
    const spacer = document.querySelector('tbody tr[aria-hidden="true"]')
    expect(spacer).not.toBeNull()
  })

  it('renders every row below the threshold, with it off, and by default for small sets', () => {
    const { rerender } = render(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={{ threshold: 1000 }}
      />,
    )
    expect(bodyRows()).toHaveLength(500)
    rerender(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={false}
      />,
    )
    expect(bodyRows()).toHaveLength(500)
    rerender(<DataGrid label="V" columns={columns} rows={many.slice(0, 50)} />)
    expect(bodyRows()).toHaveLength(50)
  })

  it('honours a custom row height', () => {
    render(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={{ threshold: 100, rowHeight: 20 }}
      />,
    )
    expect(bodyRows()[0]).toHaveStyle({ height: '20px' })
    expect(bodyRows().length).toBeGreaterThan(20)
  })

  it('keeps the focused row mounted and focuses off-screen rows from the keyboard', async () => {
    render(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={{ threshold: 100 }}
      />,
    )
    cell('r0', 'name').focus()
    await userEvent.keyboard('{Control>}{End}{/Control}')
    expect(cell('r499', 'age')).toHaveFocus()
    expect(cell('r499', 'age')).toHaveAttribute('aria-colindex', '3')
    await userEvent.keyboard('{Control>}{Home}{/Control}')
    expect(cell('__header__', 'name')).toHaveFocus()
  })

  it('keeps a focused off-screen row at its true position between spacers', async () => {
    render(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={{ threshold: 100 }}
      />,
    )
    cell('r0', 'name').focus()
    await userEvent.keyboard('{Control>}{End}{/Control}')
    const heights = [...document.querySelectorAll('tbody tr')].map((tr) =>
      tr.dataset.rowId ? 40 : Number.parseInt(tr.style.height, 10),
    )
    expect(heights.reduce((sum, h) => sum + h, 0)).toBe(500 * 40)
    expect(bodyRows()[bodyRows().length - 1].dataset.rowId).toBe('r499')
  })

  it('keeps expand and collapse working while virtualized', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      const rows = [
        { id: 'p', data: { name: 'P' }, expandable: true, expanded: open },
        ...(open ? many.slice(0, 200) : many.slice(0, 150)),
      ]
      return (
        <DataGrid
          label="V"
          columns={columns}
          rows={rows}
          onToggleExpanded={() => setOpen((v) => !v)}
          virtualization={{ threshold: 100 }}
        />
      )
    }
    render(<Harness />)
    expect(screen.getByRole('treegrid')).toHaveAttribute('aria-rowcount', '152')
    await userEvent.click(screen.getByRole('button', { name: 'Expand P' }))
    expect(screen.getByRole('treegrid')).toHaveAttribute('aria-rowcount', '202')
  })

  it('handles an empty dataset and a replaced dataset', () => {
    const { rerender } = render(
      <DataGrid
        label="V"
        columns={columns}
        rows={many}
        virtualization={{ threshold: 100 }}
      />,
    )
    rerender(
      <DataGrid
        label="V"
        columns={columns}
        rows={[]}
        virtualization={{ threshold: 100 }}
      />,
    )
    expect(screen.getByText('No items to display.')).toBeInTheDocument()
    rerender(
      <DataGrid
        label="V"
        columns={columns}
        rows={many.slice(0, 120).map((r) => ({ ...r, id: `n${r.id}` }))}
        virtualization={{ threshold: 100 }}
      />,
    )
    expect(bodyRows()[0].dataset.rowId).toBe('nr0')
  })
})

describe('DataGrid: row context menu', () => {
  const rows = [
    { id: 'g', kind: 'group', data: { label: 'Group' } },
    ...people,
    { id: 'e', kind: 'empty' },
  ]

  it('reports the row for an item or group, and leaves the browser menu alone otherwise', () => {
    const onRowContextMenu = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="People"
        columns={columns}
        rows={rows}
        onRowContextMenu={onRowContextMenu}
      />,
    )
    fireEvent.contextMenu(cell('p2', 'name'))
    expect(onRowContextMenu).toHaveBeenCalledTimes(1)
    const [row, event] = onRowContextMenu.mock.calls[0]
    expect(row.id).toBe('p2')
    expect(event.type).toBe('contextmenu')

    fireEvent.contextMenu(document.querySelector('tr[data-row-id="g"]'))
    expect(onRowContextMenu.mock.calls[1][0]).toMatchObject({
      id: 'g',
      kind: 'group',
    })

    // empty marker rows and header cells are not rows to act on
    fireEvent.contextMenu(document.querySelector('tr[data-row-id="e"]'))
    fireEvent.contextMenu(screen.getByRole('columnheader', { name: /Name/ }))
    expect(onRowContextMenu).toHaveBeenCalledTimes(2)

    // without a callback the browser's menu is not prevented
    rerender(<DataGrid label="People" columns={columns} rows={rows} />)
    const notPrevented = fireEvent.contextMenu(cell('p1', 'name'))
    expect(notPrevented).toBe(true)
  })

  it('lets the caller replace the browser menu', () => {
    render(
      <DataGrid
        label="People"
        columns={columns}
        rows={people}
        onRowContextMenu={(row, event) => event.preventDefault()}
      />,
    )
    expect(fireEvent.contextMenu(cell('p1', 'name'))).toBe(false)
  })
})
