# Advanced DataGrid proof of concept (Phase 2.2B)

Status: evaluation only. The production DataGrid (`src/shared/ui/data-grid`,
see [DataGrid](data-grid.md)) and the work-items module ([notes](work-items.md))
were built afterwards. The proof of concept code (`src/dev/grid-poc`) and the
`@tanstack/react-table` dependency were removed once the production
functionality was validated; this file keeps the decision record and the
measurements. References below to `src/dev/grid-poc` and `/__preview/grid-poc`
are historical.

The 10,000-item, 40-column result below is a single sample per implementation; it
does not show that the custom approach is faster than TanStack Table in general,
and TanStack Table can render hierarchical rows.

The PoC lives in `src/dev/grid-poc/` and is reachable only in development at
`/__preview/grid-poc`. It is excluded from the production build (checked by
`src/test/devPreviewExclusion.test.js`, which runs a real production build).

## Dependency changes (exact pins, `devDependencies`)

| Package                   | Version | Licence | Why                                                |
| ------------------------- | ------- | ------- | -------------------------------------------------- |
| `@tanstack/react-table`   | 9.3.1   | MIT     | POC A: headless row and column models              |
| `@tanstack/react-virtual` | 3.14.34 | MIT     | Row virtualization, evaluated against measurements |
| `@dnd-kit/react`          | 0.5.3   | MIT     | Drag and drop (pre-1.0 line)                       |

Transitive: `@tanstack/table-core` 9.3.1, `@tanstack/react-store` 0.11.4,
`@tanstack/store` 0.11.3, `@tanstack/virtual-core` 3.19.17, and
`@dnd-kit/{abstract,collision,dom,geometry,state}` 0.5.3. `npm audit`: 0
vulnerabilities. No force or legacy-peer flags. No existing dependency changed.

They are `devDependencies` only while the PoC is the sole user. Promoting any of
them to `dependencies` needs the separate production review.

## Other changes

- `src/app/routes/AppRoutes.jsx`: a second dev-only lazy route behind
  `import.meta.env.DEV` (production build output: JS +3 bytes, CSS identical).
- `src/test/devPreviewExclusion.test.js`: PoC marker strings added.
- `vitest.config.js`: coverage excludes the PoC UI and bench entry; the pure
  domain logic (`domain/`) stays covered by tests.
- `src/dev/grid-poc/grid-poc.css`: the application stylesheet excludes
  `src/dev` from Tailwind scanning, so the PoC has its own dev-only stylesheet
  that reuses the project tokens.

## What is where

```
src/dev/grid-poc/
  domain/hierarchy.js      pure: tree, filter, sort, flatten, canMove/applyMove, drop resolution, selection  (promotable candidate)
  domain/fixtures.js       deterministic synthetic data (provisional UI shape, not a backend contract)      (temporary)
  columnModel.js           how a column reads/writes/sorts/filters an item (shared by A and B)               (reusable idea)
  cells.jsx                CellDisplay / CellEditor by column type, built on shared UI                       (reusable idea)
  useGridUiState.js        controlled interaction state slices                                               (reusable idea)
  useGridModel.js          local fixture owner + simulated server rejection/rollback                         (temporary)
  useTanstackGrid.js       POC A: view model from TanStack Table                                             (comparison)
  useCustomGrid.js         POC B: view model from plain React + domain                                       (comparison)
  GridView.jsx             shared renderer: ARIA, keyboard, editing, dnd-kit, virtualization                (experimental)
  GridPocPage.jsx          harness page                                                                      (temporary)
  bench/                   entry for an isolated optimized build (scratch script builds it)                  (benchmark)
```

A and B share the renderer, the domain, the cells and the UI state, so the
comparison isolates how rows and columns are derived, not how they look.

## Measured results

