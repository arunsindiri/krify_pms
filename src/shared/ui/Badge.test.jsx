import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Badge from '@/shared/ui/Badge'

describe('Badge', () => {
  it('renders its content as an inline label', () => {
    render(<Badge>On Time</Badge>)
    const badge = screen.getByText('On Time')
    expect(badge.tagName).toBe('SPAN')
    expect(badge).toHaveClass('inline-flex', 'rounded-full', 'border')
  })

  it('defaults to the neutral variant', () => {
    render(<Badge>Draft</Badge>)
    expect(screen.getByText('Draft')).toHaveClass(
      'bg-page',
      'text-fg-secondary',
    )
  })

  it.each([
    ['neutral', ['bg-page', 'text-fg-secondary']],
    ['brand', ['bg-brand-subtle', 'text-brand']],
    ['success', ['bg-success-subtle', 'text-success']],
    ['warning', ['bg-warning-subtle', 'text-warning']],
    ['danger', ['bg-danger-subtle', 'text-danger']],
  ])('renders the %s variant with semantic tokens only', (variant, classes) => {
    render(<Badge variant={variant}>{variant}</Badge>)
    const badge = screen.getByText(variant)
    expect(badge).toHaveClass(...classes)
    expect(badge.className).not.toMatch(/#[0-9a-f]{3,6}|\[#/i)
  })

  it('falls back to neutral for an unknown variant', () => {
    render(<Badge variant="purple">Tag</Badge>)
    expect(screen.getByText('Tag')).toHaveClass('bg-page')
  })

  it('wraps long text instead of clipping it, and never overflows its parent', () => {
    render(<Badge>A very long status label that must wrap</Badge>)
    expect(screen.getByText(/very long status/)).toHaveClass(
      'break-words',
      'max-w-full',
    )
  })

  it('composes an icon with text and appends className and other props', () => {
    render(
      <Badge className="ml-2" title="Due soon">
        <svg data-testid="dot" aria-hidden="true" />
        At Risk
      </Badge>,
    )
    const badge = screen.getByTitle('Due soon')
    expect(badge).toHaveClass('ml-2', 'inline-flex')
    expect(badge).toHaveTextContent('At Risk')
    expect(screen.getByTestId('dot')).toHaveAttribute('aria-hidden', 'true')
  })

  it('has no role of its own: the text is the content', () => {
    render(<Badge variant="danger">Delayed</Badge>)
    expect(screen.getByText('Delayed')).not.toHaveAttribute('role')
  })
})
