import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import AppHeader from '@/app/layouts/AppHeader'

const person = { name: 'Asha Singh' }

describe('AppHeader', () => {
  it('renders a banner landmark with the default brand and tagline', () => {
    render(<AppHeader />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByText('Krify PMS')).toBeInTheDocument()
    expect(screen.getByText('Project management system')).toBeInTheDocument()
  })

  it('uses a custom brand name and omits an empty tagline', () => {
    render(<AppHeader brandName="Acme" tagline="" />)
    expect(screen.getByText('Acme')).toBeInTheDocument()
    expect(screen.queryByText('Krify PMS')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Project management system'),
    ).not.toBeInTheDocument()
  })

  it('renders no controls when no callbacks are provided', () => {
    render(<AppHeader />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
  })

  describe('search', () => {
    it('is a labelled search landmark with a placeholder', () => {
      render(<AppHeader onSearch={() => {}} />)
      const field = screen.getByRole('searchbox', { name: 'Search' })
      expect(screen.getByRole('search')).toBeInTheDocument()
      expect(field).toHaveAttribute(
        'placeholder',
        'Search projects, tasks, people...',
      )
    })

    it('supports a custom label and placeholder', () => {
      render(
        <AppHeader
          onSearch={() => {}}
          searchLabel="Find"
          searchPlaceholder="Type here"
        />,
      )
      expect(screen.getByRole('searchbox', { name: 'Find' })).toHaveAttribute(
        'placeholder',
        'Type here',
      )
    })

    it('submits the trimmed query with Enter', async () => {
      const actor = userEvent.setup()
      const onSearch = vi.fn()
      render(<AppHeader onSearch={onSearch} />)
      await actor.type(screen.getByRole('searchbox'), '  roadmap  {Enter}')
      expect(onSearch).toHaveBeenCalledTimes(1)
      expect(onSearch).toHaveBeenCalledWith('roadmap')
    })

    it('does not call back until submitted', async () => {
      const actor = userEvent.setup()
      const onSearch = vi.fn()
      render(<AppHeader onSearch={onSearch} />)
      await actor.type(screen.getByRole('searchbox'), 'abc')
      expect(onSearch).not.toHaveBeenCalled()
    })
  })

  describe('action buttons', () => {
    it('names each icon-only button and hides the icons from assistive technology', () => {
      render(
        <AppHeader
          onNotificationsClick={() => {}}
          onInviteClick={() => {}}
          onHelpClick={() => {}}
        />,
      )
      for (const name of ['Notifications', 'Invite member', 'Help']) {
        const button = screen.getByRole('button', { name })
        expect(button.querySelector('svg')).toHaveAttribute(
          'aria-hidden',
          'true',
        )
      }
    })

    it('calls the matching callback when activated by click and keyboard', async () => {
      const actor = userEvent.setup()
      const onNotificationsClick = vi.fn()
      const onInviteClick = vi.fn()
      const onHelpClick = vi.fn()
      render(
        <AppHeader
          onNotificationsClick={onNotificationsClick}
          onInviteClick={onInviteClick}
          onHelpClick={onHelpClick}
        />,
      )
      await actor.click(screen.getByRole('button', { name: 'Notifications' }))
      await actor.click(screen.getByRole('button', { name: 'Invite member' }))
      screen.getByRole('button', { name: 'Help' }).focus()
      await actor.keyboard('{Enter}')
      expect(onNotificationsClick).toHaveBeenCalledTimes(1)
      expect(onInviteClick).toHaveBeenCalledTimes(1)
      expect(onHelpClick).toHaveBeenCalledTimes(1)
    })

    it('only renders the buttons whose callbacks are provided', () => {
      render(<AppHeader onHelpClick={() => {}} />)
      expect(screen.getAllByRole('button')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument()
    })

    it('announces unread notifications in text, not only with the dot', () => {
      render(
        <AppHeader onNotificationsClick={() => {}} hasUnreadNotifications />,
      )
      expect(
        screen.getByRole('button', { name: 'Notifications, unread' }),
      ).toBeInTheDocument()
    })
  })

  describe('account button', () => {
    it('shows initials and is named after the user', () => {
      render(<AppHeader user={person} onAccountClick={() => {}} />)
      const button = screen.getByRole('button', { name: 'Account: Asha Singh' })
      expect(button).toHaveTextContent('AS')
    })

    it('uses a single initial for a one-word name', () => {
      render(<AppHeader user={{ name: 'madonna' }} onAccountClick={() => {}} />)
      expect(
        screen.getByRole('button', { name: 'Account: madonna' }),
      ).toHaveTextContent('M')
    })

    it('shows a decorative photo when an avatar URL is provided', () => {
      render(
        <AppHeader
          user={{ name: 'Asha Singh', avatarUrl: '/asha.png' }}
          onAccountClick={() => {}}
        />,
      )
      const button = screen.getByRole('button', { name: 'Account: Asha Singh' })
      expect(button).not.toHaveTextContent('AS')
      const image = button.querySelector('img')
      expect(image).toHaveAttribute('src', '/asha.png')
      expect(image).toHaveAttribute('alt', '')
    })

    it('shows the role under the name and includes it in the button name', () => {
      render(
        <AppHeader
          user={{ name: 'Asha Singh', role: 'Org Admin' }}
          onAccountClick={() => {}}
        />,
      )
      const button = screen.getByRole('button', {
        name: 'Account: Asha Singh, Org Admin',
      })
      expect(button).toHaveTextContent('Asha Singh')
      expect(button).toHaveTextContent('Org Admin')
    })

    it('shows no role line when the backend gave none', () => {
      render(
        <AppHeader user={{ name: 'Asha Singh' }} onAccountClick={() => {}} />,
      )
      expect(
        screen.getByRole('button', { name: 'Account: Asha Singh' }),
      ).not.toHaveTextContent('Org')
    })

    it('calls onAccountClick', async () => {
      const actor = userEvent.setup()
      const onAccountClick = vi.fn()
      render(<AppHeader user={person} onAccountClick={onAccountClick} />)
      await actor.click(screen.getByRole('button'))
      expect(onAccountClick).toHaveBeenCalledTimes(1)
    })

    it('is not rendered without a user or without a callback', () => {
      const { rerender } = render(<AppHeader onAccountClick={() => {}} />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      rerender(<AppHeader user={person} />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('unavailable controls', () => {
    it('are not shown by default', () => {
      render(<AppHeader />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    })

    it('shows every control as a named, disabled, handler-free control when requested', () => {
      render(<AppHeader showUnavailableControls />)
      for (const name of [
        'Notifications, not available yet',
        'Invite member, not available yet',
        'Help, not available yet',
        'Account, not available yet',
      ]) {
        const button = screen.getByRole('button', { name })
        expect(button).toBeDisabled()
        expect(button.querySelector('svg')).toHaveAttribute(
          'aria-hidden',
          'true',
        )
      }
      const search = screen.getByRole('searchbox', {
        name: 'Search, not available yet',
      })
      expect(search).toBeDisabled()
      expect(search).toHaveAttribute(
        'placeholder',
        'Search projects, tasks, people...',
      )
    })

    it('does not expose an unusable search landmark', () => {
      render(<AppHeader showUnavailableControls />)
      expect(screen.queryByRole('search')).not.toBeInTheDocument()
    })

    it('invents no data: no unread dot, name, initials or avatar', () => {
      const { container } = render(<AppHeader showUnavailableControls />)
      expect(container.querySelector('img')).toBeNull()
      expect(screen.queryByText(/unread/i)).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /^Account: / }),
      ).not.toBeInTheDocument()
      for (const button of screen.getAllByRole('button')) {
        expect(button.textContent).toBe('')
      }
    })

    it('are skipped by the keyboard', async () => {
      const actor = userEvent.setup()
      render(<AppHeader showUnavailableControls onMenuClick={() => {}} />)
      await actor.tab()
      expect(
        screen.getByRole('button', { name: 'Navigation menu' }),
      ).toHaveFocus()
      await actor.tab()
      expect(document.body).toHaveFocus()
    })

    it('leave a control with a callback fully functional', async () => {
      const actor = userEvent.setup()
      const onHelpClick = vi.fn()
      const onSearch = vi.fn()
      render(
        <AppHeader
          showUnavailableControls
          onHelpClick={onHelpClick}
          onSearch={onSearch}
        />,
      )
      await actor.click(screen.getByRole('button', { name: 'Help' }))
      expect(onHelpClick).toHaveBeenCalledTimes(1)
      expect(
        screen.queryByRole('button', { name: 'Help, not available yet' }),
      ).not.toBeInTheDocument()
      await actor.type(
        screen.getByRole('searchbox', { name: 'Search' }),
        'q{Enter}',
      )
      expect(onSearch).toHaveBeenCalledWith('q')
      expect(screen.getByRole('search')).toBeInTheDocument()
      expect(
        screen.getByRole('button', {
          name: 'Notifications, not available yet',
        }),
      ).toBeDisabled()
    })

    it('show a generic unavailable account control even when a user lacks a callback', () => {
      render(
        <AppHeader showUnavailableControls user={{ name: 'Asha Singh' }} />,
      )
      expect(
        screen.getByRole('button', { name: 'Account, not available yet' }),
      ).toBeDisabled()
      expect(screen.queryByText('AS')).not.toBeInTheDocument()
    })

    it('are replaced by the functional account button when it is available', () => {
      render(
        <AppHeader
          showUnavailableControls
          user={{ name: 'Asha Singh' }}
          onAccountClick={() => {}}
        />,
      )
      expect(
        screen.getByRole('button', { name: 'Account: Asha Singh' }),
      ).toBeEnabled()
      expect(
        screen.queryByRole('button', { name: 'Account, not available yet' }),
      ).not.toBeInTheDocument()
    })

    it('use the unread name and dot only for a functional notifications button', () => {
      render(
        <AppHeader
          showUnavailableControls
          hasUnreadNotifications
          onNotificationsClick={() => {}}
        />,
      )
      expect(
        screen.getByRole('button', { name: 'Notifications, unread' }),
      ).toBeEnabled()
    })
  })

  describe('navigation menu button', () => {
    it('is not rendered without a callback', () => {
      render(<AppHeader />)
      expect(
        screen.queryByRole('button', { name: 'Navigation menu' }),
      ).not.toBeInTheDocument()
    })

    it('is a named, collapsed toggle that controls the supplied panel', () => {
      render(<AppHeader onMenuClick={() => {}} menuControlsId="panel" />)
      const button = screen.getByRole('button', { name: 'Navigation menu' })
      expect(button).toHaveAttribute('aria-expanded', 'false')
      expect(button).toHaveAttribute('aria-controls', 'panel')
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    })

    it('reflects the open state', () => {
      render(<AppHeader onMenuClick={() => {}} isMenuOpen />)
      expect(
        screen.getByRole('button', { name: 'Navigation menu' }),
      ).toHaveAttribute('aria-expanded', 'true')
    })

    it('calls the callback by click and keyboard and is the first tab stop', async () => {
      const actor = userEvent.setup()
      const onMenuClick = vi.fn()
      render(<AppHeader onMenuClick={onMenuClick} onSearch={() => {}} />)
      await actor.tab()
      expect(
        screen.getByRole('button', { name: 'Navigation menu' }),
      ).toHaveFocus()
      await actor.keyboard('{Enter}')
      await actor.click(screen.getByRole('button', { name: 'Navigation menu' }))
      expect(onMenuClick).toHaveBeenCalledTimes(2)
    })
  })

  it('keeps a logical tab order: search, then actions, then account', async () => {
    const actor = userEvent.setup()
    render(
      <AppHeader
        onSearch={() => {}}
        onNotificationsClick={() => {}}
        onInviteClick={() => {}}
        onHelpClick={() => {}}
        user={person}
        onAccountClick={() => {}}
      />,
    )
    const order = []
    for (let i = 0; i < 5; i += 1) {
      await actor.tab()
      order.push(
        document.activeElement.getAttribute('aria-label') ??
          document.activeElement.tagName,
      )
    }
    expect(order).toEqual([
      'Search',
      'Notifications',
      'Invite member',
      'Help',
      'Account: Asha Singh',
    ])
  })
})