Environment: Chromium 145.0.7632.6 (headless, Playwright 1.58.2), viewport
1440x900, Intel Core i5-7400 3.0 GHz (4 cores), 15 GB RAM, Linux, no CPU
throttling. Optimized build of the PoC (Vite 8.4.2, production mode), built by a
scratch script outside the normal build. Each timing is the median of 5
repetitions (3 for stress) in a fresh browser context; initial render is a
single sample per configuration. Method: in-page `performance.now()` around the
action plus two animation frames. Other processes were running on the machine,
so treat small differences as noise.

Times in ms. "Plain" is no virtualization. Rows are the visible top-level rows
(children collapsed), the realistic default.

| Dataset               | Config      | Initial       | DOM nodes | Expand | Sort  | Filter | Edit commit | Scroll p95 frame | Drag p95 frame |
| --------------------- | ----------- | ------------- | --------- | ------ | ----- | ------ | ----------- | ---------------- | -------------- |
| 100 items, 8 cols     | A plain     | 162           | 2,691     | 26     | 38    | 18     | 27          | 17               | 24             |
|                       | A virtual   | 66            | 1,094     | 15     | 22    | 16     | 18          | 17               | 18             |
|                       | B plain     | 125           | 2,691     | 26     | 41    | 17     | 27          | 17               | 18             |
|                       | B virtual   | 65            | 1,094     | 15     | 23    | 16     | 17          | 18               | 17             |
| 1,000 items, 15 cols  | A plain     | 1,461         | 35,372    | 175    | 463   | 194    | 265         | 40               | 50             |
|                       | A virtual   | 65            | 1,671     | 24     | 38    | 36     | 23          | 23               | 25             |
|                       | B plain     | 1,489         | 35,372    | 188    | 459   | 179    | 269         | 40               | 55             |
|                       | B virtual   | 69            | 1,671     | 18     | 32    | 30     | 18          | 24               | 19             |
| 5,000 items, 25 cols  | A plain     | 20,035        | 251,654   | 1,057  | 3,621 | 6,033  | 1,701       | 88               | 290            |
|                       | A virtual   | 163           | 2,496     | 39     | 67    | 56     | 37          | 32               | 24             |
|                       | B plain     | 24,677        | 251,654   | 1,076  | 3,464 | 5,960  | 1,692       | 86               | 254            |
|                       | B virtual   | 113           | 2,496     | 26     | 55    | 48     | 37          | 37               | 20             |
| 10,000 items, 40 cols | A virtual   | 1,116         | 3,674     | 47     | 93    | 75     | 64          | 41               | 24             |
|                       | B virtual   | 223           | 3,674     | 36     | 80    | 73     | 42          | 41               | 21             |
|                       | A / B plain | not completed |           |        |       |        |             |                  |                |

Stress plain (10,000 x 40, no virtualization) was started and stopped by me
because available memory fell to about 1.4 GB; no number is claimed.

JS heap after initial render: 6 to 7 MB (100), 26 to 27 MB plain vs 7 MB
virtual (1,000), 140 to 144 MB plain vs 10 to 13 MB virtual (5,000), 22 to 28 MB
virtual (10,000).

All rows expanded (1,017 / 5,036 / 10,051 rows): "Expand all" took 1.4 s plain
and 37 to 66 ms virtual at 1,000 items, and 55 to 99 ms virtual at 5,000 and
10,000. Virtual scrolling p95 frame time stayed at 23 to 43 ms.

### Bundle size (optimized, minified / gzip)

| Part                                                   | Minified | Gzip    |
| ------------------------------------------------------ | -------- | ------- |
| TanStack Table (+ store, only the features registered) | 69.3 kB  | 18.7 kB |
| TanStack Virtual                                       | 40.8 kB  | 11.7 kB |
| dnd-kit                                                | 125.1 kB | 40.8 kB |
| PoC code                                               | 40.8 kB  | 13.0 kB |

Production app impact today: none (JS +3 bytes, CSS identical).

## Findings that need attention

1. **Virtualization is justified by measurement.** Plain rendering is acceptable
   at 100 items, borderline at 1,000 (sort 460 ms, edit 265 ms) and unusable at
   5,000 (initial 20 s, sort 3.6 s, filter 6 s, 250k DOM nodes). Virtual rows
   stay under about 100 ms at every size.
