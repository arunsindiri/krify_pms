import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DataGrid from '../DataGrid'

// dnd-kit is replaced by a minimal stand-in so the adapter's own logic (target
// detection, placement, auto-scroll, what it reports) can be tested without a
// browser. Real pointer dragging is covered by the Playwright tests.
const dnd = vi.hoisted(() => ({
  provider: null,
  position: { x: 0, y: 0 },
  source: null,
}))
vi.mock('@dnd-kit/react', () => ({
  DragDropProvider: (props) => {
    dnd.provider = props
    return props.children
  },
  DragOverlay: ({ children }) =>
    typeof children === 'function' && dnd.source ? children(dnd.source) : null,
  useDragDropManager: () => ({
    dragOperation: {
      position: {
        get current() {
          return dnd.position
        },
      },
    },
  }),
  useDraggable: () => ({ ref: () => {}, handleRef: () => {} }),
}))

const columns = [
  { id: 'name', header: 'Name', accessor: (d) => d.name },
  { id: 'age', header: 'Age', accessor: (d) => d.age },
]
const rows = [
  { id: 'a', data: { name: 'A' } },
  { id: 'b', data: { name: 'B' } },
  { id: 'c', data: { name: 'C' } },
]

let frames
let target // what document.elementFromPoint returns

const runFrame = () =>
  act(() => {
    const pending = frames
    frames = []
    pending.forEach(({ callback }) => callback())
  })

const startDrag = (type, id) => {
  dnd.source = { id: `${type === 'row' ? 'row' : 'col'}:${id}`, type }
  act(() => dnd.provider.onDragStart({ operation: { source: dnd.source } }))
}
const endDrag = (canceled = false) =>
  act(() =>
    dnd.provider.onDragEnd({ operation: { source: dnd.source }, canceled }),
  )

function rect(top, height) {
  return { top, height, left: 0, width: 100, bottom: top + height, right: 100 }
}

beforeEach(() => {
  frames = []
  let nextId = 0
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    nextId += 1
    frames.push({ id: nextId, callback })
    return nextId
  })
  vi.stubGlobal('cancelAnimationFrame', (id) => {
    frames = frames.filter((frame) => frame.id !== id)
  })
  document.elementFromPoint = () => target
})
afterEach(() => {
  delete document.elementFromPoint
  dnd.source = null
})

const rowEl = (id) => document.querySelector(`tr[data-row-id="${id}"]`)

