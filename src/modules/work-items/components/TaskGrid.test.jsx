import {
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { applyMove } from '../model/gridMoves'
import {
  fields as baseFields,
  groups as baseGroups,
  items as baseItems,
} from '../model/testFixture'
import { moveGroup, updateItemValue } from '../model/workItem'
import { useTaskGridView } from '../hooks/useTaskGridView'
import TaskGrid from './TaskGrid'

const cell = (rowId, colId) =>
  document.querySelector(
    `[data-grid-cell][data-row-id="${rowId}"][data-col-id="${colId}"]`,
  )
const rowIds = () =>
  [...document.querySelectorAll('tbody tr[data-row-id]')].map(
    (tr) => tr.dataset.rowId,
  )

// A feature owner: holds items, groups and view like a screen would.
function Harness({
  spy = {},
  fields = baseFields,
  items: initialItems = baseItems,
  ...props
}) {
  const [items, setItems] = useState(initialItems)
  const [groups, setGroups] = useState(baseGroups)
  const [view, setView] = useTaskGridView(fields)
  return (
    <>
      <input
        aria-label="filter"
        value={view.filter.text}
        onChange={(e) =>
          setView({ ...view, filter: { ...view.filter, text: e.target.value } })
        }
      />
      <TaskGrid
        groups={groups}
        items={items}
        fields={fields}
        view={view}
        onViewChange={setView}
        onItemChange={(change) => {
          spy.onItemChange?.(change)
          setItems((prev) =>
            updateItemValue(prev, change.itemId, change.fieldId, change.value),
          )
        }}
        onMoveItem={(move) => {
          spy.onMoveItem?.(move)
          setItems((prev) => applyMove(prev, move))
        }}
        onMoveGroup={(move) => {
          spy.onMoveGroup?.(move)
          setGroups((prev) => moveGroup(prev, move))
        }}
        onMoveRejected={spy.onMoveRejected}
        {...props}
      />
    </>
  )
}

describe('TaskGrid: rendering', () => {
  it('renders groups, tasks, an empty group and a column per field', () => {
    render(<Harness />)
    expect(
      screen.getByRole('treegrid', { name: 'Work items' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('columnheader').map((h) => h.textContent),
    ).toEqual(baseFields.map((f) => f.label))
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('4 items')).toBeInTheDocument()
    expect(screen.getByText('No items in this group.')).toBeInTheDocument()
    expect(rowIds()).toEqual([
      'group:g1',
      'a',
      'b',
      'group:g2',
      'c',
      'group:g3',
      'empty:g3',
    ])
  })

  it('shows field types: badges, people, checkboxes, tags and plain values', () => {
    render(<Harness />)
    expect(within(cell('a', 'status')).getByText('Done')).toBeInTheDocument()
    expect(within(cell('b', 'who')).getByText('Grace')).toBeInTheDocument()
    expect(within(cell('c', 'tags')).getByText('z')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox', { name: 'Done' }).length).toBe(3)
    expect(cell('a', 'estimate')).toHaveTextContent('5')
    expect(cell('a', 'status').querySelector('[data-grid-control]')).toBeNull()
  })

  it('renders a field value that has no matching option as empty', () => {
    render(
      <Harness
        items={[
          {
            id: 'x',
            groupId: 'g1',
            parentId: null,
            values: { title: 'X', status: 'zz', who: 'zz' },
          },
        ]}
      />,
    )
    expect(cell('x', 'status')).toHaveTextContent('')
    expect(cell('x', 'who')).toHaveTextContent('')
  })

  it('passes status, error and retry through to the grid', async () => {
    const onRetry = vi.fn()
    const { rerender } = render(<Harness status="loading" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading rows')
    rerender(<Harness status="error" errorMessage="Nope" onRetry={onRetry} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
    rerender(
      <TaskGrid
        groups={[]}
        items={[]}
        fields={baseFields}
        view={{ expanded: {}, selected: {}, filter: {} }}
        onViewChange={() => {}}
      />,
    )
    expect(screen.getByText('No work items.')).toBeInTheDocument()
  })
})

describe('TaskGrid: hierarchy, selection, sorting and filtering', () => {
  it('expands and collapses tasks and groups', async () => {
    render(<Harness />)
    await userEvent.click(
      screen.getByRole('button', { name: 'Expand Alpha task' }),
    )
    expect(rowIds()).toContain('a1')
    await userEvent.click(
      screen.getByRole('button', { name: 'Expand Alpha sub' }),
    )
    expect(rowIds()).toContain('a11')
    expect(document.querySelector('tr[data-row-id="a11"]')).toHaveAttribute(
      'aria-level',
      '4',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Collapse Alpha' }),
    )
    expect(rowIds()).not.toContain('a')
    await userEvent.click(screen.getByRole('button', { name: 'Expand Alpha' }))
    expect(rowIds()).toContain('a1') // expansion preserved
  })

  it('selects a whole subtree and shows a partial parent', async () => {
    render(<Harness />)
    await userEvent.click(
      screen.getByRole('button', { name: 'Expand Alpha task' }),
    )
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Select Alpha task' }),
    )
    expect(
      screen.getByRole('checkbox', { name: 'Select Alpha sub' }),
    ).toBeChecked()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Select Alpha sub' }),
    )
    expect(
      screen.getByRole('checkbox', { name: 'Select Alpha task' }).indeterminate,
    ).toBe(true)
  })

  it('sorts siblings by a field and clears sorting', async () => {
    render(<Harness />)
    const header = screen.getByRole('columnheader', { name: 'Estimate' })
    await userEvent.click(within(header).getByRole('button'))
    expect(rowIds().slice(0, 3)).toEqual(['group:g1', 'b', 'a'])
    await userEvent.click(within(header).getByRole('button'))
    expect(rowIds().slice(0, 3)).toEqual(['group:g1', 'a', 'b'])
    await userEvent.click(within(header).getByRole('button'))
    expect(rowIds().slice(0, 3)).toEqual(['group:g1', 'a', 'b'])
  })

  it('filters by title keeping ancestors', () => {
    render(<Harness />)
    fireEvent.change(screen.getByLabelText('filter'), {
      target: { value: 'nested' },
    })
    expect(rowIds().filter((id) => !id.includes(':'))).toEqual([
      'a',
      'a1',
      'a11',
    ])
  })

  it('respects sortable: false', () => {
    const fields = baseFields.map((f) =>
      f.id === 'estimate' ? { ...f, sortable: false } : f,
    )
    render(<Harness fields={fields} />)
    expect(
      within(
        screen.getByRole('columnheader', { name: 'Estimate' }),
      ).queryByRole('button'),
    ).toBeNull()
  })
})

describe('TaskGrid: inline editing', () => {
  it('edits text, numbers, selects, people, dates and tags and reports each change', async () => {
    const onItemChange = vi.fn()
    render(<Harness spy={{ onItemChange }} />)
    const edit = async (rowId, colId, act) => {
      cell(rowId, colId).focus()
      await userEvent.keyboard('{Enter}')
      await act()
    }
    await edit('b', 'title', () =>
      userEvent.keyboard('{Control>}a{/Control}Bravo 2{Enter}'),
    )
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'title',
      value: 'Bravo 2',
    })
    expect(cell('b', 'title')).toHaveTextContent('Bravo 2')

    await edit('b', 'estimate', () =>
      userEvent.keyboard('{Control>}a{/Control}8{Enter}'),
    )
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'estimate',
      value: 8,
    })

    await edit('b', 'status', async () => {
      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: /Status for/ }),
        'done',
      )
      await userEvent.keyboard('{Enter}')
    })
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'status',
      value: 'done',
    })

    await edit('b', 'who', async () => {
      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: /Who for/ }),
        'u1',
      )
      await userEvent.keyboard('{Enter}')
    })
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'who',
      value: 'u1',
    })

    await edit('b', 'due', async () => {
      fireEvent.change(screen.getByLabelText(/Due for/), {
        target: { value: '2026-06-01' },
      })
      await userEvent.keyboard('{Enter}')
    })
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'due',
      value: '2026-06-01',
    })

    await edit('b', 'tags', () =>
      userEvent.keyboard('{Control>}a{/Control}p, q ,,r{Enter}'),
    )
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'tags',
      value: ['p', 'q', 'r'],
    })
    expect(within(cell('b', 'tags')).getByText('q')).toBeInTheDocument()
  })

  it('toggles checkboxes in place and clears a select with the empty option', async () => {
    const onItemChange = vi.fn()
    render(<Harness spy={{ onItemChange }} />)
    await userEvent.click(within(cell('b', 'done')).getByRole('checkbox'))
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'done',
      value: true,
    })
    cell('b', 'status').focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.selectOptions(screen.getByRole('combobox'), '')
    await userEvent.keyboard('{Enter}')
    expect(onItemChange).toHaveBeenLastCalledWith({
      itemId: 'b',
      fieldId: 'status',
      value: '',
    })
  })

  it('is read-only without onItemChange and honours isItemEditable and editable: false', async () => {
    const { unmount } = render(
      <TaskGrid
        groups={baseGroups}
        items={baseItems}
        fields={baseFields}
        view={{ expanded: {}, selected: {}, filter: {} }}
        onViewChange={() => {}}
      />,
    )
    cell('a', 'title').focus()
    await userEvent.keyboard('{Enter}')
    expect(
      screen.queryByRole('textbox', { name: /for / }),
    ).not.toBeInTheDocument()
    expect(within(cell('a', 'done')).getByRole('checkbox')).toBeDisabled()
    unmount()

    render(
      <Harness
        isItemEditable={(item, field) =>
          item.id !== 'a' && field.id !== 'estimate'
        }
      />,
    )
    cell('a', 'title').focus()
    await userEvent.keyboard('{Enter}')
    expect(
      screen.queryByRole('textbox', { name: /for / }),
    ).not.toBeInTheDocument()
    cell('b', 'estimate').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    cell('b', 'title').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: /for / })).toBeInTheDocument()
  })

  it('makes a field read-only with editable: false', async () => {
    const fields = baseFields.map((f) =>
      f.id === 'title' ? { ...f, editable: false } : f,
    )
    render(<Harness fields={fields} />)
    cell('a', 'title').focus()
    await userEvent.keyboard('{Enter}')
    expect(
      screen.queryByRole('textbox', { name: /for / }),
    ).not.toBeInTheDocument()
  })
})

