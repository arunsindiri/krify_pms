import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Input from '@/shared/ui/Input'

function Controlled() {
  const [value, setValue] = useState('start')
  return (
    <>
      <Input
        label="Name"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <output>{value}</output>
    </>
  )
}

describe('Input', () => {
  describe('labeling and ids', () => {
    it('associates the visible label with the input', () => {
      render(<Input label="Email" />)
      expect(screen.getByRole('textbox', { name: 'Email' })).toBeInTheDocument()
      expect(screen.getByLabelText(/Email/)).toBe(
        screen.getByRole('textbox', { name: 'Email' }),
      )
    })

    it('respects an explicit id', () => {
      render(<Input label="Email" id="email-field" />)
      expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
        'id',
        'email-field',
      )
    })

    it('generates a stable unique id for each instance', () => {
      render(
        <>
          <Input label="First" />
          <Input label="Second" />
        </>,
      )
      const first = screen.getByRole('textbox', { name: 'First' })
      const second = screen.getByRole('textbox', { name: 'Second' })
      expect(first.id).toBeTruthy()
      expect(second.id).toBeTruthy()
      expect(first.id).not.toBe(second.id)
    })

    it('keeps the same generated id across re-renders', () => {
      const { rerender } = render(<Input label="Name" />)
      const id = screen.getByRole('textbox', { name: 'Name' }).id
      rerender(<Input label="Name" placeholder="changed" />)
      expect(screen.getByRole('textbox', { name: 'Name' }).id).toBe(id)
    })

    it('supports an accessible name without a visible label', () => {
      render(<Input aria-label="Search projects" />)
      expect(
        screen.getByRole('textbox', { name: 'Search projects' }),
      ).toBeInTheDocument()
    })

    it('does not turn the placeholder into a label', () => {
      const { container } = render(<Input placeholder="Search" />)
      // A placeholder is not a label: callers must supply `label`,
      // `aria-label`, or `aria-labelledby` for an accessible name.
      expect(container.querySelector('label')).toBeNull()
      expect(screen.queryByLabelText('Search')).not.toBeInTheDocument()
      expect(screen.getByRole('textbox')).toHaveAttribute(
        'placeholder',
        'Search',
      )
    })
  })

  describe('value handling', () => {
    it('works uncontrolled with defaultValue and native typing', async () => {
      const user = userEvent.setup()
      render(<Input label="Name" defaultValue="abc" />)
      const field = screen.getByRole('textbox', { name: 'Name' })
      expect(field).toHaveValue('abc')
      await user.type(field, 'd')
      expect(field).toHaveValue('abcd')
    })

    it('works controlled and fires native change events', async () => {
      const user = userEvent.setup()
      render(<Controlled />)
      await user.type(screen.getByRole('textbox', { name: 'Name' }), '!!')
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
        'start!!',
      )
      expect(screen.getByRole('status')).toHaveTextContent('start!!')
    })

    it('calls onChange for each edit', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()
      render(<Input label="Name" onChange={onChange} />)
      await user.type(screen.getByRole('textbox', { name: 'Name' }), 'ab')
      expect(onChange).toHaveBeenCalledTimes(2)
    })

    it('defaults to type="text" and accepts other native types', () => {
      const { rerender } = render(<Input label="Field" />)
      expect(screen.getByRole('textbox', { name: 'Field' })).toHaveAttribute(
        'type',
        'text',
      )
      rerender(<Input label="Field" type="email" />)
      expect(screen.getByRole('textbox', { name: 'Field' })).toHaveAttribute(
        'type',
        'email',
      )
    })
  })

  describe('states', () => {
    it('marks the control required natively and hides the visual asterisk from the name', () => {
      render(<Input label="Email" required />)
      const field = screen.getByRole('textbox', { name: 'Email' })
      expect(field).toBeRequired()
    })

    it('supports disabled and read-only', () => {
      render(
        <>
          <Input label="Off" disabled />
          <Input label="Locked" readOnly defaultValue="x" />
        </>,
      )
      expect(screen.getByRole('textbox', { name: 'Off' })).toBeDisabled()
      expect(screen.getByRole('textbox', { name: 'Locked' })).toHaveAttribute(
        'readonly',
      )
    })
  })

  describe('helper and error text', () => {
    it('describes the input with its helper text', () => {
      render(<Input label="Name" helperText="Use your legal name" />)
      expect(
        screen.getByRole('textbox', { name: 'Name' }),
      ).toHaveAccessibleDescription('Use your legal name')
    })

    it('marks the input invalid and describes it with the error', () => {
      render(<Input label="Email" error="Enter a valid email" />)
      const field = screen.getByRole('textbox', { name: 'Email' })
      expect(field).toBeInvalid()
      expect(field).toHaveAttribute('aria-invalid', 'true')
      expect(field).toHaveAccessibleDescription('Enter a valid email')
    })

    it('combines caller, helper, and error descriptions', () => {
      render(
        <>
          <p id="external">External hint</p>
          <Input
            label="Email"
            aria-describedby="external"
            helperText="Helper"
            error="Broken"
          />
        </>,
      )
      expect(
        screen.getByRole('textbox', { name: 'Email' }),
      ).toHaveAccessibleDescription('External hint Helper Broken')
    })

    it('is not invalid and has no description when there is no error or helper', () => {
      render(<Input label="Name" />)
      const field = screen.getByRole('textbox', { name: 'Name' })
      expect(field).not.toHaveAttribute('aria-invalid')
      expect(field).not.toHaveAttribute('aria-describedby')
    })

    it('keeps a caller-supplied aria-invalid when there is no error', () => {
      render(<Input label="Name" aria-invalid="true" />)
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })

    it('marks invalid for a non-string error without rendering an empty message', () => {
      render(<Input label="Name" error />)
      const field = screen.getByRole('textbox', { name: 'Name' })
      expect(field).toHaveAttribute('aria-invalid', 'true')
      expect(field).not.toHaveAttribute('aria-describedby')
    })
  })

  it('takes part in native form submission', async () => {
    const onSubmit = vi.fn((event) => {
      event.preventDefault()
      return Object.fromEntries(new FormData(event.currentTarget))
    })
    const user = userEvent.setup()
    render(
      <form onSubmit={onSubmit}>
        <Input label="Email" name="email" defaultValue="a@b.test" />
        <button type="submit">Go</button>
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(onSubmit.mock.results[0].value).toEqual({ email: 'a@b.test' })
  })

  it('forwards a ref to the native input', () => {
    const ref = createRef()
    render(<Input label="Name" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