describe('GridDndProvider: rows', () => {
  it('reports a drop on the row under the pointer, with a placement from its half', () => {
    const onRowMove = vi.fn()
    render(
      <DataGrid
        label="D"
        columns={columns}
        rows={rows}
        onRowMove={onRowMove}
      />,
    )
    vi.spyOn(rowEl('c'), 'getBoundingClientRect').mockReturnValue(rect(100, 40))
    target = rowEl('c').querySelector('td')
    startDrag('row', 'a')

    dnd.position = { x: 10, y: 105 } // upper half
    runFrame()
    expect(rowEl('c').className).toMatch(/inset_0_2px/)
    endDrag()
    expect(onRowMove).toHaveBeenLastCalledWith({
      rowId: 'a',
      targetId: 'c',
      placement: 'before',
    })

    startDrag('row', 'a')
    dnd.position = { x: 10, y: 130 } // lower half
    runFrame()
    expect(rowEl('c').className).toMatch(/inset_0_-2px/)
    endDrag()
    expect(onRowMove).toHaveBeenLastCalledWith({
      rowId: 'a',
      targetId: 'c',
      placement: 'after',
    })
  })

  it('reports nothing when canceled, over nothing, over itself, or over the header', () => {
    const onRowMove = vi.fn()
    render(
      <DataGrid
        label="D"
        columns={columns}
        rows={rows}
        onRowMove={onRowMove}
      />,
    )
    const header = document.querySelector('th')
    for (const hit of [
      null,
      rowEl('a').querySelector('td'),
      header,
      document.body,
    ]) {
      target = hit
      startDrag('row', 'a')
      dnd.position = { x: 1, y: 1 }
      runFrame()
      endDrag()
    }
    target = rowEl('c').querySelector('td')
    startDrag('row', 'a')
    runFrame()
    endDrag(true) // canceled
    expect(onRowMove).not.toHaveBeenCalled()
  })

  it('marks an invalid drop target and still reports the drop for the caller to reject', () => {
    const onRowMove = vi.fn()
    const canDropRow = vi.fn(() => false)
    render(
      <DataGrid
        label="D"
        columns={columns}
        rows={rows}
        onRowMove={onRowMove}
        canDropRow={canDropRow}
      />,
    )
    target = rowEl('b').querySelector('td')
    vi.spyOn(rowEl('b'), 'getBoundingClientRect').mockReturnValue(rect(0, 40))
    startDrag('row', 'a')
    dnd.position = { x: 5, y: 5 }
    runFrame()
    expect(rowEl('b').className).toMatch(/bg-danger-subtle/)
    expect(canDropRow).toHaveBeenCalledWith({
      rowId: 'a',
      targetId: 'b',
      placement: 'before',
    })
    runFrame() // same target and placement: not validated again
    expect(canDropRow).toHaveBeenCalledTimes(1)
    endDrag()
    expect(onRowMove).toHaveBeenCalledTimes(1)
  })

  it('scrolls the grid near its edges while dragging, then stops', () => {
    render(
      <DataGrid label="D" columns={columns} rows={rows} onRowMove={() => {}} />,
    )
    const scroller = screen.getByRole('grid').parentElement
    vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      bottom: 600,
      left: 0,
      right: 400,
      height: 600,
      width: 400,
    })
    target = null
    startDrag('row', 'a')
    dnd.position = { x: 10, y: 595 }
    runFrame()
    expect(scroller.scrollTop).toBeGreaterThan(0)
    const after = scroller.scrollTop
    endDrag()
    runFrame()
    expect(scroller.scrollTop).toBe(after)
  })

  it('shows the dragged row in the overlay', () => {
    render(
      <DataGrid label="D" columns={columns} rows={rows} onRowMove={() => {}} />,
    )
    startDrag('row', 'b')
    expect(screen.getAllByText('B').length).toBeGreaterThan(1)
  })

  it('drops onto an empty marker row (a group target for the caller)', () => {
    const onRowMove = vi.fn()
    const withEmpty = [...rows, { id: 'empty:g', kind: 'empty', data: null }]
    render(
      <DataGrid
        label="D"
        columns={columns}
        rows={withEmpty}
        onRowMove={onRowMove}
      />,
    )
    target = rowEl('empty:g').querySelector('td')
    vi.spyOn(rowEl('empty:g'), 'getBoundingClientRect').mockReturnValue(
      rect(0, 40),
    )
    startDrag('row', 'a')
    dnd.position = { x: 5, y: 30 }
    runFrame()
    endDrag()
    expect(onRowMove).toHaveBeenCalledWith({
      rowId: 'a',
      targetId: 'empty:g',
      placement: 'after',
    })
  })
})

describe('GridDndProvider: columns', () => {
  it('reorders a column dropped on another header and ignores pinned targets', () => {
    const onColumnStateChange = vi.fn()
    const { rerender } = render(
      <DataGrid
        label="D"
        columns={columns}
        rows={rows}
        onColumnStateChange={onColumnStateChange}
      />,
    )
    const age = document.querySelector('th[data-col-id="age"]')
    vi.spyOn(age, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      width: 100,
      top: 0,
      height: 40,
      bottom: 40,
      right: 200,
    })
    target = age
    startDrag('column', 'name')
    dnd.position = { x: 190, y: 10 } // right half of "age"
    runFrame()
    expect(age.className).toMatch(/inset_-2px|inset_0_-2px/)
    endDrag()
    expect(onColumnStateChange).toHaveBeenLastCalledWith({
      order: ['age', 'name'],
    })

    rerender(
      <DataGrid
        label="D"
        columns={columns}
        rows={rows}
        columnState={{ pinned: ['age'] }}
        onColumnStateChange={onColumnStateChange}
      />,
    )
    onColumnStateChange.mockClear()
    const pinned = document.querySelector('th[data-col-id="age"]')
    vi.spyOn(pinned, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 100,
      top: 0,
      height: 40,
      bottom: 40,
      right: 100,
    })
    target = pinned
    startDrag('column', 'name')
    dnd.position = { x: 10, y: 10 }
    runFrame()
    expect(pinned.className).toMatch(/bg-danger-subtle/)
    endDrag()
    expect(onColumnStateChange).not.toHaveBeenCalled()
  })

  it('scrolls horizontally while a column is dragged near the edge', () => {
    render(
      <DataGrid
        label="D"
        columns={columns}
        rows={rows}
        onColumnStateChange={() => {}}
      />,
    )
    const scroller = screen.getByRole('grid').parentElement
    vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      bottom: 600,
      left: 0,
      right: 400,
      height: 600,
      width: 400,
    })
    target = null
    startDrag('column', 'name')
    dnd.position = { x: 395, y: 20 }
    runFrame()
    expect(scroller.scrollLeft).toBeGreaterThan(0)
    expect(screen.getAllByText('Name').length).toBeGreaterThan(1)
    endDrag()
  })
})
