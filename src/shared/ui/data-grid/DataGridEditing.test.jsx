import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import DataGrid from './DataGrid'
import { DateEditor, NumberEditor, SelectEditor, TextEditor } from './editors'

const columns = [
  {
    id: 'name',
    header: 'Name',
    accessor: (d) => d.name,
    editor: (ctx) => <TextEditor {...ctx} />,
  },
  {
    id: 'age',
    header: 'Age',
    accessor: (d) => d.age,
    editor: (ctx) => <NumberEditor {...ctx} />,
  },
  {
    id: 'born',
    header: 'Born',
    accessor: (d) => d.born,
    editor: (ctx) => <DateEditor {...ctx} />,
  },
  {
    id: 'role',
    header: 'Role',
    accessor: (d) => d.role,
    editor: (ctx) => (
      <SelectEditor
        {...ctx}
        options={[
          { value: 'a', label: 'Admin' },
          { value: 'e', label: 'Editor' },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', accessor: (d) => d.note },
]
const rows = [
  {
    id: 'r1',
    data: { name: 'Ada', age: 36, born: '1990-01-02', role: 'a', note: 'x' },
  },
  {
    id: 'r2',
    data: { name: 'Grace', age: 45, born: '1980-03-04', role: 'e', note: 'y' },
  },
]
const cell = (rowId, colId) =>
  document.querySelector(
    `[data-grid-cell][data-row-id="${rowId}"][data-col-id="${colId}"]`,
  )

const setup = (props = {}) => {
  const onCellCommit = vi.fn()
  render(
    <DataGrid
      label="E"
      columns={columns}
      rows={rows}
      onCellCommit={onCellCommit}
      {...props}
    />,
  )
  return onCellCommit
}

describe('DataGrid: inline editing', () => {
  it('edits with Enter, commits a changed value, and returns focus to the cell', async () => {
    const onCellCommit = setup()
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    const input = screen.getByRole('textbox', { name: 'Name for Ada' })
    expect(input).toHaveFocus()
    await userEvent.keyboard('Zed{Enter}')
    expect(onCellCommit).toHaveBeenCalledTimes(1)
    expect(onCellCommit).toHaveBeenCalledWith({
      rowId: 'r1',
      columnId: 'name',
      value: 'Zed',
    })
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(cell('r1', 'name')).toHaveFocus()
  })

  it('also starts with F2 and with a double click', async () => {
    setup()
    cell('r1', 'name').focus()
    await userEvent.keyboard('{F2}')
    expect(
      screen.getByRole('textbox', { name: 'Name for Ada' }),
    ).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.dblClick(cell('r2', 'name'))
    expect(
      screen.getByRole('textbox', { name: 'Name for Grace' }),
    ).toBeInTheDocument()
  })

  it('cancels with Escape without calling back and restores focus', async () => {
    const onCellCommit = setup()
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}x{Escape}')
    expect(onCellCommit).not.toHaveBeenCalled()
    expect(cell('r1', 'name')).toHaveFocus()
  })

  it('does not call back when the value is unchanged', async () => {
    const onCellCommit = setup()
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}{Enter}')
    expect(onCellCommit).not.toHaveBeenCalled()
  })

  it('commits on blur, once', async () => {
    const onCellCommit = setup()
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    const input = screen.getByRole('textbox')
    await userEvent.type(input, 'Zed')
    fireEvent.blur(input)
    fireEvent.blur(input) // a second blur on the detached input must not commit again
    expect(onCellCommit).toHaveBeenCalledTimes(1)
  })

  it('edits numbers (and empty becomes null), dates and select options', async () => {
    const onCellCommit = setup()
    cell('r1', 'age').focus()
    await userEvent.keyboard('{Enter}{Control>}a{/Control}52{Enter}')
    expect(onCellCommit).toHaveBeenLastCalledWith({
      rowId: 'r1',
      columnId: 'age',
      value: 52,
    })
    cell('r1', 'age').focus()
    await userEvent.keyboard('{Enter}{Control>}a{/Control}{Backspace}{Enter}')
    expect(onCellCommit).toHaveBeenLastCalledWith({
      rowId: 'r1',
      columnId: 'age',
      value: null,
    })
    cell('r1', 'born').focus()
    await userEvent.keyboard('{Enter}')
    fireEvent.change(screen.getByLabelText('Born for Ada'), {
      target: { value: '2001-05-06' },
    })
    await userEvent.keyboard('{Enter}')
    expect(onCellCommit).toHaveBeenLastCalledWith({
      rowId: 'r1',
      columnId: 'born',
      value: '2001-05-06',
    })
    cell('r1', 'role').focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Role for Ada' }),
      'e',
    )
    await userEvent.keyboard('{Enter}')
    expect(onCellCommit).toHaveBeenLastCalledWith({
      rowId: 'r1',
      columnId: 'role',
      value: 'e',
    })
  })

  it('does not edit without a callback, on columns without an editor, or when vetoed', async () => {
    const { unmount } = render(
      <DataGrid label="E" columns={columns} rows={rows} />,
    )
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    unmount()
    setup()
    cell('r1', 'note').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await userEvent.dblClick(cell('r1', 'note'))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('honours isCellEditable per cell', async () => {
    setup({ isCellEditable: (row) => row.id !== 'r1' })
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await userEvent.dblClick(cell('r1', 'name'))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    cell('r2', 'name').focus()
    await userEvent.keyboard('{Enter}')
    expect(
      screen.getByRole('textbox', { name: 'Name for Grace' }),
    ).toBeInTheDocument()
  })

  it('never edits group rows', async () => {
    setup({ rows: [{ id: 'g', kind: 'group', data: { label: 'G' } }, ...rows] })
    document.querySelector('[data-row-id="g"][data-col-id="__group__"]').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('drops the editor when the edited row disappears', async () => {
    const onCellCommit = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="E"
        columns={columns}
        rows={rows}
        onCellCommit={onCellCommit}
      />,
    )
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}')
    rerender(
      <DataGrid
        label="E"
        columns={columns}
        rows={rows.slice(1)}
        onCellCommit={onCellCommit}
      />,
    )
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('ignores a cancel when nothing is being edited', async () => {
    setup()
    cell('r1', 'name').focus()
    await userEvent.keyboard('{Enter}{Escape}{Escape}')
    expect(cell('r1', 'name')).toHaveFocus()
  })
})

describe('DataGrid: every editor cancels and commits on blur', () => {
  it.each([['age'], ['born'], ['role']])('%s editor', async (colId) => {
    const onCellCommit = setup()
    cell('r1', colId).focus()
    await userEvent.keyboard('{Enter}{Escape}')
    expect(onCellCommit).not.toHaveBeenCalled()
    cell('r1', colId).focus()
    await userEvent.keyboard('{Enter}')
    const editor = document.querySelector(
      'td[data-col-id="' +
        colId +
        '"] input, td[data-col-id="' +
        colId +
        '"] select',
    )
    if (colId === 'role') fireEvent.change(editor, { target: { value: 'e' } })
    if (colId === 'age') fireEvent.change(editor, { target: { value: '99' } })
    if (colId === 'born')
      fireEvent.change(editor, { target: { value: '2000-01-01' } })
    fireEvent.blur(editor)
    expect(onCellCommit).toHaveBeenCalledTimes(1)
  })
})

describe('DataGrid: keyboard move intents and drag handles', () => {
  const tree = [
    { id: 'g', kind: 'group', data: { label: 'G' } },
    { id: 'a', data: { name: 'A' } },
    { id: 'b', data: { name: 'B' }, draggable: false },
    { id: 'e', kind: 'empty', data: null },
  ]

  it('reports Alt+Arrow intents for body cells, not groups', async () => {
    const onRowMove = vi.fn()
    render(
      <DataGrid
        label="M"
        columns={columns}
        rows={tree}
        onRowMove={onRowMove}
      />,
    )
    cell('a', 'name').focus()
    await userEvent.keyboard(
      '{Alt>}{ArrowUp}{ArrowDown}{ArrowRight}{ArrowLeft}{/Alt}',
    )
    expect(onRowMove.mock.calls.map((c) => c[0].intent)).toEqual([
      'up',
      'down',
      'deeper',
      'shallower',
    ])
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowUp}{ArrowDown}{/Shift}{/Alt}')
    expect(onRowMove.mock.calls.slice(4).map((c) => c[0].intent)).toEqual([
      'previous-container',
      'next-container',
    ])
    expect(onRowMove).toHaveBeenLastCalledWith({
      rowId: 'a',
      intent: 'next-container',
    })
  })

  it('lets a group row ask to move up and down', async () => {
    const onRowMove = vi.fn()
    render(
      <DataGrid
        label="M"
        columns={columns}
        rows={tree}
        onRowMove={onRowMove}
      />,
    )
    document.querySelector('[data-row-id="g"][data-col-id="__group__"]').focus()
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(onRowMove).toHaveBeenCalledWith({ rowId: 'g', intent: 'down' })
  })

  it('moves focus normally when Alt+Arrow is not wired, and ignores unknown Alt keys', async () => {
    const onRowMove = vi.fn()
    const { unmount } = render(
      <DataGrid label="M" columns={columns} rows={tree} />,
    )
    cell('a', 'name').focus()
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(cell('b', 'name')).toHaveFocus()
    unmount()
    render(
      <DataGrid
        label="M"
        columns={columns}
        rows={tree}
        onRowMove={onRowMove}
      />,
    )
    cell('a', 'name').focus()
    await userEvent.keyboard('{Alt>}x{/Alt}')
    expect(onRowMove).not.toHaveBeenCalled()
  })

  it('shows a drag handle per movable row, none for empty rows or draggable: false', () => {
    render(
      <DataGrid label="M" columns={columns} rows={tree} onRowMove={() => {}} />,
    )
    const handles = [...document.querySelectorAll('[data-drag-handle]')].map(
      (h) => h.dataset.dragHandle,
    )
    expect(handles).toContain('row:g')
    expect(handles).toContain('row:a')
    expect(handles).not.toContain('row:b')
    expect(handles).not.toContain('row:e')
  })

  it('shows column handles only with onColumnStateChange, not for pinned columns', () => {
    const { rerender } = render(
      <DataGrid label="M" columns={columns} rows={rows} />,
    )
    expect(document.querySelectorAll('[data-drag-handle]')).toHaveLength(0)
    rerender(
      <DataGrid
        label="M"
        columns={columns}
        rows={rows}
        columnState={{ pinned: ['name'] }}
        onColumnStateChange={() => {}}
      />,
    )
    const handles = [...document.querySelectorAll('[data-drag-handle]')].map(
      (h) => h.dataset.dragHandle,
    )
    expect(handles).toEqual(['col:age', 'col:born', 'col:role', 'col:note'])
    rerender(
      <DataGrid
        label="M"
        columns={columns}
        rows={rows}
        onColumnStateChange={() => {}}
        reorderColumns={false}
      />,
    )
    expect(document.querySelectorAll('[data-drag-handle]')).toHaveLength(0)
  })

  it('reorders columns with Alt+Shift+Arrow on a header cell', async () => {
    const onColumnStateChange = vi.fn()
    render(
      <DataGrid
        label="M"
        columns={columns}
        rows={rows}
        columnState={{ pinned: ['name'] }}
        onColumnStateChange={onColumnStateChange}
      />,
    )
    cell('__header__', 'age').focus()
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}')
    expect(onColumnStateChange).toHaveBeenLastCalledWith({
      pinned: ['name'],
      order: ['name', 'born', 'age', 'role', 'note'],
    })
    // controlled state did not change, so the left neighbour is still pinned
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}')
    expect(onColumnStateChange).toHaveBeenCalledTimes(1)
  })

  it('does not move pinned columns, past the ends, or without a callback', async () => {
    const onColumnStateChange = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="M"
        columns={columns}
        rows={rows}
        columnState={{ pinned: ['name'] }}
        onColumnStateChange={onColumnStateChange}
      />,
    )
    cell('__header__', 'name').focus()
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}')
    cell('__header__', 'age').focus()
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}') // target is pinned
    cell('__header__', 'note').focus()
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}') // past the end
    expect(onColumnStateChange).not.toHaveBeenCalled()
    rerender(<DataGrid label="M" columns={columns} rows={rows} />)
    cell('__header__', 'age').focus()
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}')
    expect(onColumnStateChange).not.toHaveBeenCalled()
  })
})
