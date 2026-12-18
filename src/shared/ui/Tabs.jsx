import { useRef } from 'react'

/**
 * Accessible tab list (WAI-ARIA tabs, automatic activation): arrow keys,
 * Home and End move between tabs. The caller renders the panel with
 * `role="tabpanel"` and `aria-labelledby={`${idPrefix}-tab-${id}`}`.
 */
function Tabs({ label, tabs, value, onChange, idPrefix = 'tabs' }) {
  const refs = useRef({})
  function onKeyDown(event, index) {
    const last = tabs.length - 1
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChange(tabs[next].id)
    refs.current[tabs[next].id]?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-1 overflow-x-auto border-b border-border"
    >
      {tabs.map(({ id, label: text, icon: Icon }, index) => {
        const selected = id === value
        return (
          <button
            key={id}
            ref={(node) => {
              refs.current[id] = node
            }}
            id={`${idPrefix}-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-focus ${
              selected
                ? 'border-brand text-brand'
                : 'border-transparent text-fg-secondary hover:text-fg'
            }`}
          >
            {Icon && <Icon className="size-4" aria-hidden="true" />}
            {text}
          </button>
        )
      })}
    </div>
  )
}

export default Tabs