2. **A and B perform the same.** The cost is DOM size, not the table model. B
   was faster to initialize at 10,000 x 40 (223 vs 1,116 ms, single sample).
3. **TanStack v9 `autoResetExpanded` collapses every row on any data or filter
   change** unless set to `false`. Required for "expansion preserved after
   updates".
4. **TanStack v9 pinning state needs both `start` and `end` arrays**; a partial
   `{ start: [...] }` crashes `getHeaderGroups`.
5. **Selection semantics differ.** TanStack leaves the parent id selected when a
   child is deselected (default), so the parent shows checked, not
   indeterminate. B computes a tri-state. Needs a product rule; TanStack has a
   `deselectParents` option.
6. **dnd-kit 0.5.3 sortable plugin edits the DOM during a drag** and cannot undo
   that for a rejected move; `dragend` reports the dragged item as its own
   target. Calling `preventDefault()` on `dragover`, or removing the plugin,
   disables auto-scroll (measured). The PoC keeps the plugin, takes the last
   hovered item as the drop target, and remounts the rows after every drop.
7. **Auto-scroll while dragging is unreliable in my tests**: it scrolled on the
   100-item dataset but not on the 1,000-item dataset in a scripted mouse drag.
   Not root-caused; verify manually before relying on it.
8. **dnd-kit keyboard dragging moves several rows per arrow press** in a
   tr-based table; the Alt+Arrow handlers on the handle give exact one-step
   moves.
9. **Disabled sortables set `aria-disabled` on the element**, which disabled the
   header's sort button. Pinned headers render without the hook instead.
10. **Shared `Checkbox`, `Input`, `Select` are block-level (`w-full`, 40 px
    minimum height)**; dense grid cells need a wrapper. 40 px fits the chosen
    row height.
11. **TanStack Virtual makes React Compiler skip the component** (reported by
    the `react-hooks/incompatible-library` lint rule).
12. Dev-only classes need their own stylesheet because `src/dev` is excluded
    from Tailwind scanning.

## Validation summary (real browser, both A and B unless stated)

Passed: groups, tasks, subtasks and nested subtasks (4 levels), expand and
collapse with stable ids, indentation, empty group, group counts, hierarchical
selection, sort per sibling set with group order stable, filter keeping
ancestors (identical output in A and B), expansion preserved after edit,
inline editing for text, number, date, status, priority, assignee, tags,
dropdown, direct checkbox, edit cancel with focus return, column visibility,
resize (mouse and keyboard), reorder (drag and Alt+Arrow), pinning with sticky
offsets, cell keyboard navigation, drag reorder in a group, move to another
group and to an empty group, group reorder, move parent with descendants,
cycle prevention with message, sorted-reorder blocked with message, simulated
rejection with rollback, Alt+Arrow keyboard moves (up, down, indent, outdent,
next group), virtualization (631 to 32 DOM rows at 1,000 items), narrow
viewport (grid scrolls inside, page does not).

Partially supported: auto-scroll while dragging (finding 7); keyboard dragging
with dnd-kit's own sensor (finding 8); drag with virtualized rows (works for
the dragged row, scripted autoscroll inconclusive); dragging under a filter
(reorder works; dropping a parent on its visible child is correctly rejected).

Not tested: real screen readers, touch devices, touch resizing, IME text entry
in editors, right-to-left, aria-posinset/setsize (not implemented), drag to nest
(nesting is available through Alt+Arrow indent/outdent only, experimental).

Accessibility honesty: roles are `treegrid`, `row` (`aria-level`,
`aria-expanded`, `aria-selected`), `columnheader` (`aria-sort`), `gridcell`.
Cell focus uses arrow keys, but there is no single roving tab stop: each header
adds three tab stops and each row two, so keyboard users tab through about 93
stops in a 68-row grid. No compliance claim is made.
