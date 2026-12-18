import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

// Verifies the shared setup and vitest.config.js isolation settings. Each pair
// of tests is deliberately order-dependent: the first leaves something behind
// on purpose and the second checks that it was cleaned up. Tests within one
// file run sequentially, so this is deterministic.

describe('rendered DOM is cleaned up between tests', () => {
  it('renders a component (and leaves it mounted)', () => {
    render(<p>left behind?</p>)
    expect(screen.getByText('left behind?')).toBeInTheDocument()
  })

  it('finds an empty document afterwards', () => {
    expect(screen.queryByText('left behind?')).not.toBeInTheDocument()
    expect(document.body.innerHTML).toBe('')
  })
})

describe('stubbed environment variables are restored', () => {
  it('stubs a variable', () => {
    vi.stubEnv('KRIFY_SETUP_CHECK', 'stubbed')
    expect(import.meta.env.KRIFY_SETUP_CHECK).toBe('stubbed')
  })

  it('no longer sees it', () => {
    expect(import.meta.env.KRIFY_SETUP_CHECK).toBeUndefined()
  })
})

describe('spies are restored', () => {
  it('replaces console.info with a spy', () => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    expect(vi.isMockFunction(console.info)).toBe(true)
  })

  it('has the original console.info back', () => {
    expect(vi.isMockFunction(console.info)).toBe(false)
  })
})

describe('stubbed globals are restored', () => {
  it('stubs a global', () => {
    vi.stubGlobal('krifySetupCheck', 123)
    expect(globalThis.krifySetupCheck).toBe(123)
  })

  it('no longer sees it', () => {
    expect(globalThis.krifySetupCheck).toBeUndefined()
  })
})
