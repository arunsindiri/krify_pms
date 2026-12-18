import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Checkbox from '@/shared/ui/Checkbox'

function Controlled() {
  const [checked, setChecked] = useState(false)
  return (
    <>
      <Checkbox
        label="Agree"
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
      />
      <output>{checked ? 'on' : 'off'}</output>
    </>
  )
}

describe('Checkbox', () => {
  it('is a native checkbox labelled by its label', () => {
    render(<Checkbox label="Agree" />)
    const box = screen.getByRole('checkbox', { name: 'Agree' })
    expect(box).toHaveAttribute('type', 'checkbox')
    expect(box).not.toBeChecked()
  })

  it('toggles when the label is clicked', async () => {
    const user = userEvent.setup()
    render(<Checkbox label="Agree" />)
    await user.click(screen.getByText('Agree'))
    expect(screen.getByRole('checkbox', { name: 'Agree' })).toBeChecked()
    await user.click(screen.getByText('Agree'))
    expect(screen.getByRole('checkbox', { name: 'Agree' })).not.toBeChecked()
  })

  it('toggles with the Space key while focused', async () => {
    const user = userEvent.setup()
    render(<Checkbox label="Agree" />)
    await user.tab()
    expect(screen.getByRole('checkbox')).toHaveFocus()
    await user.keyboard(' ')
    expect(screen.getByRole('checkbox')).toBeChecked()
  })

  it('works uncontrolled with defaultChecked', () => {
    render(<Checkbox label="Agree" defaultChecked />)
    expect(screen.getByRole('checkbox', { name: 'Agree' })).toBeChecked()
  })

  it('works controlled with native change events', async () => {
    const user = userEvent.setup()
    render(<Controlled />)
    expect(screen.getByRole('status')).toHaveTextContent('off')
    await user.click(screen.getByRole('checkbox', { name: 'Agree' }))
    expect(screen.getByRole('status')).toHaveTextContent('on')
    expect(screen.getByRole('checkbox', { name: 'Agree' })).toBeChecked()
  })

  it('calls onChange once per toggle', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Checkbox label="Agree" onChange={onChange} />)
    await user.click(screen.getByRole('checkbox', { name: 'Agree' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('ignores clicks on the checkbox and its label when disabled', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Checkbox label="Agree" disabled onChange={onChange} />)
    await user.click(screen.getByRole('checkbox', { name: 'Agree' }))
    await user.click(screen.getByText('Agree'))
    expect(screen.getByRole('checkbox', { name: 'Agree' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'Agree' })).not.toBeChecked()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('supports required natively', () => {
    render(<Checkbox label="Agree" required />)
    expect(screen.getByRole('checkbox', { name: 'Agree' })).toBeRequired()
  })

  it('generates unique ids and respects an explicit id', () => {
    render(
      <>
        <Checkbox label="One" />
        <Checkbox label="Two" />
        <Checkbox label="Three" id="custom" />
      </>,
    )
    expect(screen.getByRole('checkbox', { name: 'One' }).id).not.toBe(
      screen.getByRole('checkbox', { name: 'Two' }).id,
    )
    expect(screen.getByRole('checkbox', { name: 'Three' })).toHaveAttribute(
      'id',
      'custom',
    )
  })

  it('exposes error and helper text accessibly and marks the checkbox invalid', () => {
    render(
      <Checkbox
        label="Agree"
        helperText="Required to continue"
        error="You must accept"
      />,
    )
    const box = screen.getByRole('checkbox', { name: 'Agree' })
    expect(box).toBeInvalid()
    expect(box).toHaveAccessibleDescription(
      'Required to continue You must accept',
    )
  })

  it('submits its value with a form only when checked', async () => {
    const onSubmit = vi.fn((event) => {
      event.preventDefault()
      return Object.fromEntries(new FormData(event.currentTarget))
    })
    const user = userEvent.setup()
    render(
      <form onSubmit={onSubmit}>
        <Checkbox label="Agree" name="agree" value="yes" />
        <button type="submit">Go</button>
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(onSubmit.mock.results[0].value).toEqual({})
    await user.click(screen.getByRole('checkbox', { name: 'Agree' }))
    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(onSubmit.mock.results[1].value).toEqual({ agree: 'yes' })
  })

  it('forwards a ref to the native checkbox', () => {
    const ref = createRef()
    render(<Checkbox label="Agree" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current.type).toBe('checkbox')
  })

  it('wraps a long label without losing it', () => {
    const long = 'I accept the terms and conditions '.repeat(8).trim()
    render(<Checkbox label={long} />)
    expect(screen.getByRole('checkbox', { name: long })).toBeInTheDocument()
  })
})
