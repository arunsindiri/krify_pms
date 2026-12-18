# Work items module

`src/modules/work-items/` holds the work-item domain rules and the `TaskGrid`
table built on the shared [DataGrid](data-grid.md). It is backend-independent:
it renders the items it is given and reports intent; the caller applies changes
(today local state in the development preview, later TanStack Query mutations).
No endpoints, schemas, authentication or persistence are assumed.

## Public interface (`@/modules/work-items`)

`TaskGrid`, `useTaskGridView`, `applyMove`, `moveGroup`, `updateItemValue`,
`describeMoveRejection`. Nothing else is importable from outside the module
(ESLint enforces it; the development preview may import this interface only).

## Model (provisional UI shape, not a backend contract)

- **WorkItem** `{ id, groupId, parentId, values }`: one model for tasks,
  subtasks and nested subtasks (a subtask has a `parentId`). `values` holds every
  field value by field id, built-in and custom alike; the title is just the first
  field. Sibling order is the flat array order.
- **Group** `{ id, name }`: sections, ordered by their own array.
- **Field** `{ id, label, type, options?, width?, editable?, sortable? }`; types:
  `text`, `number`, `date`, `checkbox`, `select` (options with an optional Badge
  `variant`), `person` (options with labels, shown with an Avatar), `tags`.
  Custom fields are simply more fields; columns follow the field list, so
  adding or removing one needs no migration.

The same flat items serve future Board, Calendar, Gantt and Timeline views: each
adds its own projection (group by a field, read dates, follow `parentId`) over
the same items, the same `model/` rules and the same cache; none of those views
exists yet.

## Layers

| File                         | Responsibility                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `model/hierarchy.js`         | Pure: build the tree, filter keeping ancestors, sort siblings, flatten visible rows, counts.                                         |
| `model/movement.js`          | Pure: validate (`canMove`: cycles, parent in another group, optional `maxDepth`) and apply moves; resolve a drop or keyboard intent. |
| `model/selection.js`         | Pure: hierarchical selection and tri-state.                                                                                          |
| `model/fields.js`            | Pure: sort values and filter matching per field type.                                                                                |
| `model/taskRows.js`          | Pure: items + view configuration to the flat row descriptors DataGrid renders.                                                       |
| `model/gridMoves.js`         | Pure: what the grid reports (a drop or an intent) to a validated move, a group move or a rejection reason.                           |
| `model/workItem.js`          | Typedef notes, `updateItemValue`, `moveGroup`.                                                                                       |
| `components/taskColumns.jsx` | Field type to cell display (badges, avatars, checkboxes, tags) and editor.                                                           |
| `components/TaskGrid.jsx`    | Composition over DataGrid.                                                                                                           |
| `hooks/useTaskGridView.js`   | Optional owner of the view configuration.                                                                                            |

The model has no React or UI imports and is covered by unit tests.

## TaskGrid

```jsx
const [view, setView] = useTaskGridView(fields)
<TaskGrid
  groups={groups} items={items} fields={fields}
  view={view} onViewChange={setView}
  onItemChange={({ itemId, fieldId, value }) => ...}
  onMoveItem={(move) => setItems((i) => applyMove(i, move))}
  onMoveGroup={(move) => setGroups((g) => moveGroup(g, move))}
  onMoveRejected={(reason) => toast(describeMoveRejection(reason))}
/>
```

`view` is `{ sorting, filter: { text, equals }, expanded, selected, columnState }`
and is fully controlled (keep it in the URL, a store or a saved view). Items are
collapsed unless `expanded[id]`; groups are expanded unless
`expanded['group:<id>'] === false`; everything expands while a filter is active.
Selecting an item selects its subtree and shows a partial parent.

Editing and moving are active only when their callbacks are given.
`onMoveItem` receives `{ id, toGroupId, toParentId, beforeId }` (already
validated); `onMoveGroup` receives `{ groupId, beforeGroupId }`;
`onMoveRejected` receives a reason code. Keyboard: Alt+Up/Down reorder,
Alt+Right/Left indent and outdent, Alt+Shift+Up/Down move to the previous or
next group; dragging works for items and groups.

## Business rules that are options, not decisions

