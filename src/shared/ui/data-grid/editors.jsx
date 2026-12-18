import { useEffect, useRef } from 'react'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

// Generic cell editors for DataGrid columns. A column opts in with
// `editor: (context) => <TextEditor {...context} />`; the context is
// `{ value, data, row, label, commit, cancel }`. Enter and blur commit, Escape
// cancels; the grid ignores a second commit (Enter then blur). They reuse the
// shared Input and Select and own no business rules.

function useAutoFocus() {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select?.()
  }, [])
  return ref
}

function keyHandler(read, commit, cancel) {
  return (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commit(read(event.currentTarget))
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancel()
    }
  }
}

export function TextEditor({ value, label, commit, cancel }) {
  const ref = useAutoFocus()
  const read = (el) => el.value
  return (
    <Input
      ref={ref}
      aria-label={label}
      defaultValue={value ?? ''}
      onKeyDown={keyHandler(read, commit, cancel)}
      onBlur={(event) => commit(read(event.currentTarget))}
    />
  )
}

export function NumberEditor({ value, label, commit, cancel }) {
  const ref = useAutoFocus()
  const read = (el) => (el.value === '' ? null : Number(el.value))
  return (
    <Input
      ref={ref}
      type="number"
      aria-label={label}
      defaultValue={value ?? ''}
      onKeyDown={keyHandler(read, commit, cancel)}
      onBlur={(event) => commit(read(event.currentTarget))}
    />
  )
}

export function DateEditor({ value, label, commit, cancel }) {
  const ref = useAutoFocus()
  const read = (el) => el.value
  return (
    <Input
      ref={ref}
      type="date"
      aria-label={label}
      defaultValue={value ?? ''}
      onKeyDown={keyHandler(read, commit, cancel)}
      onBlur={(event) => commit(read(event.currentTarget))}
    />
  )
}

/** `options`: [{ value, label }]. Commits the chosen option's value. */
export function SelectEditor({ value, label, options, commit, cancel }) {
  const ref = useAutoFocus()
  const read = (el) => el.value
  return (
    <Select
      ref={ref}
      aria-label={label}
      defaultValue={value ?? ''}
      onKeyDown={keyHandler(read, commit, cancel)}
      onBlur={(event) => commit(read(event.currentTarget))}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  )
}
