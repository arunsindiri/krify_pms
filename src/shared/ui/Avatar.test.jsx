import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Avatar from '@/shared/ui/Avatar'

describe('Avatar', () => {
  it('shows the image, labelled by name, with the image itself hidden from assistive technology', () => {
    const { container } = render(<Avatar src="/a.png" name="Asha Singh" />)
    const avatar = screen.getByRole('img', { name: 'Asha Singh' })
    const image = container.querySelector('img')
    expect(avatar).toContainElement(image)
    expect(image).toHaveAttribute('src', '/a.png')
    expect(image).toHaveAttribute('alt', '')
  })

  it('shows initials from the first two words when there is no image', () => {
    render(<Avatar name="Neha Priya Patel" />)
    expect(
      screen.getByRole('img', { name: 'Neha Priya Patel' }),
    ).toHaveTextContent('NP')
  })

  it('handles single names, extra spaces, lower case and emoji', () => {
    const { rerender } = render(<Avatar name="vikram" />)
    expect(screen.getByRole('img')).toHaveTextContent('V')
    rerender(<Avatar name="  rohit   kumar  " />)
    expect(screen.getByRole('img')).toHaveTextContent('RK')
    rerender(<Avatar name="😀 Smile" />)
    expect(screen.getByRole('img')).toHaveTextContent('😀S')
  })

  it('lets the caller override the initials', () => {
    render(<Avatar name="Guna Sekhar" initials="GS2" />)
    expect(screen.getByRole('img', { name: 'Guna Sekhar' })).toHaveTextContent(
      'GS2',
    )
  })

  it('falls back to initials when the image fails to load', () => {
    const { container } = render(<Avatar src="/broken.png" name="Asha Singh" />)
    fireEvent.error(container.querySelector('img'))
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Asha Singh' })).toHaveTextContent(
      'AS',
    )
  })

  it('tries again when the src changes after a failure', () => {
    const { container, rerender } = render(
      <Avatar src="/broken.png" name="Asha Singh" />,
    )
    fireEvent.error(container.querySelector('img'))
    expect(container.querySelector('img')).not.toBeInTheDocument()
    rerender(<Avatar src="/fixed.png" name="Asha Singh" />)
    expect(container.querySelector('img')).toHaveAttribute('src', '/fixed.png')
  })

  it('falls back to initials when src is empty', () => {
    const { container } = render(<Avatar src="" name="Asha Singh" />)
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveTextContent('AS')
  })

  it('is hidden from assistive technology when decorative', () => {
    const { container } = render(<Avatar name="Asha Singh" decorative />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('has no role or label without a name, and an empty circle without initials', () => {
    const { container } = render(<Avatar />)
    const avatar = container.firstChild
    expect(avatar).not.toHaveAttribute('role')
    expect(avatar).not.toHaveAttribute('aria-label')
    expect(avatar).toHaveTextContent('')
  })

  it.each([
    ['sm', ['size-5', 'text-[10px]']],
    ['md', ['size-8', 'text-xs']],
    [undefined, ['size-8']],
    ['xl', ['size-8']],
  ])('uses the size classes for size %s', (size, classes) => {
    const { container } = render(<Avatar name="A B" size={size} />)
    expect(container.firstChild).toHaveClass(...classes, 'rounded-full')
  })

  it('appends className', () => {
    const { container } = render(<Avatar name="A B" className="ring-2" />)
    expect(container.firstChild).toHaveClass('ring-2')
  })
})
