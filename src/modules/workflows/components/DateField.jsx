import { useId, useState } from 'react'
import ExpressionInput from '@/modules/workflows/components/ExpressionInput'
import { CONTROL, FOCUS } from '@/modules/workflows/components/settingsStyles'
import {
  TODAY,
  dateMode,
  dateSources,
} from '@/modules/workflows/model/dateChoice'

/**
 * Which date a step uses, without typing it: the day the workflow runs, a
 * day from the calendar, or the date of an earlier step.
 */
function DateField({ label, value, dataGroups, onChange }) {
  const name = useId()
  const sources = dateSources(dataGroups)
  const text = String(value ?? '').trim()
  // the way the person picked, until the saved value says otherwise
  const [mode, setMode] = useState(() => dateMode(value, sources))
  // kept while the panel is open, so nothing typed before is lost
  const [hasCustom] = useState(mode === 'custom')

  const choose = (next) => {
    if (next === mode) return
    setMode(next)
    if (next === 'today') onChange(TODAY)
    if (next === 'date') onChange('')
    if (next === 'step') onChange(sources[0].token)
    // "Something else" starts from the current value, to edit it
  }
  const options = [
    { id: 'today', text: 'Today (the day it runs)' },
    { id: 'date', text: 'Pick a date' },
    {
      id: 'step',
      text: 'Date from an earlier step',
      disabled: !sources.length,
      hint: 'No earlier step has a date. A Task event trigger has the task’s due date.',
    },
    ...(hasCustom ? [{ id: 'custom', text: 'Something else' }] : []),
  ]

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-fg">{label}</legend>
      <div className="space-y-1.5">
        {options.map((o) => (
          <div key={o.id}>
            <label
              className={`flex items-center gap-2 text-sm ${o.disabled ? 'text-fg-muted' : 'text-fg'}`}
            >
              <input
                type="radio"
                name={name}
                checked={mode === o.id}
                disabled={o.disabled && mode !== o.id}
                aria-describedby={o.disabled ? `${name}-${o.id}` : undefined}
                onChange={() => choose(o.id)}
                className={`size-4 accent-brand ${FOCUS}`}
              />
              {o.text}
            </label>
            {o.disabled && (
              <p
                id={`${name}-${o.id}`}
                className="mt-0.5 pl-6 text-xs text-fg-muted"
              >
                {o.hint}
              </p>
            )}
          </div>
        ))}
      </div>
      {mode === 'date' && (
        <div className="mt-2.5">
          <input
            type="date"
            aria-label={`${label}: day`}
            value={text}
            onChange={(e) => onChange(e.target.value)}
            className={CONTROL}
          />
          <p className="mt-1 text-xs text-fg-muted">
            The workflow uses this same day every time it runs.
          </p>
        </div>
      )}
      {mode === 'step' && (
        <div className="mt-2.5">
          <select
            aria-label={`${label}: from which step`}
            value={sources.some((s) => s.token === text) ? text : ''}
            onChange={(e) => onChange(e.target.value)}
            className={CONTROL}
          >
            <option value="" disabled>
              Choose a date
            </option>
            {sources.map((s) => (
              <option key={s.token} value={s.token}>
                {s.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-fg-muted">
            If that date is empty, today is used.
          </p>
        </div>
      )}
      {mode === 'custom' && (
        <div className="mt-2.5">
          <ExpressionInput
            label={`${label} or data`}
            hideLabel
            value={value}
            dataGroups={dataGroups}
            onChange={onChange}
          />
        </div>
      )}
    </fieldset>
  )
}

export default DateField
