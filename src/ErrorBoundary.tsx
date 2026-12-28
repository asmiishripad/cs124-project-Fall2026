import { Component, type ErrorInfo, type ReactNode } from 'react'
import { clearSavedChoices } from './usePersistentState'

interface State {
  failed: boolean
}

/**
 * If anything crashes while drawing the page, show a friendly way out instead
 * of a blank screen. React only offers this as a class component.
 */
class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Kept in the browser console to help with debugging; nothing personal is logged.
    console.error('Winter Guide crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app">
        <section className="result result-closest crash" role="alert">
          <h1 className="crash-title">Something went wrong</h1>
          <p>
            The page hit an unexpected problem. Reloading usually fixes it. If it keeps happening,
            reset what this app saved in this browser and reload. That clears everything it saved,
            including your clothes, wishlist, and answers.
          </p>
          <div className="crash-actions">
            <button type="button" className="bar-button primary" onClick={() => location.reload()}>
              Reload
            </button>
            <button
              type="button"
              className="bar-button"
              onClick={() => {
                clearSavedChoices()
                location.reload()
              }}
            >
              Reset saved choices
            </button>
          </div>
        </section>
      </main>
    )
  }
}

export default ErrorBoundary
