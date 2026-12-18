import {
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ProjectListPreviewPage from '@/dev/project-list/ProjectListPreviewPage'

// The Calendar view on the preview's data (sample "today" is 2026-01-16). It
// shows the same items as the List, so every change is checked in the List too.
const open = (query = '?view=calendar') =>
  render(
    <MemoryRouter initialEntries={[`/${query}`]}>
      <ProjectListPreviewPage />
    </MemoryRouter>,
  )
const tab = (name) => screen.getByRole('tab', { name })
const bar = (name) =>
  screen.getByRole('button', { name: new RegExp(`^${name}`) })
const dueText = (name) => bar(name).getAttribute('aria-label')

beforeEach(() => {
  // jsdom has no layout: a week row is 700 px wide, so a column is 100 px
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 700,
    height: 100,
    right: 700,
    bottom: 100,
    x: 0,
    y: 0,
  })
})
afterEach(() => vi.restoreAllMocks())

describe('Calendar view', () => {
  it('opens on the month of today, with tasks on their days and overdue marked', () => {
    open()
    expect(tab('Calendar')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'January 2026' })).toBeVisible()
    expect(dueText('Logo Design')).toMatch(/due Jan 17/)
    // Setup Project Structure was due Jan 16 and is Done (not overdue); Logo concepts, Jan 15, is a subtask (hidden)
    expect(screen.queryByRole('button', { name: /^Logo concepts/ })).toBeNull()
    expect(dueText('Wireframe Review')).not.toMatch(/overdue/)
  })

  it('navigates: Today, Previous, Next, the month and year picker, and Week', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('button', { name: 'February 2026' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: /^Regression Testing/ }),
    ).toBeVisible() // Feb 2
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(screen.getByRole('button', { name: 'December 2025' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('button', { name: 'January 2026' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'January 2026' }))
    fireEvent.change(screen.getByLabelText('Go to date'), {
      target: { value: '2026-03-10' },
    })
    expect(screen.getByRole('button', { name: 'March 2026' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Today' }))
    await user.click(screen.getByRole('button', { name: 'Week' }))
    expect(
      screen.getByRole('button', { name: /Jan 11 – Jan 17, 2026/ }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Next week' }))
    expect(
      screen.getByRole('button', { name: /Jan 18 – Jan 24, 2026/ }),
    ).toBeVisible()
  })

  it('adds a task on the clicked day, and it appears in the List with that due date', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Add task on Jan 22' }))
    const dialog = screen.getByRole('dialog', { name: 'Add task' })
    await user.type(within(dialog).getByLabelText('Task name'), 'Ship calendar')
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    expect(dueText('Ship calendar')).toMatch(/due Jan 22/)

    await user.click(tab('List'))
    const grid = screen.getByRole('treegrid')
    expect(within(grid).getByText('Ship calendar')).toBeVisible()
    expect(within(grid).getAllByText('Jan 22').length).toBeGreaterThan(0)
  })

  it('reschedules by dragging to another day, and the List shows the new date', async () => {
    const user = userEvent.setup()
    open()
    const logo = bar('Logo Design') // due Sat Jan 17: column 6 of its week
    const week = logo.closest('div[class*="min-h-28"]')
    const at = (type, target, x) => {
      const event = createEvent[type](target, {
        dataTransfer: { setData() {}, dropEffect: '' },
      })
      Object.defineProperty(event, 'clientX', { value: x })
      fireEvent(target, event)
    }
    at('dragStart', logo, 650)
    at('dragOver', week, 150) // column 1: Mon Jan 12
    at('drop', week, 150)
    expect(dueText('Logo Design')).toMatch(/due Jan 12/)
    await user.click(tab('List'))
    expect(
      within(screen.getByRole('treegrid')).getAllByText('Jan 12').length,
    ).toBeGreaterThan(0)
  })

  it('reschedules from the keyboard with Alt + arrow keys', async () => {
    const user = userEvent.setup()
    open()
    bar('Logo Design').focus()
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}')
    expect(dueText('Logo Design')).toMatch(/due Jan 18/)
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(dueText('Logo Design')).toMatch(/due Jan 25/)
  })

  it('opens the existing Task Details panel from a task', async () => {
    const user = userEvent.setup()
    open()
    await user.click(bar('Logo Design'))
    expect(screen.getByRole('dialog', { name: /Logo Design/ })).toBeVisible()
  })

  it('lists unscheduled tasks and schedules one from its menu', async () => {
    const user = userEvent.setup()
    open()
    // a task with no date: add it in the List first
    await user.click(tab('List'))
    await user.click(screen.getByRole('button', { name: 'Add task' }))
    const dialog = screen.getByRole('dialog', { name: 'Add task' })
    await user.type(within(dialog).getByLabelText('Task name'), 'Plan launch')
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    await user.click(tab('Calendar'))
    const panel = screen.getByRole('complementary', {
      name: 'Unscheduled tasks',
    })
    expect(within(panel).getByText('Plan launch')).toBeVisible()
    await user.click(
      within(panel).getByRole('button', { name: 'Schedule Plan launch' }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Tomorrow' }))
    expect(dueText('Plan launch')).toMatch(/due Jan 17/)
    // Once all unscheduled tasks are scheduled, the Unscheduled panel hides automatically
    expect(
      screen.queryByRole('complementary', { name: 'Unscheduled tasks' }),
    ).toBeNull()
  })

  it('filters by section, hides completed tasks, shows subtasks, and colors by option', async () => {
    const user = userEvent.setup()
    open()
    await user.selectOptions(screen.getByLabelText('Section'), 'Development')
    expect(screen.queryByRole('button', { name: /^Logo Design/ })).toBeNull()
    expect(bar('Setup Project Structure')).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Section'), '')
    await user.click(screen.getByLabelText('Subtasks'))
    const completed = () => document.querySelectorAll('button.opacity-60')
    expect(completed().length).toBeGreaterThan(0) // the completed subtask
    await user.click(screen.getByLabelText('Completed tasks'))
    expect(completed()).toHaveLength(0)
    await user.selectOptions(screen.getByLabelText('Color by'), 'priority')
    expect(bar('Logo Design').className).toMatch(/bg-danger-subtle/) // Urgent: red
  })
})