| Rule                                    | How it is handled                                                                                                                                          |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Maximum nesting depth                   | `maxDepth` prop; no limit by default.                                                                                                                      |
| Converting a task to a subtask and back | Not implemented as conversion: indent and outdent only move an item under a sibling or after its parent.                                                   |
| Permissions                             | `canMoveItem(item)` (no drag handle, move refused) and `isItemEditable(item, field)`; the module defines no roles.                                         |
| Reordering while a sort is active       | Refused with `sorted-reorder`. This is a provisional rule (manual order and sorting are ambiguous together); moves to another parent or group are allowed. |
| Selection when a child is deselected    | The parent shows a partial (indeterminate) state.                                                                                                          |
| Methodology-specific rules              | None.                                                                                                                                                      |

## Backend readiness

The module consumes flat items and groups and reports changes, so an API layer
(`api/` with TanStack Query hooks, added when the contract exists) can map server
data to this shape, apply `applyMove` and `updateItemValue` optimistically in
`onMutate` and roll back on error. Open backend questions: item identity and
hierarchy fields, how an ordering is stored and a move expressed, custom-field
definitions, saved views, pagination of items and subtasks, server-side
filtering and sorting, atomic moves with descendants, bulk operations,
permissions per item and field, and concurrent updates. None are assumed.

## Project List screen

