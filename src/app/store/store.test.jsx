import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider, useDispatch, useSelector } from 'react-redux'
import { describe, expect, it } from 'vitest'
import { store } from '@/app/store/store'

function StateReader() {
  const state = useSelector((current) => current)
  const dispatch = useDispatch()
  return (
    <>
      <p data-testid="state">{JSON.stringify(state)}</p>
      <button type="button" onClick={() => dispatch({ type: 'test/ping' })}>
        Dispatch
      </button>
    </>
  )
}

describe('store', () => {
  it('starts with an empty state object', () => {
    expect(store.getState()).toEqual({})
  })

  it('accepts a serializable action without changing the empty state', () => {
    const before = store.getState()
    const action = { type: 'test/ping', payload: { ok: true } }
    expect(store.dispatch(action)).toBe(action)
    expect(store.getState()).toEqual({})
    expect(store.getState()).toBe(before)
  })

  it('is a single shared instance across imports', async () => {
    const again = await import('@/app/store/store')
    expect(again.store).toBe(store)
  })

  it('works with the React Redux Provider', async () => {
    const user = userEvent.setup()
    render(
      <Provider store={store}>
        <StateReader />
      </Provider>,
    )
    expect(screen.getByTestId('state')).toHaveTextContent('{}')
    await user.click(screen.getByRole('button', { name: 'Dispatch' }))
    expect(screen.getByTestId('state')).toHaveTextContent('{}')
  })
})
