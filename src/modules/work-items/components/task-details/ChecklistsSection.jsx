import { useState } from 'react'
import { Check, MoreHorizontal, Plus } from 'lucide-react'
import Section from '@/modules/work-items/components/task-details/Section'
import { checklistProgress } from '@/modules/work-items/model/taskChecklists'
import Menu from '@/shared/ui/Menu'

function AddInput({ label, placeholder, onSubmit, onClose }) {
  const [text, setText] = useState('')
  const finish = () => {
    if (text.trim()) onSubmit(text)
    onClose()
  }
  return (
    <input
      autoFocus
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={finish}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Enter') finish()
        if (event.key === 'Escape') onClose()
      }}
      className="w-full rounded-lg border border-border-control bg-surface px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-focus"
    />
  )
}

function ChecklistCard({ list, actions }) {
  const [adding, setAdding] = useState(false)
  const [renaming, setRenaming] = useState(false)
  return (
    <div className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        {renaming ? (
          <AddInput
            label="Checklist name"
            placeholder={list.title}
            onSubmit={(title) => actions.renameChecklist(list.id, title)}
            onClose={() => setRenaming(false)}
          />
        ) : (
          <h4 className="truncate text-sm font-semibold text-fg">
            {list.title}
          </h4>
        )}
        <Menu
          label={`${list.title} actions`}
          items={[
            {
              id: 'rename',
              label: 'Rename',
              onSelect: () => setRenaming(true),
            },
            {
              id: 'delete',
              label: 'Delete checklist',
              danger: true,
              onSelect: () => actions.removeChecklist(list.id),
            },
          ]}
          renderTrigger={(props) => (
            <button
              type="button"
              aria-label={`${list.title} actions`}
              className="rounded p-0.5 text-fg-muted hover:bg-page focus-visible:outline-2 focus-visible:outline-focus"
              {...props}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          )}
        />
      </div>
      <ul className="space-y-1">
        {list.items.map((entry) => (
          <li key={entry.id} className="group flex items-center gap-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={entry.done}
              aria-label={entry.text}
              onClick={() => actions.toggleChecklistItem(list.id, entry.id)}
              className={`flex size-5 shrink-0 items-center justify-center rounded border focus-visible:outline-2 focus-visible:outline-focus ${entry.done ? 'border-brand bg-brand text-fg-inverse' : 'border-border-control bg-surface'}`}
            >
              {entry.done && <Check className="size-3.5" aria-hidden="true" />}
            </button>
            <span
              className={`min-w-0 flex-1 truncate py-1 text-sm ${entry.done ? 'text-fg-muted line-through' : 'text-fg'}`}
            >
              {entry.text}
            </span>
            <button
              type="button"
              aria-label={`Remove ${entry.text}`}
              onClick={() => actions.removeChecklistItem(list.id, entry.id)}
              className="rounded px-1 text-xs text-fg-muted opacity-0 hover:text-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {adding ? (
        <AddInput
          label="New checklist item"
          placeholder="Item, then Enter"
          onSubmit={(text) => actions.addChecklistItem(list.id, text)}
          onClose={() => setAdding(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex items-center gap-2 rounded text-sm text-fg-secondary hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Plus className="size-4" aria-hidden="true" /> Add item
        </button>
      )}
    </div>
  )
}

/**
 * Checklists (Figma "Checklists Section"): the done/total count, then each
 * checklist as a bordered card with its items, and "Add checklist".
 */
function ChecklistsSection({ checklists, actions }) {
  const [adding, setAdding] = useState(false)
  const { done, total } = checklistProgress(checklists)
  return (
    <Section title="Checklists" size="lg" count={`${done}/${total}`}>
      <div className="space-y-3">
        {checklists.map((list) => (
          <ChecklistCard key={list.id} list={list} actions={actions} />
        ))}
        {adding ? (
          <AddInput
            label="New checklist name"
            placeholder="Checklist name, then Enter"
            onSubmit={actions.addChecklist}
            onClose={() => setAdding(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center gap-2 rounded text-sm text-fg-secondary hover:text-brand focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Plus className="size-4" aria-hidden="true" /> Add checklist
          </button>
        )}
      </div>
    </Section>
  )
}

export default ChecklistsSection
