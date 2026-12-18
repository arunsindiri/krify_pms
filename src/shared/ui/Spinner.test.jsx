import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Button from '@/shared/ui/Button'
import Spinner from '@/shared/ui/Spinner'

describe('Spinner', () => {
  it('is announced as a status with default loading text when standalone', () => {
    render(<Spinner />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('uses a custom label', () => {
    render(<Spinner label="Loading projects" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading projects')
  })

  it('is hidden from assistive technology when decorative', () => {
    const { container } = render(<Spinner decorative />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    expect(container).not.toHaveTextContent('Loading')
  })

  it('renders a visually distinct ring for each supported size', () => {
    const ring = (size) => {
      const { container, unmount } = render(<Spinner size={size} decorative />)
      const className = container.firstChild.className
      unmount()
      return className
    }
    const [sm, md, lg] = [ring('sm'), ring('md'), ring('lg')]
    expect(new Set([sm, md, lg]).size).toBe(3)
  })

  it('falls back to the medium size for an unknown size', () => {
    const { container: unknown } = render(<Spinner size="huge" decorative />)
    const { container: medium } = render(<Spinner size="md" decorative />)
    expect(unknown.firstChild.className).toBe(medium.firstChild.className)
  })

  it('appends a custom className', () => {
    const { container } = render(
      <Spinner decorative className="text-red-600" />,
    )
    expect(container.firstChild).toHaveClass('text-red-600')
  })

  it('is not announced a second time inside a loading Button', () => {
    render(<Button isLoading>Saving</Button>)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Saving' })).toBeInTheDocument()
  })
})
