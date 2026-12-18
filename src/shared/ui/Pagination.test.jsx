import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Pagination from '@/shared/ui/Pagination'

const base = { pageSize: 50, rangeStart: 1, rangeEnd: 50, itemLabel: 'members' }

describe('Pagination (cursor mode)', () => {
  it('shows the range without inventing a total or page numbers', () => {
    render(<Pagination {...base} hasNext />)
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeVisible()
    expect(screen.getByText('Showing 1 – 50 members')).toBeVisible()
    expect(screen.queryByText(/ of /)).toBeNull()
    expect(screen.queryByRole('button', { name: /^Page \d/ })).toBeNull()
  })

  it('navigates only where the backend allows, and reports clicks', async () => {
    const user = userEvent.setup()
    const onPrevious = vi.fn()
    const onNext = vi.fn()
    const { rerender } = render(
      <Pagination {...base} hasNext onPrevious={onPrevious} onNext={onNext} />,
    )
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onNext).toHaveBeenCalledTimes(1)
    rerender(
      <Pagination
        {...base}
        rangeStart={51}
        rangeEnd={62}
        hasPrevious
        onPrevious={onPrevious}
        onNext={onNext}
      />,
    )
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled() // last page
    await user.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(onPrevious).toHaveBeenCalledTimes(1)
  })

  it('shows "of N" only when a total is given', () => {
    render(
      <Pagination
        {...base}
        rangeStart={51}
        rangeEnd={62}
        totalCount={62}
        hasPrevious
      />,
    )
    expect(screen.getByText('Showing 51 – 62 of 62 members')).toBeVisible()
  })

  it('says so when there are no results', () => {
    render(<Pagination {...base} rangeStart={0} rangeEnd={0} />)
    expect(screen.getByText('No members')).toBeVisible()
  })

  it('offers a page-size select that reports the new size, including a size outside the options', async () => {
    const user = userEvent.setup()
    const onPageSizeChange = vi.fn()
    render(
      <Pagination
        {...base}
        pageSize={30}
        onPageSizeChange={onPageSizeChange}
      />,
    )
    const select = screen.getByRole('combobox')
    expect([...select.options].map((o) => o.textContent)).toEqual([
      '10 per page',
      '25 per page',
      '30 per page',
      '50 per page',
      '100 per page',
    ])
    await user.selectOptions(select, '100')
    expect(onPageSizeChange).toHaveBeenCalledWith(100)
  })

  it('has no page-size select without a handler', () => {
    render(<Pagination {...base} />)
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('disables navigation and the page size while a page loads', () => {
    render(
      <Pagination
        {...base}
        hasNext
        hasPrevious
        isLoading
        onPageSizeChange={() => {}}
      />,
    )
    expect(screen.getByRole('navigation')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('combobox')).toBeDisabled()
    expect(screen.getByText('Loading page')).toBeInTheDocument()
  })
})

describe('Pagination (current page chip)', () => {
  it('marks the page being shown without listing other pages or a total', () => {
    render(<Pagination {...base} hasNext currentPage={3} />)
    expect(screen.getByLabelText('Page 3')).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByLabelText('Page 3')).toHaveTextContent('3')
    expect(screen.queryByRole('button', { name: /^Page \d/ })).toBeNull()
  })

  it('is not shown without a page number', () => {
    render(<Pagination {...base} hasNext />)
    expect(screen.queryByLabelText(/^Page \d/)).toBeNull()
  })
})

describe('Pagination (numbered mode, only with a real total)', () => {
  it('shows page numbers with the current page marked, and goes to a page', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(
      <Pagination
        {...base}
        pageSize={10}
        rangeStart={51}
        rangeEnd={60}
        totalCount={200}
        page={6}
        onPageChange={onPageChange}
      />,
    )
    expect(screen.getByRole('button', { name: 'Page 6' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Page 20' })).toBeVisible() // 200 / 10
    expect(screen.queryByRole('button', { name: 'Page 3' })).toBeNull() // gap
    await user.click(screen.getByRole('button', { name: 'Page 7' }))
    expect(onPageChange).toHaveBeenCalledWith(7)
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onPageChange).toHaveBeenLastCalledWith(7)
    await user.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(onPageChange).toHaveBeenLastCalledWith(5)
  })

  it('disables Previous on page 1 and Next on the last page', () => {
    const { rerender } = render(
      <Pagination {...base} totalCount={95} page={1} onPageChange={() => {}} />,
    )
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    rerender(
      <Pagination {...base} totalCount={95} page={2} onPageChange={() => {}} />,
    )
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled() // 95 / 50 = 2 pages
  })

  it('stays in cursor mode if the page handler is missing', () => {
    render(<Pagination {...base} totalCount={95} page={1} />)
    expect(screen.queryByRole('button', { name: /^Page \d/ })).toBeNull()
  })
})
