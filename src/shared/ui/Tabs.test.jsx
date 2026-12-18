import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import Tabs from '@/shared/ui/Tabs'

const TABS = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'three', label: 'Three' },
]

function Harness({ initial = 'one' }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Tabs
        label="Sections"
        tabs={TABS}
        value={value}
        onChange={setValue}
        idPrefix="t"
      />
      <div role="tabpanel" id="t-panel" aria-labelledby={`t-tab-${value}`}>
        panel {value}
      </div>
    </>
  )
}

describe('Tabs', () => {
  it('is a labelled tab list with one selected, focusable tab', () => {
    render(<Harness initial="two" />)
    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeVisible()
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ])
    expect(tabs.map((t) => t.tabIndex)).toEqual([-1, 0, -1]) // roving tab stop
    expect(tabs[1]).toHaveAttribute('aria-controls', 't-panel')
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Two')
  })

  it('selects on click', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('tab', { name: 'Three' }))
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('panel three')
  })

  it('moves and selects with the arrow keys, Home and End, wrapping', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    screen.getByRole('tab', { name: 'One' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()
    await user.keyboard('{ArrowRight}') // wraps to the first
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}') // wraps to the last
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'One' })).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent('panel one')
  })
})
