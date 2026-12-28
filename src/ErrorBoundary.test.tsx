import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary'

function Broken(): never {
  throw new Error('Something broke while drawing.')
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows a way out instead of a blank page when something crashes', () => {
    // React reports the crash to the console; keep the test output readable.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })

  it("resets only the app's own saved choices", () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    localStorage.setItem('winterGuide.fit', '"women"')
    localStorage.setItem('someOtherSite', 'keep me')
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    // It says plainly that resetting clears everything, clothes included (2026-11-19).
    expect(screen.getByRole('alert')).toHaveTextContent(
      'including your clothes, wishlist, and answers',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Reset saved choices' }))

    expect(localStorage.getItem('winterGuide.fit')).toBeNull()
    expect(localStorage.getItem('someOtherSite')).toBe('keep me')
    expect(reload).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