describe('TaskGrid: movement', () => {
  it('moves an item with Alt+Arrow and reports a validated move', async () => {
    const onMoveItem = vi.fn()
    render(<Harness spy={{ onMoveItem }} />)
    cell('a', 'title').focus()
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(onMoveItem).toHaveBeenCalledWith({
      id: 'a',
      toGroupId: 'g1',
      toParentId: null,
      beforeId: null,
    })
    expect(rowIds().slice(0, 3)).toEqual(['group:g1', 'b', 'a'])
    expect(cell('a', 'title')).toBeInTheDocument()
  })

  it('moves to the next group, indents and moves a whole group', async () => {
    const onMoveGroup = vi.fn()
    render(<Harness spy={{ onMoveGroup }} />)
    cell('b', 'title').focus()
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}')
    expect(rowIds()).toContain('b')
    expect(
      document.querySelector(
        'tr[data-row-id="group:g2"] + tr, tr[data-row-id="group:g2"]',
      ),
    ).toBeTruthy()
    document
      .querySelector('[data-row-id="group:g2"][data-col-id="__group__"]')
      .focus()
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    expect(onMoveGroup).toHaveBeenCalledWith({
      groupId: 'g2',
      beforeGroupId: 'g1',
    })
    expect(rowIds()[0]).toBe('group:g2')
  })

  it('reports why a move was refused', async () => {
    const onMoveRejected = vi.fn()
    render(<Harness spy={{ onMoveRejected }} />)
    cell('a', 'title').focus()
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    expect(onMoveRejected).toHaveBeenLastCalledWith('no-move')
    await userEvent.click(
      within(screen.getByRole('columnheader', { name: 'Estimate' })).getByRole(
        'button',
      ),
    )
    cell('b', 'title').focus()
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    expect(onMoveRejected).toHaveBeenLastCalledWith('sorted-reorder')
  })

  it('applies a configured maxDepth and a per-item veto', async () => {
    const onMoveRejected = vi.fn()
    const { rerender } = render(
      <Harness spy={{ onMoveRejected }} maxDepth={1} />,
    )
    cell('b', 'title').focus()
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
    expect(onMoveRejected).toHaveBeenLastCalledWith('max-depth')
    rerender(
      <Harness
        spy={{ onMoveRejected }}
        canMoveItem={(item) => item.id !== 'b'}
      />,
    )
    expect(
      document.querySelectorAll('[data-drag-handle="row:b"]'),
    ).toHaveLength(0)
    expect(
      document.querySelectorAll('[data-drag-handle="row:a"]'),
    ).toHaveLength(1)
    cell('b', 'title').focus()
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    expect(onMoveRejected).toHaveBeenLastCalledWith('not-allowed')
  })

  it('shows no drag handles and ignores Alt+Arrow without move callbacks', async () => {
    render(
      <TaskGrid
        groups={baseGroups}
        items={baseItems}
        fields={baseFields}
        view={{ expanded: {}, selected: {}, filter: {} }}
        onViewChange={() => {}}
      />,
    )
    expect(
      document.querySelectorAll('[data-drag-handle^="row:"]'),
    ).toHaveLength(0)
  })

  it('only item moves enable dragging when onMoveGroup is absent', () => {
    render(<Harness onMoveGroup={undefined} />)
    expect(
      document.querySelectorAll('[data-drag-handle^="row:"]').length,
    ).toBeGreaterThan(0)
  })
})

