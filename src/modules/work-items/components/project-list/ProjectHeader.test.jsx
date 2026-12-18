import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import ProjectHeader from '@/modules/work-items/components/project-list/ProjectHeader'

function renderHeader(props = {}) {
  return render(
    <MemoryRouter>
      <ProjectHeader
        project={{
          id: 'p-1',
          code: 'MOB',
          name: 'Mobile App',
          spaceName: 'Engineering',
          spaceTo: '/spaces/s-1',
          favorite: false,
          members: [],
        }}
        menuItems={[{ id: 'rename', label: 'Rename', onSelect: vi.fn() }]}
        onFavorite={vi.fn()}
        onShare={vi.fn()}
        onCustomize={vi.fn()}
        canRename
        onRename={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  )
}

describe('ProjectHeader inline rename', () => {
  it('auto-focuses, saves on Enter/blur, cancels on Escape, and surfaces errors', async () => {
    const user = userEvent.setup()
    const onRename = vi.fn().mockResolvedValue(undefined)
    const onFavorite = vi.fn()
    renderHeader({ onRename, onFavorite })

    // Escape cancels without saving
    await user.click(screen.getByRole('button', { name: 'Mobile App' }))
    const input = screen.getByLabelText('Rename project')
    expect(input).toHaveFocus()
    await user.clear(input)
    await user.type(input, 'Ignored{Escape}')
    expect(onRename).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Mobile App' })).toBeVisible()

    // Enter saves
    await user.click(screen.getByRole('button', { name: 'Mobile App' }))
    const input2 = screen.getByLabelText('Rename project')
    await user.clear(input2)
    await user.type(input2, 'Mobile App v2{Enter}')
    await waitFor(() => {
      expect(onRename).toHaveBeenCalledWith('Mobile App v2')
    })

    // Dropdown arrow and favorite star preserve their own click actions
    await user.click(screen.getByRole('button', { name: 'Add to favorites' }))
    expect(onFavorite).toHaveBeenCalledTimes(1)
    expect(screen.queryByLabelText('Rename project')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Project actions' }))
    expect(screen.getByRole('menu', { name: 'Project actions' })).toBeVisible()
    expect(screen.queryByLabelText('Rename project')).toBeNull()
  })

  it('shows inline error if saving rejects and disables rename when canRename is false', async () => {
    const user = userEvent.setup()
    const failingRename = vi
      .fn()
      .mockRejectedValue(new Error('Name already exists'))
    const { unmount } = renderHeader({ onRename: failingRename })

    await user.click(screen.getByRole('button', { name: 'Mobile App' }))
    const input = screen.getByLabelText('Rename project')
    await user.clear(input)
    await user.type(input, 'Taken{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Name already exists',
    )
    unmount()

    renderHeader({ canRename: false })
    expect(screen.queryByRole('button', { name: 'Mobile App' })).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Mobile App',
    )
  })
})
