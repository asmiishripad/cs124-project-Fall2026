import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no layout, so it doesn't implement scrolling; the app's scroll calls do nothing here.
window.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}
// jsdom has no media queries either; report a wide screen so layout-only code stays quiet.
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }) as unknown as MediaQueryList

afterEach(() => {
  cleanup()
  // Remembered choices would otherwise leak from one test into the next.
  localStorage.clear()
})