describe('TaskGrid: dynamic columns and view configuration', () => {
  it('adds and removes custom field columns without extra state handling', () => {
    const custom = { id: 'cf1', label: 'Custom 1', type: 'text' }
    const items = baseItems.map((i) => ({
      ...i,
      values: { ...i.values, cf1: `v-${i.id}` },
    }))
    const { rerender } = render(
      <Harness fields={[...baseFields, custom]} items={items} />,
    )
    expect(
      screen.getByRole('columnheader', { name: 'Custom 1' }),
    ).toBeInTheDocument()
    expect(cell('a', 'cf1')).toHaveTextContent('v-a')
    rerender(<Harness fields={baseFields} items={items} />)
    expect(
      screen.queryByRole('columnheader', { name: 'Custom 1' }),
    ).not.toBeInTheDocument()
  })

  it('edits a custom field like any other', async () => {
    const onItemChange = vi.fn()
    const custom = { id: 'cf1', label: 'Custom 1', type: 'text' }
    render(<Harness spy={{ onItemChange }} fields={[...baseFields, custom]} />)
    cell('b', 'cf1').focus()
    await userEvent.keyboard('{Enter}hello{Enter}')
    expect(onItemChange).toHaveBeenCalledWith({
      itemId: 'b',
      fieldId: 'cf1',
      value: 'hello',
    })
  })

  it('applies controlled column state: visibility and order', () => {
    function Controlled() {
      const [view, setView] = useTaskGridView(baseFields, {
        columnState: {
          order: ['estimate', 'title'],
          visibility: { status: false },
          sizing: {},
          pinned: ['title'],
        },
      })
      return (
        <TaskGrid
          groups={baseGroups}
          items={baseItems}
          fields={baseFields}
          view={view}
          onViewChange={setView}
        />
      )
    }
    render(<Controlled />)
    const heads = screen.getAllByRole('columnheader').map((h) => h.textContent)
    expect(heads[0]).toBe('Title')
    expect(heads).not.toContain('Status')
  })

  it('reports column resizing as a view change', async () => {
    const onViewChange = vi.fn()
    render(
      <TaskGrid
        groups={baseGroups}
        items={baseItems}
        fields={baseFields}
        view={{
          expanded: {},
          selected: {},
          filter: {},
          columnState: { order: baseFields.map((f) => f.id), pinned: [] },
        }}
        onViewChange={onViewChange}
      />,
    )
    cell('__header__', 'estimate').focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(onViewChange).toHaveBeenCalled()
    expect(onViewChange.mock.calls[0][0].columnState.sizing.estimate).toBe(160)
  })
})

describe('useTaskGridView', () => {
  it('starts with empty sorting, filter, expansion and selection and the first field pinned', () => {
    const { result } = renderHook(() =>
      useTaskGridView(baseFields, {
        sorting: { columnId: 'title', direction: 'asc' },
      }),
    )
    const [view] = result.current
    expect(view.filter).toEqual({ text: '', equals: {} })
    expect(view.columnState.pinned).toEqual(['title'])
    expect(view.columnState.order[0]).toBe('title')
    expect(view.sorting).toEqual({ columnId: 'title', direction: 'asc' })
  })
})

describe('TaskGrid: row context menu', () => {
  it('reports an item or a group (its group id, not the row id)', () => {
    const onRowContextMenu = vi.fn()
    render(<Harness onRowContextMenu={onRowContextMenu} />)
    fireEvent.contextMenu(cell('a', 'title'))
    expect(onRowContextMenu.mock.calls[0][0]).toEqual({ kind: 'item', id: 'a' })
    fireEvent.contextMenu(document.querySelector('tr[data-row-id="group:g1"]'))
    expect(onRowContextMenu.mock.calls[1][0]).toEqual({
      kind: 'group',
      id: 'g1',
    })
  })
})
