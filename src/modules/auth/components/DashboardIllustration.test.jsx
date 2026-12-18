import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import DashboardIllustration from '@/modules/auth/components/DashboardIllustration'

describe('DashboardIllustration', () => {
  it('renders nothing until the exported asset is supplied', () => {
    const { container } = render(<DashboardIllustration />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders the supplied asset as a decorative image', () => {
    const { container } = render(<DashboardIllustration src="/dash.svg" />)
    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', '/dash.svg')
    expect(image).toHaveAttribute('alt', '')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})

describe('DashboardIllustration with layers', () => {
  const layers = {
    base: '/base.webp',
    sprites: Object.fromEntries(
      ['s1', 's2', 's3', 's4', 'checklist', 'milestone', 'sparkle'].map(
        (id) => [id, `/${id}.webp`],
      ),
    ),
  }

  it('is decorative and builds the picture from the base and sprites', () => {
    const { container } = render(<DashboardIllustration layers={layers} />)
    const root = container.firstElementChild
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root.querySelector('.illo-base')).toHaveAttribute(
      'src',
      '/base.webp',
    )
    expect(root.querySelectorAll('.illo-item img')).toHaveLength(7)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('keeps the picture ratio and counts up to the Figma values', () => {
    const { container } = render(<DashboardIllustration layers={layers} />)
    expect(container.firstElementChild.style.aspectRatio).toBe('1854 / 1356')
    const values = [...container.querySelectorAll('.illo-count')].map((n) =>
      n.style.getPropertyValue('--to'),
    )
    expect(values).toEqual(['72', '12', '9', '3', '2'])
    expect(container.querySelectorAll('.illo-check')).toHaveLength(3)
    expect(container.querySelectorAll('.illo-bar')).toHaveLength(5)
  })
})
