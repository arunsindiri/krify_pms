# DataGrid

`src/shared/ui/data-grid/` is the reusable, presentation-only data grid. It
renders rows and columns it is given and reports every change through
callbacks. It is generic: it has no knowledge of tasks, projects, methodologies,
permissions, the API, TanStack Query, Redux or the router, and ESLint enforces
that (see [Boundaries](#boundaries)).

Status: foundation plus drag and drop, inline editing and keyboard moves. The
PMS-specific table built on it is the work-items `TaskGrid` (see
[work-items.md](work-items.md)). Saved views, server integration and variable row
heights are not part of the grid (see
[Known limitations and deferred work](#known-limitations-and-deferred-work)).

## Architecture decisions

| Decision                                         | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Custom headless grid, not TanStack Table         | In the Phase 2.2B proof of concept the two approaches performed within measurement noise at 100, 1,000 and 5,000 items, the custom version needed less code (about 171 against 216 lines for the state layer), and TanStack Table adds 18.7 kB gzip. The project is JavaScript, so most of the library's TypeScript-first value is not used. Hierarchy is renderable with TanStack Table (it has `getSubRows` and expansion); the custom approach was chosen for the reasons above, not because the library cannot do it. |
| `@tanstack/react-virtual` for row virtualization | Required from the start: see [Virtualization](#virtualization). One file imports it, so it can be replaced.                                                                                                                                                                                                                                                                                                                                                                                                               |
| Pre-flattened rows                               | Hierarchy, grouping, filtering, sorting and movement rules belong to the feature, not to a generic grid. The grid only needs `depth`, `expanded` and similar metadata per row.                                                                                                                                                                                                                                                                                                                                            |
| Controlled everything                            | One source of truth per state. The grid keeps only focus (local interaction state).                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Roving focus with one tab stop                   | The Phase 2.2B proof of concept had about 93 tab stops in a 68-row grid.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| dnd-kit later, behind one adapter                | `@dnd-kit/react` stays a development dependency until the drag-and-drop phase.                                                                                                                                                                                                                                                                                                                                                                                                                                            |

The 10,000-item, 40-column proof-of-concept comparison was a single sample per
implementation. It does not establish that the custom approach is faster than
TanStack Table in general.

## Public interface

```jsx
import DataGrid from '@/shared/ui/data-grid/DataGrid'
import { useColumnState } from '@/shared/ui/data-grid/useColumnState'
```

### Rows

`{ id, data, kind?, depth?, expandable?, expanded?, selection? }`

| Field                    | Meaning                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | Unique, non-empty string. Stable across renders.                                                                                                   |
| `data`                   | The caller's object; passed to `accessor` and `cell`.                                                                                              |
| `kind`                   | `"item"` (default), `"group"` (one spanning cell, see `renderGroupRow`; `expanded` defaults to `true`) or `"empty"` (a marker row, not focusable). |
| `depth`                  | Indentation level of an item (0 = top level).                                                                                                      |
| `expandable`, `expanded` | An expandable item shows a chevron.                                                                                                                |
| `selection`              | `"all"`, `"some"` or `"none"` (tri-state for hierarchical selection).                                                                              |

### Columns

`{ id, header, accessor?, cell?, editor?, width?, minWidth?, pinned?, sortable?, align? }`

`accessor(data, row)` gives the cell value; `cell({ data, value, row, column })`
renders custom content (default: the value as text). `width` defaults to 150,
`minWidth` to 60. `pinned` is only the initial value used by `useColumnState`;
pinning itself lives in column state. `align: "end"` right-aligns.

### Props

| Prop                                                         | Purpose                                                                                                                                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label` (required)                                           | Accessible name of the grid.                                                                                                                                                      |
| `columns`, `rows`                                            | Definitions and flat, ordered rows.                                                                                                                                               |
| `columnState`, `onColumnStateChange`                         | Controlled `{ order, visibility, sizing, pinned }`. The callback enables resizing and receives the whole next state.                                                              |
| `sorting`, `onSortingChange`                                 | Controlled `{ columnId, direction } \| null`. The callback enables sorting headers and receives the next value (ascending, descending, then `null`). The caller sorts.            |
| `onToggleExpanded(rowId)`                                    | Enables expand and collapse. Without it a chevron is a static icon.                                                                                                               |
| `onRowContextMenu(row, event)`                               | Called for a context-menu event on an item or group row (not header or empty-marker rows). The grid never prevents the browser menu: call `event.preventDefault()` to replace it. |
| `onToggleSelected(rowId)`                                    | Shows the selection column.                                                                                                                                                       |
| `getRowLabel(row)`                                           | Accessible name of a row (default: the first visible column's text, a group's `data.label`, then the id).                                                                         |
| `renderGroupRow(row)`                                        | Content of a group row.                                                                                                                                                           |
| `status`                                                     | `"ready"` (default), `"loading"` or `"error"`.                                                                                                                                    |
| `emptyMessage`, `emptyRowMessage`, `errorMessage`, `onRetry` | Texts and the optional retry.                                                                                                                                                     |
| `virtualization`                                             | `{ rowHeight?, threshold?, overscan? }` or `false`.                                                                                                                               |
| `maxHeight`                                                  | CSS max-height of the scroll area (default `70vh`).                                                                                                                               |

A control is active only when its callback is supplied. The grid never sorts,
filters, selects or expands anything by itself.

### Examples

A simple table:

```jsx
const columns = [
  { id: 'name', header: 'Name', accessor: (u) => u.name, width: 240 },
  { id: 'role', header: 'Role', accessor: (u) => u.role },
]
<DataGrid
  label="Team"
  columns={columns}
  rows={users.map((u) => ({ id: u.id, data: u }))}
/>
```

A grouped table (the feature builds the rows; groups collapse through
`onToggleExpanded`):

```jsx
const rows = [
  { id: 'group:a', kind: 'group', data: { label: 'Group A' }, expanded: true },
  { id: 't1', data: task1 },
  { id: 'empty:b', kind: 'empty', data: null },
]
<DataGrid label="Tasks" columns={columns} rows={rows}
  onToggleExpanded={toggle}
  renderGroupRow={(row) => <GroupHeader group={row.data} />} />
```

A hierarchical table (the feature flattens its tree; the grid only indents and
reports):

```jsx
const rows = flatten(tree, expandedIds).map((node) => ({
  id: node.id, data: node.item, depth: node.depth,
  expandable: node.hasChildren, expanded: node.isExpanded,
  selection: selectionStates.get(node.id),
}))
<DataGrid label="Tasks" columns={columns} rows={rows}
  onToggleExpanded={toggleExpanded} onToggleSelected={toggleSelected} />
```

Dynamic columns (the caller owns the definitions; no state migration is needed
when they change):

```jsx
const columns = useMemo(
  () => [...base, ...customFields.map((f) => ({
    id: f.id, header: f.name, accessor: (t) => t.custom[f.id] }))],
  [customFields],
)
const columnProps = useColumnState(columns) // optional helper
<DataGrid label="Tasks" columns={columns} rows={rows}
  columnState={columnProps.columnState}
  onColumnStateChange={columnProps.onColumnStateChange} />
```

`useColumnState(columns)` returns `{ columnState, onColumnStateChange,
setColumnVisible, togglePinned }`. Callers that keep column state elsewhere (a
store, the URL, a saved view) do not need it.

## Pagination

The grid does not paginate: it renders the rows it is given. Server-side paging sits around it: the screen fetches one page and renders `Pagination` (`src/shared/ui/Pagination.jsx`) below the grid; see [Admin screens](admin-screens.md#pagination) for the cursor contract, `useCursorPagination` and `paginationProps`.

## Inline editing

A column opts in with `editor: (context) => <TextEditor {...context} />` where the
context is `{ value, data, row, label, commit, cancel }`; the generic editors
are in `editors.jsx` (`TextEditor`, `NumberEditor`, `DateEditor`,
`SelectEditor`, built on the shared `Input` and `Select`). Enter, F2 or a double
click starts editing a cell that has an editor, `onCellCommit` is supplied and
`isCellEditable` allows it; Enter or blur commits, Escape cancels, and focus
returns to the cell. A second commit (Enter then blur) is ignored, an unchanged
value is not reported, and a row that disappears while edited closes its editor.
Editors own no business rules; what a field means is the caller's.

## Drag and drop

`onRowMove` turns on a drag handle in each row (and group row) and reports:

- a **drop**: `{ rowId, targetId, placement }`, where `targetId` is the row under
  the pointer (an item, a group row or an `empty` marker row) and `placement` is
  `before` or `after` from the pointer's half of that row;
- a **keyboard intent**: `{ rowId, intent }` for Alt+Up/Down (`up`, `down`),
  Alt+Right/Left (`deeper`, `shallower`) and Alt+Shift+Up/Down
  (`previous-container`, `next-container`) on the focused cell.

The grid does not know what these mean. The caller validates and applies them
(TaskGrid maps them to work-item moves, rejects cycles and so on).
`canDropRow` only colors the drop indicator (red for a drop the caller would
refuse); the grid still reports the drop so the caller can explain the refusal.
Columns reorder by dragging a header handle or with Alt+Shift+Left/Right, and
the grid applies that itself to `columnState.order` (pinned columns stay put).

How it works (`dnd/GridDnd.jsx`): dnd-kit provides the pointer sensor, the
overlay and the drag lifecycle. The drop target is found from the element under
the pointer, re-evaluated every frame and at the moment of release, so it
follows auto-scroll and quick drops. dnd-kit's sortable preview (which edits the
DOM) is not used, so React state is the only source of order and a refused move
needs no DOM repair. Edge auto-scroll is implemented here, scaled by elapsed
time so it does not depend on the frame rate, and it accounts for the sticky
header and pinned columns; this replaced the library's own scroller, which was
unreliable for this layout in the proof of concept. While virtualized, the
dragged row stays mounted even when scrolled far away. The drop is reported
after dnd-kit settles, about 0.3 s on small grids and about 1 s on a 5,000-item
grid in the measured environment. Handles are mouse and touch affordances and are
hidden from assistive technology; the keyboard path is the Alt+Arrow shortcuts.
Dragging near the viewport edge also scrolls the page (dnd-kit), as expected.

## State ownership

| State                                    | Owner                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| Rows, columns                            | The caller (feature).                                                     |
| Column order, visibility, sizing, pinned | The caller, through `columnState`; `useColumnState` is an optional owner. |
| Sorting, selection, expansion            | The caller.                                                               |
| Which cell has focus                     | The grid (local interaction state).                                       |
| Pointer-resize in progress               | The grid (a ref).                                                         |
| Server data, optimistic updates          | Not the grid: a feature using TanStack Query.                             |

## Edge cases

| Situation                              | Behavior                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Columns added or removed               | Columns missing from `columnState.order` follow the ordered ones; ids in state that no longer exist are ignored. No migration. |
| Hidden or removed focused column       | Focus moves to the column now at the old index (clamped).                                                                      |
| Removed focused row                    | Focus moves to the row that took its place, else the one before it, else the header.                                           |
| Reordered focused row                  | Focus follows the row id.                                                                                                      |
| Replaced dataset                       | The same rules apply; the tab stop is never lost.                                                                              |
| No visible columns / no columns        | "No columns are visible."                                                                                                      |
| No rows                                | `emptyMessage`.                                                                                                                |
| Invalid or duplicate row or column ids | Ignored (first wins) and reported once per change with `console.error` in development. Ids must be non-empty strings.          |
| Selection and expansion changes        | Reported by id; the grid re-renders from the new props.                                                                        |

## Keyboard and accessibility

Roles: `grid`, or `treegrid` when any row is expandable or a group. Rows carry
`aria-rowindex` (logical, so it stays correct while virtualized), `aria-level`,
`aria-expanded` and `aria-selected`; the table has `aria-rowcount` and
`aria-colcount`; sortable headers have `aria-sort`.

One cell is the tab stop (roving focus); Tab leaves the grid.

| Key                                                            | Action                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| Arrows                                                         | Move between cells (the header is the first row).      |
| Home / End                                                     | First / last cell in the row.                          |
| Ctrl+Home / Ctrl+End                                           | First (header, scrolls to top) / last cell.            |
| PageUp / PageDown                                              | Move by about a screenful.                             |
| Right / Left on the first cell of an expandable row or a group | Expand / collapse (otherwise they move).               |
| Space on a body cell                                           | Toggle selection.                                      |
| Enter or Space on a header                                     | Sort.                                                  |
| Shift+Left / Shift+Right on a header                           | Resize the column by 10 px.                            |
| Enter on a cell                                                | Move into its interactive content (or toggle a group). |
| Escape inside cell content                                     | Return to the cell.                                    |

Interactive controls in custom cells should use `tabIndex={-1}` so the grid
keeps a single tab stop; Enter reaches them and Escape returns. The grid's own
chevrons, checkboxes, sort buttons and resize handles are already outside the
tab order; the mouse still works on them. Mouse resizing uses pointer events
(works with touch); keyboard resizing is the Shift+Arrow shortcut.

Automated tests (jsdom and real-browser) check roles, names, indexes, keyboard
behavior and focus handling. They do not establish accessibility compliance:
screen-reader behavior, touch and right-to-left layouts are not tested, and
`aria-posinset` and `aria-setsize` are not provided.

## Virtualization

Rows only, fixed height, using `@tanstack/react-virtual` through
`useGridVirtualization.js` (the only file that imports it). The grid
virtualizes when the row count reaches `virtualization.threshold`; pass
`virtualization={false}` to turn it off. Spacer rows keep the scroll height
exact, including around a retained off-screen row.

- The row holding the tab stop is always mounted, so focus can always return to
  it, and focusing it scrolls the browser to it. Ctrl+End to a far row therefore
  works without a separate scroll call.
- `aria-rowindex` is the logical index, so assistive technology sees the whole
  dataset.
- Sticky header and pinned columns are CSS `position: sticky`, unaffected by
  the window.
- Row height is `virtualization.rowHeight` (default 40 px, a provisional value
  from the proof of concept, **not** a confirmed design value; the Figma
  density must be confirmed). Header height equals row height.
- Not supported: variable row heights (a row that grows taller would corrupt the
  scroll geometry) and column virtualization. Tables with very many columns
  still render every column of every mounted row.

The default threshold and the measurements behind it are in
[Performance](#performance).

## Boundaries

ESLint (`eslint.config.js`) forbids `src/shared/ui/data-grid/**` from importing
`@/app`, `@/modules`, `@/dev`, `@/shared/lib/api`, `@/shared/lib/query`,
`@/shared/config`, `axios`, `react-redux`, `@reduxjs/toolkit`,
`@tanstack/react-query` and `react-router`, on top of the shared-layer rules.
A feature module (a later phase) imports the grid; the grid never imports a
feature.

## Files

| File                       | Responsibility                                                                                                               |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `DataGrid.jsx`             | Composition: validation, states, role, scroll container, wiring of the hooks.                                                |
| `GridHeader.jsx`           | Header cells, sort indicator and button, pointer resize handle.                                                              |
| `GridRow.jsx`              | Item, group and empty rows; cells; selection checkbox, indentation, chevron.                                                 |
| `gridLayout.js`            | Pure: id validation, column resolution (order, visibility, sizing, pinning), sorting cycle, row labels, virtual render plan. |
| `useColumnState.js`        | Optional owner of column state.                                                                                              |
| `useGridNavigation.js`     | Roving focus, key handling and focus restoration. Pure `resolvePosition` and `moveTarget` are exported for tests.            |
| `useGridVirtualization.js` | Window calculation (TanStack Virtual).                                                                                       |

## Development preview

`/__preview/data-grid` (development only) renders this component, and the
work-items `TaskGrid` built on it, with synthetic fixtures: a flat table,
grouped rows, hierarchical rows, expand and collapse, sizing, visibility,
pinning and reordering, selection, sorting, filtering, inline editing of every
field type including custom fields, drag and drop, simulated server rejection
with rollback, a configurable maximum depth, the loading, empty and error
states, and datasets of 100 to 10,000 items. The preview owns
all the state, exactly as a feature would. Above 1,000 items it forces
virtualization on, because rendering that many rows without it is not safe.
Its fixtures are `src/dev/data-grid/fixtures.js`.

## Proof of concept

The comparative proof of concept (TanStack Table against a custom baseline) was
removed after its useful parts were migrated: the hierarchy, movement and
selection rules became the work-items model, the rendering, keyboard and
virtualization code became this grid, and the fixtures became
`src/dev/data-grid/fixtures.js`. The decision record and benchmark results are
kept in [datagrid-poc.md](datagrid-poc.md). `@tanstack/react-table` was removed
from the dependencies.

## Former reuse table (historical)

| Proof-of-concept code                                            | Used in the production grid                                                                                                                                                             |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GridView.jsx` rendering, ARIA, keyboard, virtualization, resize | Refactored into `DataGrid`, `GridHeader`, `GridRow`, `useGridNavigation`, `useGridVirtualization`. Its PMS rules (sorted-reorder block, id-prefix parsing, drag) were not carried over. |
| `useGridUiState.js`                                              | Became `useColumnState.js` (column state only).                                                                                                                                         |
| `domain/hierarchy.js`, fixtures, `cells.jsx`, `columnModel.js`   | Not in the shared grid; used by the preview. Phase 2 promotes the hierarchy rules to a work-items module.                                                                               |
| `useTanstackGrid.js`, TanStack Table                             | Not used. Kept for the comparative proof of concept until a separate cleanup approval.                                                                                                  |

## Performance

See the section at the end of this file for the measured results.

## Browser tests

`npm run test:e2e` runs Playwright against the preview on a separate dev server
(port 5199, started and stopped by Playwright with `--bypass-lock`, because
Vite refuses a second dev server per project otherwise). It never attaches to
a server you already run and leaves port 5173 alone. Browsers are reused from
the Playwright cache; nothing is downloaded by the test setup. No screenshots,
videos or traces are written. See the [Testing guide](testing-guide.md).

## Known limitations and deferred work

- Fixed row height only; no column virtualization.
- Saved views and server integration are the caller's (`columnState` is
  caller-owned, so a saved view is a value the caller stores); the grid has no
  grouping logic of its own.
- Dragging is pointer-based; there is no touch-specific testing, and keyboard
  users use the Alt+Arrow shortcuts rather than dnd-kit's keyboard dragging
  (handles are not focusable).
- Drag-to-nest is not implemented: nesting is by Alt+Right/Left only.
- The drop is applied a moment after release (dnd-kit settles first).
- The 40 px default row height and the header height equal to it are not
  confirmed by design.
- Selection semantics when a child is deselected, hierarchy depth and sort
  versus manual order are product decisions the grid does not make.
- Custom cell content with its own tab stops must opt out with `tabIndex={-1}`.
- React Compiler skips the component that calls `useVirtualizer` (a known
  library limitation reported by the `react-hooks` lint rule).
- No screen-reader, touch, right-to-left or Safari/Firefox verification;
  Chromium only.
- Benchmarks are synthetic, from one machine, and do not guarantee production
  capacity.

## Performance

Measured on the production DataGrid through the development preview, built
as an isolated optimized bundle (Vite 8.4.2, production mode; not part of
`npm run build`). The benchmark scripts are scratch tooling and are not
committed; the bench entry that builds the preview is
`src/dev/data-grid/bench/`.

Environment: Chromium 145.0.7632.6 headless (Playwright 1.58.2), viewport
1440x900, Intel Core i5-7400 3.0 GHz (4 cores), 15 GB RAM, Linux, no CPU
throttling, other applications running. Method: in-page `performance.now()`
around the action plus two animation frames; 3 fresh browser contexts per row,
each with 5 repetitions of every interaction (3 for 5,000 items and above); the
value shown is the median of the three contexts. The grid is 32 rem tall.
Synthetic, deterministic fixtures with groups, tasks and subtasks. "Rows" is the
visible row count with children collapsed (the default).

Non-virtualized runs were limited to 1,000 items (631 rows). The 10,000-item
non-virtualized stress test from Phase 2.2B was not repeated: it exhausted
memory on this machine, and the 1,000-item results below already show the cost
growing roughly with the number of cells.

Times in ms.

| Items x columns | Rows  | Mode                                                               | Mounted rows | DOM nodes | Initial  | Expand   | Collapse | Select | Resize (key) | Sort | Hide column | Scroll p95 frame |
| --------------- | ----- | ------------------------------------------------------------------ | ------------ | --------- | -------- | -------- | -------- | ------ | ------------ | ---- | ----------- | ---------------- |
| 100 x 8         | 68    | plain (virtualization not engaged: 68 rows is below the threshold) | 67           | 2,653     | 86 to 92 | 23 to 24 | 14       | 15     | 14 to 18     | 16   | 13 to 14    | 17               |
| 300 x 8         | 181   | plain                                                              | 180          | 7,002     | 167      | 46       | 24       | 15     | 27           | 54   | 29          | 17               |
|                 |       | virtual                                                            | 20           | 915       | 55       | 15       | 15       | 15     | 14           | 16   | 14          | 17               |
| 500 x 15        | 340   | plain                                                              | 339          | 21,487    | 456      | 96       | 61       | 38     | 76           | 185  | 80          | 27               |
|                 |       | virtual                                                            | 20           | 1,460     | 73       | 15       | 15       | 15     | 15           | 26   | 14          | 19               |
| 1,000 x 15      | 631   | plain                                                              | 630          | 40,033    | 705      | 166      | 106      | 69     | 136          | 359  | 159         | 40               |
|                 |       | virtual                                                            | 20           | 1,462     | 80       | 16       | 15       | 15     | 16           | 30   | 14          | 19               |
| 5,000 x 25      | 3,032 | virtual                                                            | 20           | 2,279     | 141      | 27       | 26       | 16     | 17           | 48   | 24          | 29               |
| 10,000 x 40     | 6,112 | virtual                                                            | 20           | 3,449     | 269      | 44       | 29       | 19     | 21           | 69   | 26          | 34               |

Initial-render samples (ms) for the main rows: 1,000 x 15 plain 682, 705, 720;
virtual 73, 80, 80. 10,000 x 40 virtual 239, 269, 272. 5,000 x 25 virtual 131,
141, 236 (the spread is real; the median is shown). JS heap after the initial
render: 4 to 5 MB up to 500 items, 18 MB plain against 4.5 MB virtual at 1,000
items, 7 MB at 5,000 and 19 MB at 10,000 (virtual). No page errors occurred.
Memory beyond the JS heap (DOM, layout) was not measured.

Compared with the Phase 2.2B proof of concept under the same method, the
production grid is in the same range (for example 1,000 x 15 virtual: initial
80 ms against 69 ms, sort 30 ms against 32 ms; 10,000 x 40 virtual: initial 269
ms against 223 ms, sort 69 ms against 80 ms). The machine was shared and each
figure has noise of tens of milliseconds, so none of these differences should be
read as a regression or an improvement.

### Virtualization threshold

The default `virtualization.threshold` is **100 rows**. The evidence:

- At 68 rows without virtualization every interaction was 25 ms or less.
- At 181 rows (8 columns) the plain grid already took 167 ms to mount and 54 ms
  to sort, against 55 ms and 16 ms virtualized.
- At 340 rows (15 columns) a plain sort took 185 ms; at 631 rows, 359 ms.
- Virtualized interactions stayed under about 70 ms at every size up to 6,112
  rows.

Plain cost grows with the number of cells, not rows (roughly 0.07 to 0.12 ms
per cell to mount), so a grid with many columns should use a lower threshold
and one with a few columns could use a higher one. The threshold was not
measured between 68 and 181 rows, and virtualization below 100 rows was not
measured, so 100 is a conservative default, not an optimum. It is configurable
per grid. The sizes above 1,000 items are not safe to render without
virtualization, and the preview refuses to turn it off there.

Virtualization is required from the initial foundation because of these
numbers and because retrofitting it later would change row indexing, focus and
scrolling.

Nothing here guarantees production capacity: the data is synthetic, cells are
simple, and a real page adds its own work.
