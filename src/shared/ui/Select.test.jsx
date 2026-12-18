import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Select from '@/shared/ui/Select'

const options = (
  <>
    <option value="a">Alpha</option>
    <option value="b">Beta</option>
    <option value="c" disabled>
      Gamma
    </option>
    <optgroup label="Group">
      <option value="d">Delta</option>
    </optgroup>
  </>
)

function Controlled() {
  const [value, setValue] = useState('b')
  return (
    <>
      <Select
        label="Letter"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      >
        {options}
      </Select>
      <output>{value}</output>
    </>
  )
}

describe('Select', () => {
  it('is a native select labelled by its visible label', () => {
    render(<Select label="Letter">{options}</Select>)
    expect(screen.getByRole('combobox', { name: 'Letter' })).toBeInstanceOf(
      HTMLSelectElement,
    )
  })

  it('renders native options and option groups', () => {
    render(<Select label="Letter">{options}</Select>)
    const select = screen.getByRole('combobox', { name: 'Letter' })
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta'])
    expect(select.querySelectorAll('optgroup')).toHaveLength(1)
  })

  it('supports disabled options', () => {
    render(<Select label="Letter">{options}</Select>)
    expect(screen.getByRole('option', { name: 'Gamma' })).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Alpha' })).toBeEnabled()
  })

  it('selects an option and fires a native change event', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Select label="Letter" onChange={onChange}>
        {options}
      </Select>,
    )
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Letter' }),
      'Beta',
    )
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('b')
  })

  it('works uncontrolled with defaultValue', () => {
    render(
      <Select label="Letter" defaultValue="d">
        {options}
      </Select>,
    )
    expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('d')
  })

  it('works controlled', async () => {
    const user = userEvent.setup()
    render(<Controlled />)
    expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('b')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Letter' }),
      'a',
    )
    expect(screen.getByRole('status')).toHaveTextContent('a')
  })

  it('does not allow selecting a disabled option', async () => {
    const user = userEvent.setup()
    render(
      <Select label="Letter" defaultValue="a">
        {options}
      </Select>,
    )
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Letter' }),
      'c',
    )
    expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('a')
  })

  it('generates unique ids and respects an explicit id', () => {
    render(
      <>
        <Select label="One">{options}</Select>
        <Select label="Two">{options}</Select>
        <Select label="Three" id="custom">
          {options}
        </Select>
      </>,
    )
    expect(screen.getByRole('combobox', { name: 'One' }).id).not.toBe(
      screen.getByRole('combobox', { name: 'Two' }).id,
    )
    expect(screen.getByRole('combobox', { name: 'Three' })).toHaveAttribute(
      'id',
      'custom',
    )
  })

  it('supports required and disabled natively', () => {
    render(
      <>
        <Select label="Needed" required>
          {options}
        </Select>
        <Select label="Off" disabled>
          {options}
        </Select>
      </>,
    )
    expect(screen.getByRole('combobox', { name: 'Needed' })).toBeRequired()
    expect(screen.getByRole('combobox', { name: 'Off' })).toBeDisabled()
  })

  it('describes the control with helper and error text and marks it invalid', () => {
    render(
      <Select label="Letter" helperText="Pick one" error="Choose a value">
        {options}
      </Select>,
    )
    const select = screen.getByRole('combobox', { name: 'Letter' })
    expect(select).toBeInvalid()
    expect(select).toHaveAccessibleDescription('Pick one Choose a value')
  })

  it('takes part in native form submission', async () => {
    const onSubmit = vi.fn((event) => {
      event.preventDefault()
      return Object.fromEntries(new FormData(event.currentTarget))
    })
    const user = userEvent.setup()
    render(
      <form onSubmit={onSubmit}>
        <Select label="Letter" name="letter" defaultValue="b">
          {options}
        </Select>
        <button type="submit">Go</button>
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(onSubmit.mock.results[0].value).toEqual({ letter: 'b' })
  })

  it('forwards a ref to the native select', () => {
    const ref = createRef()
    render(
      <Select label="Letter" ref={ref}>
        {options}
      </Select>,
    )
    expect(ref.current).toBeInstanceOf(HTMLSelectElement)
  })
})
