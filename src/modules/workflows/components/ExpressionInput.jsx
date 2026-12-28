import { useId, useRef, useState } from 'react'
import { Braces } from 'lucide-react'
import {
  CONTROL,
  FOCUS,
  LINK_BUTTON,
} from '@/modules/workflows/components/settingsStyles'
import { readable } from '@/modules/workflows/model/nodeCatalog'
import { dataToken } from '@/modules/workflows/model/workflowGraph'

// The data of earlier nodes, to put into a field: n8n's "drag a field from
// the input" as a list. Choosing a field inserts its expression.
function DataPicker({ groups, onInsert, onClose }) {
  if (!groups.length) {
    return (
      <div className="mt-1 rounded-lg border border-border bg-surface p-3 text-xs text-fg-muted shadow-md">
        No data yet. Connect this node after a trigger or another step to use
        its data.
        <button
          type="button"
          className={`ml-2 ${LINK_BUTTON} text-xs`}
          onClick={onClose}
        >
          Close
        </button>
      </div>
    )
  }
  return (
    <div
      role="group"
      aria-label="Data from earlier steps"
      className="mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-md"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }
      }}
    >
      {groups.map(({ node, fields }) => (
        <div key={node.id} className="py-1">
          <p className="px-3 py-1 text-xs font-semibold text-fg-muted">
            {node.name}
          </p>
          {fields.map((f) => (
            <button
              key={f.path}
              type="button"
              onClick={() => onInsert(dataToken(node.name, f.path))}
              className={`flex w-full items-baseline gap-2 px-3 py-1.5 text-left text-sm hover:bg-page ${FOCUS}`}
              aria-label={`Insert ${f.label} from ${node.name}`}
            >
              <span className="text-fg">{f.label}</span>
              <span className="ml-auto truncate text-xs text-fg-muted">
                {f.example}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * A text setting that can use data from earlier steps, through the
 * "Insert data" button. One line, several lines, or code.
 */
function ExpressionInput({
  label,
  hideLabel,
  value,
  onChange,
  multiline,
  code,
  placeholder,
  error,
  dataGroups,
  expression = true,
}) {
  const id = useId()
  const ref = useRef(null)
  const [picking, setPicking] = useState(false)
  const insert = (token) => {
    const el = ref.current
    const text = String(value ?? '')
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    onChange(`${text.slice(0, start)}${token}${text.slice(end)}`)
    setPicking(false)
    requestAnimationFrame(() => {
      el?.focus()
      const at = start + token.length
      el?.setSelectionRange?.(at, at)
    })
  }
  const Tag = multiline || code ? 'textarea' : 'input'
  const usesData = /\{\{.*\}\}/.test(String(value ?? ''))
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center gap-2">
        <label
          htmlFor={id}
          className={hideLabel ? 'sr-only' : 'text-sm font-semibold text-fg'}
        >
          {label}
        </label>
        {expression && (
          <button
            type="button"
            aria-expanded={picking}
            aria-label={`Insert data into ${label}`}
            title="Use data from an earlier step"
            onClick={() => setPicking((p) => !p)}
            className={`ml-auto inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-xs font-medium text-fg-muted hover:bg-page hover:text-brand ${FOCUS}`}
          >
            <Braces aria-hidden="true" className="size-3.5" />
            Data
          </button>
        )}
      </div>
      <Tag
        ref={ref}
        id={id}
        value={value ?? ''}
        placeholder={placeholder}
        rows={code ? 6 : multiline ? 3 : undefined}
        spellCheck={code ? false : undefined}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL} ${code ? 'font-mono text-xs' : ''} ${error ? 'border-danger' : ''}`}
      />
      {usesData && !code && (
        <p className="mt-1 text-xs break-words text-fg-muted">
          Uses: {readable(value)}
        </p>
      )}
      {picking && (
        <DataPicker
          groups={dataGroups}
          onInsert={insert}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

export default ExpressionInput
