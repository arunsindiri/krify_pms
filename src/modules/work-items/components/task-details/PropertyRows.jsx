import { ArrowRight } from 'lucide-react'
import { TypeIcon } from '@/modules/work-items/components/columns/columnTypeIcons'
import FieldValue from '@/modules/work-items/components/task-details/FieldValue'
import {
  EstimateField,
  TimeTracker,
} from '@/modules/work-items/components/task-details/TimeFields'
import TagsField from '@/modules/work-items/components/task-details/TagsField'
import {
  COLLABORATORS_FIELD,
  START_DATE_FIELD,
} from '@/modules/work-items/model/taskDetails'
import { Clock, Tag, Timer } from 'lucide-react'

/** A label (with its icon) and the value: the panel's one row style (Figma "Task Properties Grid"). */
export function Row({ label, icon, children }) {
  return (
    <div className="grid min-h-9 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4 text-sm">
      <span className="flex items-center gap-2 text-fg-muted">
        {icon && (
          <span className="size-3.5 shrink-0 [&>svg]:size-3.5">{icon}</span>
        )}
        {label}
      </span>
      <div className="min-w-0 font-medium text-fg">{children}</div>
    </div>
  )
}

/** A project column (or detail field) as a row, edited with its grid editor and validation (FieldValue). */
export function FieldRow({ field, item, ctx, actions, label = field.label }) {
  const onChange =
    field.store === 'details'
      ? (fieldId, value) => actions.changeDetails({ [fieldId]: value })
      : actions.changeValue
  return (
    <Row label={label} icon={<TypeIcon typeId={field.type} />}>
      <FieldValue
        field={field}
        item={item}
        ctx={ctx}
        onChange={onChange}
        onRejected={actions.reject}
      />
    </Row>
  )
}

/**
 * The two-column property grid under the title, in the Figma order: Status and
 * Assignee, Dates (start date, due date) and Priority, Time estimate and Track
 * time, Tags; then the rest in the same style: Collaborators and every other
 * project column.
 */
export function PropertyGrid({ item, summary, custom, details, ctx, actions }) {
  const row = (field, label) => (
    <FieldRow
      key={field.id}
      field={field}
      item={item}
      ctx={ctx}
      actions={actions}
      label={label}
    />
  )
  return (
    <div className="grid gap-x-8 md:grid-cols-2">
      {summary.status && row(summary.status)}
      {summary.assignee && row(summary.assignee)}
      <Row label="Dates" icon={<TypeIcon typeId="date" />}>
        <span className="flex flex-wrap items-center gap-x-2">
          <FieldValue
            field={START_DATE_FIELD}
            item={item}
            ctx={ctx}
            fit
            empty={<span className="text-fg-muted">Start</span>}
            onChange={(id, value) => actions.changeDetails({ [id]: value })}
            onRejected={actions.reject}
          />
          {summary.due && (
            <>
              <ArrowRight
                className="size-3.5 shrink-0 text-fg-muted"
                aria-hidden="true"
              />
              <FieldValue
                field={summary.due}
                item={item}
                ctx={ctx}
                fit
                empty={<span className="text-fg-muted">Due</span>}
                onChange={actions.changeValue}
                onRejected={actions.reject}
              />
            </>
          )}
        </span>
      </Row>
      {summary.priority && row(summary.priority)}
      <Row label="Time estimate" icon={<Clock />}>
        <EstimateField details={details} onChange={actions.changeDetails} />
      </Row>
      <Row label="Track time" icon={<Timer />}>
        <TimeTracker details={details} onChange={actions.changeDetails} />
      </Row>
      <Row label="Tags" icon={<Tag />}>
        <TagsField
          tags={details.tags}
          onChange={(tags) => actions.changeDetails({ tags })}
        />
      </Row>
      {row(COLLABORATORS_FIELD)}
      {custom.map((field) => row(field))}
    </div>
  )
}
