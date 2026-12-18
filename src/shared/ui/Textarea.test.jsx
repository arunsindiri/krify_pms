import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Textarea from '@/shared/ui/Textarea'

function Controlled() {
  const [value, setValue] = useState('hello')
  return (
    <>
      <Textarea
        label="Notes"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <output>{value}</output>
    </>
  )
}

describe('Textarea', () => {
  it('is labelled by its visible label', () => {
    render(<Textarea label="Notes" />)
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBeInstanceOf(
      HTMLTextAreaElement,
    )
  })

  it('generates unique ids and respects an explicit id', () => {
    render(
      <>
        <Textarea label="One" />
        <Textarea label="Two" />
        <Textarea label="Three" id="custom" />
      </>,
    )
    const one = screen.getByRole('textbox', { name: 'One' })
    const two = screen.getByRole('textbox', { name: 'Two' })
    expect(one.id).not.toBe(two.id)
    expect(screen.getByRole('textbox', { name: 'Three' })).toHaveAttribute(
      'id',
      'custom',
    )
  })

  it('works uncontrolled with defaultValue and typing', async () => {
    const user = userEvent.setup()
    render(<Textarea label="Notes" defaultValue="abc" />)
    const field = screen.getByRole('textbox', { name: 'Notes' })
    await user.type(field, 'd')
    expect(field).toHaveValue('abcd')
  })

  it('works controlled with native change events', async () => {
    const user = userEvent.setup()
    render(<Controlled />)
    await user.type(screen.getByRole('textbox', { name: 'Notes' }), '!')
    expect(screen.getByRole('status')).toHaveTextContent('hello!')
  })

  it('calls onChange and onBlur', async () => {
    const onChange = vi.fn()
    const onBlur = vi.fn()
    const user = userEvent.setup()
    render(<Textarea label="Notes" onChange={onChange} onBlur={onBlur} />)
    await user.type(screen.getByRole('textbox', { name: 'Notes' }), 'ab')
    await user.tab()
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('defaults to 3 rows and accepts native rows and length attributes', () => {
    const { rerender } = render(<Textarea label="Notes" />)
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute(
      'rows',
      '3',
    )
    rerender(<Textarea label="Notes" rows={6} maxLength={20} minLength={2} />)
    const field = screen.getByRole('textbox', { name: 'Notes' })
    expect(field).toHaveAttribute('rows', '6')
    expect(field).toHaveAttribute('maxlength', '20')
    expect(field).toHaveAttribute('minlength', '2')
  })

  it('enforces maxLength while typing', async () => {
    const user = userEvent.setup()
    render(<Textarea label="Notes" maxLength={5} />)
    const field = screen.getByRole('textbox', { name: 'Notes' })
    await user.type(field, '1234567890')
    expect(field).toHaveValue('12345')
  })

  it('supports required, disabled, and read-only natively', () => {
    render(
      <>
        <Textarea label="Needed" required />
        <Textarea label="Off" disabled />
        <Textarea label="Locked" readOnly defaultValue="x" />
      </>,
    )
    expect(screen.getByRole('textbox', { name: 'Needed' })).toBeRequired()
    expect(screen.getByRole('textbox', { name: 'Off' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Locked' })).toHaveAttribute(
      'readonly',
    )
  })

  it('describes the field with helper and error text and marks it invalid', () => {
    render(<Textarea label="Notes" helperText="Optional" error="Too short" />)
    const field = screen.getByRole('textbox', { name: 'Notes' })
    expect(field).toBeInvalid()
    expect(field).toHaveAccessibleDescription('Optional Too short')
  })

  it('has no description and is not invalid without helper or error', () => {
    render(<Textarea label="Notes" />)
    const field = screen.getByRole('textbox', { name: 'Notes' })
    expect(field).not.toHaveAttribute('aria-invalid')
    expect(field).not.toHaveAttribute('aria-describedby')
  })

  it('forwards native attributes, a ref, and appends className', () => {
    const ref = createRef()
    render(
      <Textarea
        label="Notes"
        name="notes"
        placeholder="Write here"
        className="font-mono"
        ref={ref}
      />,
    )
    const field = screen.getByRole('textbox', { name: 'Notes' })
    expect(field).toHaveAttribute('name', 'notes')
    expect(field).toHaveAttribute('placeholder', 'Write here')
    expect(field).toHaveClass('font-mono')
    expect(ref.current).toBe(field)
  })

  it('takes part in native form submission', async () => {
    const onSubmit = vi.fn((event) => {
      event.preventDefault()
      return Object.fromEntries(new FormData(event.currentTarget))
    })
    const user = userEvent.setup()
    render(
      <form onSubmit={onSubmit}>
        <Textarea label="Notes" name="notes" defaultValue="saved" />
        <button type="submit">Go</button>
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(onSubmit.mock.results[0].value).toEqual({ notes: 'saved' })
  })
})
