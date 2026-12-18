// DEVELOPMENT-ONLY preview of the production components: the generic DataGrid
// (src/shared/ui/data-grid) and the work-items TaskGrid (src/modules/work-items)
// built on it. Synthetic fixtures only; it owns all the state, as a feature
// would, and simulates what a server would do (a move rejection with rollback)
// locally, without any API. Reachable at /__preview/data-grid only under
// `vite`; it is not part of the production build (checked by a test that runs
// a real production build).
import { useEffect, useMemo, useRef, useState } from 'react'
import './preview.css'
import {
  TaskGrid,
  applyMove,
  describeMoveRejection,
  moveGroup,
  updateItemValue,
  useTaskGridView,
} from '@/modules/work-items'
import Checkbox from '@/shared/ui/Checkbox'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import DataGrid from '@/shared/ui/data-grid/DataGrid'
import { useColumnState } from '@/shared/ui/data-grid/useColumnState'
import { generateWorkItems, STATUS_OPTIONS } from './fixtures'
import { FLAT_COLUMNS, buildFlatPeople, flatRows } from './previewRows'

const SCENARIOS = {
  flat: 'Simple flat table (DataGrid)',
  grouped: 'Grouped rows (TaskGrid)',
  hierarchical: 'Hierarchical rows: groups, tasks, subtasks (TaskGrid)',
}
const SIZES = [100, 300, 500, 1000, 5000, 10000]
const MAX_PLAIN_ITEMS = 1000 // rendering more rows without virtualization is unsafe
const ROLLBACK_DELAY_MS = 600

function FlatWorkspace({ status, virtualization }) {
  const people = useMemo(() => buildFlatPeople(12), [])
  const [sorting, setSorting] = useState(null)
  const [selected, setSelected] = useState({})
  const columnProps = useColumnState(FLAT_COLUMNS)
  const rows = useMemo(
    () =>
      flatRows(people, sorting).map((row) => ({
        ...row,
        selection: selected[row.id] ? 'all' : 'none',
      })),
    [people, sorting, selected],
  )
  return (
    <DataGrid
      label="Simple flat table"
      columns={FLAT_COLUMNS}
      rows={rows}
      status={status}
      errorMessage="The synthetic data could not be loaded (preview only)."
      onRetry={() => {}}
      columnState={columnProps.columnState}
      onColumnStateChange={columnProps.onColumnStateChange}
      sorting={sorting}
      onSortingChange={setSorting}
      onToggleSelected={(id) =>
        setSelected((previous) => ({ ...previous, [id]: !previous[id] }))
      }
      emptyMessage="No rows in this preview dataset."
      virtualization={virtualization}
      maxHeight="32rem"
    />
  )
}