`ProjectListScreen` (Figma node 139:48) composes `TaskGrid` with the project header and breadcrumb, view tabs, the task toolbar (Add task, Filter, Sort, Search, Options), Add Section, task, section and project context menus (right-click a row, or the project's dropdown), and dynamic columns (the "+" header button, Options or the project menu: "Add column…", "Manage columns…"). It is controlled like TaskGrid; the shared `Menu`, `Tabs` and `DialogActions` live in `src/shared/ui`. The screen is composed of `project-list/ProjectHeader`, `ProjectToolbar`, `projectListDialogs` and `menuItems` (pure item builders); right-clicking a row uses TaskGrid's `onRowContextMenu({ kind: 'item' | 'group', id }, event)`, which maps DataGrid's `onRowContextMenu`. The model gained `addItem`, `removeItem`, `duplicateItem` and `addGroup`.

The backend has no project, task, section or custom-field API, so the screen only runs in the development preview, which owns fixture state: `/__preview/project-list` (`?scenario=loading|error|empty`). There is no production route yet. Deliberately not done: the Overview, Board, Calendar, Gantt, Team and Docs views (tabs say so), Share, task statuses, and the Figma sidebar tree and "+" column header (the existing application layout is used).

## Dynamic columns and custom fields

Column types live in one pure registry, `model/fieldTypes/` (no React). Each type defines its label, group in the Add column popover, default config, `validateConfig`, `coerce` (the only path a value takes into state: invalid input is rejected, never stored), `sortKey`, `text`, filter options and `matches`. Cells are rendered by `components/cells` (`displays.jsx`, `editors.jsx`, `cellRegistry.jsx`, popover editors via the shared `AnchoredPanel`). Column tools (`components/columns`) are the Add column popover, a create/edit dialog with type-specific config editors, a Manage columns dialog, and the header context menu (rename, edit, sort, hide, delete with a dependents warning). Resize, reorder and hide use DataGrid's existing column state.

Field definition: `{ id: 'fld_…', label, type, config }`. Option, priority and status values are stable `opt_…` ids, so renaming or recolouring never changes stored values. Formulas store column ids (`{fld_…}`) and are shown with names; they use a small tokenizer and recursive-descent parser (no `eval`), reject cycles and self references, show blank when inputs are blank and an error for division by zero.

Types: Status, Dropdown (single/multiple), Text, Date, People, Numbers, Files, Checkbox, Document, Formula, Connect boards, Extract info, Timeline, Priority. Legacy `select`, `person` and `tags` still render but are not offered.

Honest limits (development only): Files keep local metadata (`local: true`), nothing is uploaded; Document stores a link and creates nothing; Connect boards uses fixtures (`src/dev/project-list/columnFixtures.js`); Extract info is configurable but read-only and empty, flagged "Needs backend". Preview: `/__preview/project-list?columns=demo`.

Backend dependencies (no contract assumed): persistence of field definitions, order, width and visibility; value storage and validation; file upload and storage; document linking/creation; server-side formula evaluation; cross-project record linking and permissions; an extraction service; the project members source for People; column-level permissions; server-side filter/sort on custom fields.

## Add Subtask and Task Details

**Add Subtask.** Each task row shows a "+" on hover or keyboard focus, and the task context menu has "Add subtask" (and "Open details"). Either opens an inline row under the parent (a `create` row kind in DataGrid, never focusable or draggable) where Enter adds and Escape or an empty blur closes it. The parent expands. Subtasks of subtasks are allowed: there is no confirmed nesting rule, so the limit is the optional `maxDepth` prop (none by default). The name cell also has a completion circle, and its name opens the details panel (double-click or Enter still edits the name in place).

**Task Details dialog** (`components/task-details/`, built to the Figma frame, node 155:6636). Clicking a task or subtask name opens a large dialog over a dimmed page (full screen on a phone; Escape, the backdrop or the close button closes it). Header: previous and next task, the breadcrumb (project, and the parents of a subtask, each opening that task), a compact "Preview · not saved" indicator (click for the full note), Share (needs a backend), copy link, the actions menu (duplicate, move, delete with confirmation) and close. Two columns, each scrolling on its own:

- **Left, as in Figma:** counts of subtasks and attachments with Mark complete; the section (a menu to move the task); the editable title; the two-column property grid (Status, Assignee, Dates with start and due date, Priority, Time estimate, Track time, Tags), which continues in the same style with Collaborators and every other project column; the description; Subtasks (bordered list: completion, name, assignee or assign button, Add subtask); "Relate items or add dependencies" (loops refused); Checklists (cards with ticks, rename, delete, add item); Attachments (drop line and file cards).
- **Right:** Comments with search and filter, one chronological feed of activity and comments (replies and @mentions) grouped by day, and the composer with its Comment and Mention tabs, an @ button and Send.

**Interaction frames audited** (Figma 202:3160 Add Dependencies, 200:542 Task In detail, 261:1428 task menu):

- **Add Dependencies modal.** Search, the tasks grouped by section with a "n tasks" chip, and per task a checkbox, "Blocked by" or "Blocking", and the link type (Finish-To-Start (FS), Start-To-Start (SS), Finish-To-Finish (FF)); Cancel and "Add Dependencies". It starts from the task's current links and applies the whole selection, so unticking removes a link. A link is stored once, on the task that comes second (`model/taskDependencies.js`) and the other task shows it from its side; options that would make a loop are disabled. The task's own subtasks and parents are not offered.
- **Comments and Activity tabs** in the right column (Comments is the feed of comments and activity; Activity is the history alone); search and filter apply to Comments.
- **Task menu** in the Figma order and labels (Copy Name, Paste, Open Task, Open in New Tab, Copy Task Link, Move To, Duplicate, Create New Task Below, Add Subtask, Convert To, Archive, Delete), used for a row's right-click and the dialog's "…". Move To opens a submenu of sections. Paste, Convert To and Archive are shown unavailable.
- **List rows** show the attachment and comment counts and the first tag after the name.

**Design gaps (Figma does not specify; existing behaviour kept).** The Status, Priority, Assignee, Collaborators and custom-field editors, the date pickers (native date inputs), the Add subtask input, the checklist and tag inputs, the attachment chooser, the comment composer's @ list and the feed filter menu have no frames, so they keep the design language of the Add Column popover and the grid editors. Also unspecified: the Duplicate submenu arrow, what Convert To, Archive and Paste do, the full list of dependency types beyond FS, SS and FF (no Start-To-Finish), and comment reactions, attachments and emoji, the notification bell and the star (not built).

Not in the Figma and therefore not shown: comment reactions, comment attachments and emoji, notifications (bell), the star. The Figma's tab and section structure is the only one; custom fields are rows of the property grid, not a separate section. Summary columns are chosen by type (`splitFields`), so any project's columns work. Everything uses the field-type registry's editors and validation (`FieldValue`).

**One source of truth.** A task is `{ id, groupId, parentId, values, details }`. `values` are the columns, `details` the rest (`model/taskDetails.js`; time, comments and activity rules in `taskTime.js` and `taskThread.js`). The panel holds no task data: it reads the screen's items and reports each edit through `onItemChange`, `onDetailsChange`, `onAddSubtask`, `onMoveItem` and `onTaskAction`, so the grid and the panel always agree. The development preview applies those callbacks to local state, and also writes the activity entries the server would.

**Not real yet (no backend):** the backend has only workspaces and members, so tasks, subtasks, details, comments, replies, mentions (no notifications), activity, dependencies, time tracking, attachments (names only, nothing uploaded) and collaborators exist only in the preview's memory, and the panel says so. Backend questions: task and subtask endpoints and nesting rules, details fields, comment and mention model with notifications, activity as a server-written audit log, dependency rules, time entries, file storage, permissions, and deep links by task id.

## User workspace screens (Figma Home, Overview, Board, Create Project, Add View)

**Screens and previews** (development only, no backend):

| Screen                              | Figma            | Preview URL                                           | Code                                        |
| ----------------------------------- | ---------------- | ----------------------------------------------------- | ------------------------------------------- |
| Home dashboard (a space's Overview) | 132:624          | `/__preview/home` (`?scenario=loading\|error\|empty`) | `modules/workspace` (`WorkspaceHome`, lazy) |
| Project Overview                    | 312:1139         | `/__preview/project-list?view=overview`               | `work-items/components/overview`            |
| Project List                        | 139:11, 261:1428 | `/__preview/project-list`                             | existing `ProjectListScreen`                |
| Project Board                       | 318:2658         | `/__preview/project-list?view=board`                  | `work-items/components/board`               |
| Add View popover                    | 140:1841         | the "+ View" tab                                      | `project-list/AddViewPopover`               |
| Create Project dialog               | 146:3914         | the sidebar's "Add project"                           | `workspace/components/CreateProjectDialog`  |

The previews run inside the real shell and sidebar tree (`app/routes/WorkspacePreviewShell`). The project views are tabs of one `ProjectListScreen`, so Task Details, the task menu, dynamic columns and the grid are shared, not rebuilt.

**API-ready, mock separate.** `WorkspaceHome` renders the `HomeData` it is given (shape documented in `workspace/model/homeData.js`) plus `status` (ready, loading, error); the fixture is `src/dev/workspace/homeFixtures.js` and is never in production code. Overview and Board are derived from the project's tasks (`model/overview.js`, `model/board.js`), so they always agree with the List. Replace the fixture with query hooks when dashboard endpoints exist.

**Honest limits.** Create Project validates and reports the values; the preview answers that nothing was created (no project API), and production keeps "Add project" disabled. Home cards, filters, sorting, row selection and the Overview range, search and toggles work on the preview data; opening a project, doc, bookmark or recent item says what API it needs.

**Design gaps** (Figma has no frame or defines no behaviour): Gantt, Team and Docs views; Inbox, My Tasks and Favorites screens; New Portfolio (the "+" menu next to a space); the Board's own toolbar (Search, Filter, Sort, Group: Status, Customize, Add Task: the List toolbar is reused); Board column header icons and the status workflow behind In Progress or Completed (inferred from labels); brand logos for Bookmarks (generic icons used); the Overview's Columns and Filters buttons; the Home projects table's header checkbox and add-column; real Share.

## Workspace routes and the data source

The screens run in the real authenticated app, not only in previews: `/` and `/spaces/:spaceId` (Home), `/projects/:projectId/:view?` (Project List, Overview, Board, Calendar; a lazy chunk). All three read from **one workspace source** (`modules/workspace/data/workspaceSource.js`): `useSpaces`, `useHome`, `useProject`.

- **Production** uses the API source: Home is empty, a project says "Projects are not available yet" (the backend has no dashboard, project or task API). Nothing is invented.
- **Under `vite` only**, `app/providers/WorkspaceSourceProvider` mounts the sample source (`src/dev/workspace`), inside the sign-in guard (no authentication is bypassed). `VITE_WORKSPACE_DATA=api` turns it off. Tests run with it off (`vitest.config.js`), and `devPreviewExclusion.test` builds production and fails if sample data appears.
- Sample and real records are never mixed: the Admin area keeps the real Spaces API. Sample edits live in the page and are lost on reload.
- **Going live:** implement the three hooks on the real endpoints and make that the default; no screen changes.

## Calendar view

`/projects/:id/calendar` (`work-items/components/calendar`, rules in `model/calendar.js`, day maths in `shared/lib/date/days.js`). Month and Week, Today, Previous, Next and a month, year and date picker. A task is placed by its due-date column and, for a range, `details.startDate`. Click a day to add a task; drag a bar to move its whole span (Alt + arrow keys do the same); Unscheduled tasks can be dragged or scheduled from a menu; section filter, Color by, completed and subtask toggles; overdue tasks are marked. Assignee, status and priority filters are the project toolbar's, shared with List and Board. The calendar owns only the visible period and options: items and callbacks are the List's, so there is no second copy of a task. No calendar library: native Date maths and the Board's HTML drag and drop. Needs the task APIs to persist.

## Not done yet

Drag-to-nest; previous/next task in the panel; saved views; server integration (needs the APIs above); Gantt and Timeline views; resizing a Calendar task by its edge.
