import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { COLOR_BY } from '@/modules/work-items/model/calendar'
import { isDay, monthOf, yearOf } from '@/shared/lib/date/days'
import Button from '@/shared/ui/Button'
import Checkbox from '@/shared/ui/Checkbox'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** The date picker behind the title: a month, a year, or any date to jump to. */
function DatePicker({ anchor, onPick }) {
  const [jump, setJump] = useState('')
  const year = yearOf(anchor)
  const set = (month, y) =>
    onPick(
      `${String(y).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-01`,
    )
  return (
    <div className="absolute top-full left-0 z-30 mt-2 w-72 space-y-3 rounded-xl border border-border bg-surface p-4 shadow-lg">
      <div className="grid grid-cols-2 gap-2">
        <Select
          label="Month"
          value={monthOf(anchor)}
          onChange={(e) => set(Number(e.target.value), year)}
        >
          {MONTH_NAMES.map((name, index) => (
            <option key={name} value={index}>
              {name}
            </option>
          ))}
        </Select>
        <Input
          label="Year"
          type="number"
          min={1900}
          max={2200}
          value={year}
          onChange={(e) => {
            const y = Number(e.target.value)
            if (y >= 1900 && y <= 2200) set(monthOf(anchor), y)
          }}
        />
      </div>
      <Input
        label="Go to date"
        type="date"
        value={jump}
        onChange={(e) => {
          setJump(e.target.value)
          if (isDay(e.target.value)) onPick(e.target.value)
        }}
      />
    </div>
  )
}

/**
 * Calendar controls: Today, Previous, Next, the title (opens the date picker),
 * Month and Week, then the calendar's own options: section, color by, and
 * showing completed tasks and subtasks. Assignee, status and priority filters
 * are the project toolbar's, shared with the List and the Board.
 */
function CalendarToolbar({
  title,
  anchor,
  options,
  groups,
  hasTasks = true,
  onOptions,
  onToday,
  onStep,
  onPickDate,
}) {
  const [picking, setPicking] = useState(false)
  const unit = options.mode === 'week' ? 'week' : 'month'
  const showSection = hasTasks && groups.length > 0
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="relative flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onToday}>
          Today
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Previous ${unit}`}
          onClick={() => onStep(-1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Next ${unit}`}
          onClick={() => onStep(1)}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-haspopup="dialog"
          aria-expanded={picking}
          onClick={() => setPicking((open) => !open)}
        >
          <span aria-live="polite">{title}</span>
        </Button>
        {picking && (
          <div
            onKeyDown={(event) => event.key === 'Escape' && setPicking(false)}
          >
            <DatePicker
              anchor={anchor}
              onPick={(day) => {
                onPickDate(day)
                setPicking(false)
              }}
            />
          </div>
        )}
        <div role="group" aria-label="Calendar range" className="ml-2 flex">
          {['month', 'week'].map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={options.mode === mode ? 'primary' : 'secondary'}
              aria-pressed={options.mode === mode}
              className={mode === 'month' ? 'rounded-r-none' : 'rounded-l-none'}
              onClick={() => onOptions({ mode })}
            >
              {mode === 'month' ? 'Month' : 'Week'}
            </Button>
          ))}
        </div>
      </div>
      {hasTasks && (
        <div className="flex flex-wrap items-center gap-3">
          {showSection && (
            <div className="w-40">
              <Select
                aria-label="Section"
                value={options.sectionId}
                onChange={(e) => onOptions({ sectionId: e.target.value })}
              >
                <option value="">All sections</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="w-36">
            <Select
              aria-label="Color by"
              value={options.colorBy}
              onChange={(e) => onOptions({ colorBy: e.target.value })}
            >
              {COLOR_BY.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
          <Checkbox
            label="Completed tasks"
            checked={options.showCompleted}
            onChange={(e) => onOptions({ showCompleted: e.target.checked })}
          />
          <Checkbox
            label="Subtasks"
            checked={options.showSubtasks}
            onChange={(e) => onOptions({ showSubtasks: e.target.checked })}
          />
        </div>
      )}
    </div>
  )
}

export default CalendarToolbar
