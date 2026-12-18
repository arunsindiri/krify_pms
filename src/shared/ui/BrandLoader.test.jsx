import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import BrandLoader from '@/shared/ui/BrandLoader'

describe('BrandLoader', () => {
  it('announces the default loading label via role="status"', () => {
    render(<BrandLoader />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('announces a custom label and optional visible message', () => {
    render(<BrandLoader label="Checking your session" message="Signing in…" />)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Signing in…')
  })

  it('renders the 3 Krify brand logo strokes with #0052FF', () => {
    const { container } = render(<BrandLoader size="lg" />)
    const paths = container.querySelectorAll('svg path')
    expect(paths).toHaveLength(3)
    for (const path of paths) {
      expect(path).toHaveAttribute('fill', '#0052FF')
    }
  })

  it('supports sm, md, and lg size variants', () => {
    const svgClass = (size) => {
      const { container, unmount } = render(
        <BrandLoader size={size} decorative />,
      )
      const cls = container.querySelector('svg').getAttribute('class')
      unmount()
      return cls
    }
    const [sm, md, lg] = [svgClass('sm'), svgClass('md'), svgClass('lg')]
    expect(new Set([sm, md, lg]).size).toBe(3)
    expect(sm).toContain('size-7')
    expect(md).toContain('size-12')
    expect(lg).toContain('size-16')
  })

  it('renders fullScreen mode with min-h-dvh', () => {
    render(<BrandLoader fullScreen size="lg" label="Loading application" />)
    const status = screen.getByRole('status')
    expect(status.className).toContain('min-h-dvh')
    expect(status).toHaveTextContent('Loading application')
  })

  it('is hidden from assistive technology when decorative', () => {
    const { container } = render(<BrandLoader decorative />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})