function TaskWorkspace({
  scenario,
  itemCount,
  columnCount,
  status,
  virtualization,
  simulateRejection,
  maxDepth,
}) {
  const fixture = useMemo(
    () => generateWorkItems({ itemCount, columnCount }),
    [itemCount, columnCount],
  )
  const [items, setItems] = useState(() =>
    scenario === 'grouped'
      ? fixture.items.filter((item) => !item.parentId)
      : fixture.items,
  )
  const [groups, setGroups] = useState(fixture.groups)
  const [view, setView] = useTaskGridView(fixture.fields)
  const [message, setMessage] = useState('')
  const timers = useRef(new Set())
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  // A server would validate and could refuse; the preview simulates that with
  // a local rollback to a snapshot.
  const withRollback = (apply, snapshot, restore) => {
    apply()
    setMessage('Moved.')
    if (simulateRejection) {
      const timer = setTimeout(() => {
        timers.current.delete(timer)
        restore(snapshot)
        setMessage('Server rejected the move. Rolled back.')
      }, ROLLBACK_DELAY_MS)
      timers.current.add(timer)
    }
  }

  const setFilter = (patch) =>
    setView({ ...view, filter: { ...view.filter, ...patch } })
  const expandAll = (open) =>
    setView({
      ...view,
      expanded: Object.fromEntries([
        ...items.map((item) => [item.id, open]),
        ...groups.map((group) => [`group:${group.id}`, true]),
      ]),
    })
  const setVisible = (id, visible) =>
    setView({
      ...view,
      columnState: {
        ...view.columnState,
        visibility: { ...view.columnState.visibility, [id]: visible },
      },
    })
  const togglePinned = (id) => {
    const pinned = view.columnState.pinned
    setView({
      ...view,
      columnState: {
        ...view.columnState,
        pinned: pinned.includes(id)
          ? pinned.filter((p) => p !== id)
          : [...pinned, id],
      },
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <div className="w-56">
          <Input
            label="Filter title"
            value={view.filter.text}
            onChange={(e) => setFilter({ text: e.target.value })}
          />
        </div>
        <div className="w-40">
          <Select
            label="Status filter"
            value={view.filter.equals.status ?? ''}
            onChange={(e) => {
              const equals = { ...view.filter.equals }
              if (e.target.value) equals.status = e.target.value
              else delete equals.status
              setFilter({ equals })
            }}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <details className="relative">
          <summary className="cursor-pointer rounded-lg border border-border-control px-3 py-2">
            Columns
          </summary>
          <div className="absolute z-40 mt-1 max-h-72 w-64 overflow-auto rounded-lg border border-border bg-surface p-2 shadow-lg">
            {fixture.fields.map((field) => (
              <div
                key={field.id}
                className="flex items-center justify-between gap-2 py-0.5"
              >
                <Checkbox
                  label={field.label}
                  checked={view.columnState.visibility[field.id] !== false}
                  onChange={(e) => setVisible(field.id, e.target.checked)}
                />
                <button
                  type="button"
                  aria-pressed={view.columnState.pinned.includes(field.id)}
                  onClick={() => togglePinned(field.id)}
                  className="rounded border border-border px-1.5 text-xs"
                >
                  Pin {field.label}
                </button>
              </div>
            ))}
          </div>
        </details>
        <button
          type="button"
          onClick={() => expandAll(true)}
          className="rounded-lg border border-border-control px-3 py-2"
        >
          Expand all
        </button>
        <button
          type="button"
          onClick={() => expandAll(false)}
          className="rounded-lg border border-border-control px-3 py-2"
        >
          Collapse all
        </button>
        <p data-testid="stats" className="text-fg-muted">
          {Object.keys(view.selected).filter((k) => view.selected[k]).length}{' '}
          selected
        </p>
      </div>
      <p
        role="status"
        aria-live="polite"
        data-testid="message"
        className="min-h-5 text-sm text-fg-secondary"
      >
        {message}
      </p>
      <TaskGrid
        label={SCENARIOS[scenario]}
        groups={groups}
        items={items}
        fields={fixture.fields}
        view={view}
        onViewChange={setView}
        onItemChange={({ itemId, fieldId, value }) =>
          setItems((previous) =>
            updateItemValue(previous, itemId, fieldId, value),
          )
        }
        onMoveItem={(move) =>
          withRollback(
            () => setItems((previous) => applyMove(previous, move)),
            items,
            setItems,
          )
        }
        onMoveGroup={(move) =>
          withRollback(
            () => setGroups((previous) => moveGroup(previous, move)),
            groups,
            setGroups,
          )
        }
        onMoveRejected={(reason) => setMessage(describeMoveRejection(reason))}
        maxDepth={maxDepth}
        status={status}
        errorMessage="The synthetic data could not be loaded (preview only)."
        onRetry={() => {}}
        virtualization={virtualization}
        maxHeight="32rem"
      />
    </div>
  )
}

export default function DataGridPreviewPage() {
  const [scenario, setScenario] = useState('hierarchical')
  const [itemCount, setItemCount] = useState(100)
  const [columnCount, setColumnCount] = useState(8)
  const [status, setStatus] = useState('ready')
  const [virtualize, setVirtualize] = useState(true)
  const [threshold, setThreshold] = useState(100)
  const [simulateRejection, setSimulateRejection] = useState(false)
  const [maxDepthText, setMaxDepthText] = useState('')

  const mustVirtualize = scenario !== 'flat' && itemCount > MAX_PLAIN_ITEMS
  const virtualization = virtualize || mustVirtualize ? { threshold } : false
  const maxDepth = maxDepthText === '' ? null : Number(maxDepthText)

  return (
    <main className="mx-auto max-w-[96rem] p-4 font-ui text-fg">
      <h1 className="text-xl font-bold">DataGrid preview (development only)</h1>
      <p className="mb-3 max-w-3xl text-sm text-fg-muted">
        The real DataGrid and work-items TaskGrid with synthetic data. Keys:
        arrows, Home, End, Ctrl+Home, Ctrl+End and PageUp/PageDown move between
        cells; Right and Left expand and collapse the first cell of an
        expandable row; Space selects; Enter or F2 edits a cell and Escape
        cancels; on a header, Enter or Space sorts, Shift+Left/Right resizes and
        Alt+Shift+Left/Right reorders; on a row, Alt+Up/Down reorders,
        Alt+Right/Left indents or outdents, and Alt+Shift+Up/Down moves to the
        previous or next group. Drag a row or column by its handle.
      </p>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="w-72">
          <Select
            label="Scenario"
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
          >
            {Object.entries(SCENARIOS).map(([key, text]) => (
              <option key={key} value={key}>
                {text}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-40">
          <Select
            label="Items"
            value={itemCount}
            onChange={(e) => setItemCount(Number(e.target.value))}
          >
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-40">
          <Select
            label="Columns"
            value={columnCount}
            onChange={(e) => setColumnCount(Number(e.target.value))}
          >
            {[8, 15, 25, 40].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-40">
          <Select
            label="State"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="ready">Ready</option>
            <option value="loading">Loading</option>
            <option value="error">Error</option>
          </Select>
        </div>
        <div className="w-40">
          <Input
            label="Virtualization threshold"
            type="number"
            min="0"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
        </div>
        <div className="w-40">
          <Input
            label="Max depth (blank: none)"
            type="number"
            min="1"
            value={maxDepthText}
            onChange={(e) => setMaxDepthText(e.target.value)}
          />
        </div>
        <Checkbox
          label={
            mustVirtualize
              ? 'Virtualization (required above 1,000 items)'
              : 'Virtualization'
          }
          checked={virtualize || mustVirtualize}
          disabled={mustVirtualize}
          onChange={(e) => setVirtualize(e.target.checked)}
        />
        <Checkbox
          label="Simulate server rejection of moves"
          checked={simulateRejection}
          onChange={(e) => setSimulateRejection(e.target.checked)}
        />
      </div>
      {scenario === 'flat' ? (
        <FlatWorkspace
          key="flat"
          status={status}
          virtualization={virtualization}
        />
      ) : (
        <TaskWorkspace
          key={`${scenario}|${itemCount}|${columnCount}`}
          scenario={scenario}
          itemCount={itemCount}
          columnCount={columnCount}
          status={status}
          virtualization={virtualization}
          simulateRejection={simulateRejection}
          maxDepth={maxDepth}
        />
      )}
    </main>
  )
}
