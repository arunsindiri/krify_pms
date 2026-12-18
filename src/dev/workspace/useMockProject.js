// DEVELOPMENT-ONLY. The state of one sample project's Project List, applying the
// screen's callbacks to local synthetic data the way an API layer would later.
// Nothing is stored: leaving the page or reloading starts over, and the details
// panel says so. Used by the sample workspace source (real /projects routes) and
// by /__preview/project-list, so there is one implementation.
import { useState } from 'react'
import {
  addField,
  addGroup,
  addItem,
  addItemAfter,
  addSubtask,
  applyMove,
  describeChange,
  describeDetailsChange,
  describeMoveRejection,
  detailsOf,
  duplicateItem,
  logActivity,
  moveGroup,
  removeField,
  removeItem,
  updateField,
  updateItemDetails,
  updateItemValue,
  useTaskGridView,
} from '@/modules/work-items'
import { LINKS } from '@/dev/project-list/columnFixtures'
import { CURRENT_USER_ID } from '@/dev/project-list/taskFixtures'
import {
  PEOPLE,
  SAMPLE_NOW,
  SEED_GROUPS,
  fieldsFor,
  seedItems,
} from '@/dev/workspace/mockProjectData'

export const SAMPLE_PERSISTENCE_NOTE =
  'Sample data: the backend has no task, comment or file API yet, so changes live in this page and nothing is saved or uploaded.'

/**
 * @param {object} args
 * @param {{ code: string, name: string, members?: string[] }} args.project
 * @param {'ready'|'loading'|'error'|'empty'} [args.scenario]
 * @param {boolean} [args.demo] Adds one column of every type, with example values.
 * @returns {{ gone: string, props: object }} `props` are ProjectListScreen props.
 */
export default function useMockProject({
  project: initialProject,
  scenario = 'ready',
  demo = false,
}) {
  const [groups, setGroups] = useState(SEED_GROUPS)
  const [items, setItems] = useState(() =>
    scenario === 'empty' ? [] : seedItems(demo),
  )
  const [fields, setFields] = useState(() => fieldsFor(demo))
  const [project, setProject] = useState({
    favorite: false,
    members: PEOPLE.map((p) => p.label).slice(0, 5),
    ...initialProject,
  })
  const [view, setView] = useTaskGridView(fieldsFor(demo), {
    expanded: { t1: true },
    columnState: {
      order: fieldsFor(demo).map((f) => f.id),
      visibility: { status: false },
      sizing: {},
      pinned: ['title'],
    },
  })
  const [notice, setNotice] = useState('')
  const [gone, setGone] = useState('')

  const firstField = fields[0].id
  // appends an activity entry by the current user to a task
  const record = (list, itemId, text) =>
    updateItemDetails(
      list,
      itemId,
      logActivity(detailsOf(list.find((i) => i.id === itemId)), {
        actorId: CURRENT_USER_ID,
        text,
      }),
    )
  const status =
    scenario === 'loading'
      ? 'loading'
      : scenario === 'error'
        ? 'error'
        : 'ready'

  const props = {
    project,
    groups,
    items,
    fields,
    view,
    onViewChange: setView,
    status,
    onRetry: () => setNotice('Retry is not connected to a backend.'),
    notice,
    now: SAMPLE_NOW,
    currentUserId: CURRENT_USER_ID,
    persistenceNote: SAMPLE_PERSISTENCE_NOTE,
    people: PEOPLE,
    links: LINKS,
    onItemChange: ({ itemId, fieldId, value }) => {
      const field = fields.find((f) => f.id === fieldId)
      const ctx = { fields, people: PEOPLE, links: LINKS }
      setItems((list) => {
        const next = updateItemValue(list, itemId, fieldId, value)
        // the server would record this; the sample source does it where it applies the change
        return field && fieldId !== firstField
          ? record(next, itemId, describeChange(field, value, ctx))
          : next
      })
    },
    onDetailsChange: ({ itemId, patch }) => {
      const before = detailsOf(items.find((i) => i.id === itemId))
      setItems((list) =>
        describeDetailsChange(before, patch, { people: PEOPLE }).reduce(
          (acc, text) => record(acc, itemId, text),
          updateItemDetails(list, itemId, patch),
        ),
      )
    },
    onAddSubtask: ({ parentId, title }) => {
      setItems((list) => {
        const { items: next, item } = addSubtask(list, {
          parentId,
          values: { [firstField]: title },
        })
        return item
          ? record(
              record(next, parentId, `added the subtask “${title}”`),
              item.id,
              'created this subtask',
            )
          : list
      })
      setNotice(`Added subtask “${title}”.`)
    },
    onMoveItem: (move) => {
      setItems((list) => applyMove(list, move))
      setNotice('')
    },
    onMoveGroup: (move) => setGroups((list) => moveGroup(list, move)),
    onMoveRejected: (reason) => setNotice(describeMoveRejection(reason)),
    onAddTask: ({ title, groupId, afterId, values }) => {
      setItems((list) =>
        afterId
          ? addItemAfter(list, afterId, { [firstField]: title }).items
          : addItem(list, {
              groupId,
              values: { [firstField]: title, ...values },
            }).items,
      )
      setNotice(`Added “${title}”.`)
    },
    onAddSection: (name) => {
      setGroups((list) => addGroup(list, name).groups)
      setNotice(`Added section “${name}”.`)
    },
    onAddField: (field) => setFields((list) => addField(list, field)),
    onUpdateField: (fieldId, changes) =>
      setFields((list) => updateField(list, fieldId, changes)),
    onDeleteField: (fieldId) => {
      const next = removeField(fields, items, fieldId)
      setFields(next.fields)
      setItems(next.items)
      const { order, visibility, sizing, pinned } = view.columnState
      setView({
        ...view,
        columnState: {
          order: order.filter((id) => id !== fieldId),
          pinned: pinned.filter((id) => id !== fieldId),
          visibility: Object.fromEntries(
            Object.entries(visibility).filter(([id]) => id !== fieldId),
          ),
          sizing: Object.fromEntries(
            Object.entries(sizing).filter(([id]) => id !== fieldId),
          ),
        },
        sorting: view.sorting?.columnId === fieldId ? null : view.sorting,
      })
    },
    onTaskAction: ({ type, itemId }) => {
      if (type === 'delete') setItems((list) => removeItem(list, itemId))
      else if (type === 'duplicate')
        setItems((list) => duplicateItem(list, itemId, firstField))
    },
    onSectionAction: ({ type, groupId, name }) => {
      if (type === 'rename')
        setGroups((list) =>
          list.map((g) => (g.id === groupId ? { ...g, name } : g)),
        )
      else if (type === 'delete') {
        setGroups((list) => list.filter((g) => g.id !== groupId))
        setItems((list) => list.filter((i) => i.groupId !== groupId))
      }
    },
    onProjectAction: ({ type, name }) => {
      if (type === 'favorite')
        setProject((p) => ({ ...p, favorite: !p.favorite }))
      else if (type === 'rename') setProject((p) => ({ ...p, name }))
      else if (type === 'duplicate')
        setNotice('Duplicate is not connected to a backend.')
      else if (type === 'archive') setGone('Project archived')
      else if (type === 'delete') setGone('Project deleted')
    },
  }
  return { gone, props }
}
