import { useEffect, useRef, type ReactNode } from 'react'

/** Tells each open window's step in the browser's history apart from the others. */
let nextModalId = 0

/** The id a window puts in the history entry it adds, so it knows when Back has left it. */
function modalIdInHistory(): number | undefined {
  return (history.state as { winterGuideModal?: number } | null)?.winterGuideModal
}

/**
 * A window over the page, dimmed behind it, used for Help and the wishlist (Asmii, 2026-11-09:
 * they should open separately, not push the page down). Closes with its Close button, Escape,
 * a tap outside, or the browser's Back (on a phone, Back used to leave the app instead,
 * 2026-11-23); the page behind doesn't scroll, and the keyboard stays inside.
 */
function Modal({
  title,
  className,
  onClose,
  children,
}: {
  title: string
  /** Extra class for the window, e.g. "help-panel". */
  className: string
  onClose: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLElement>(null)
  const headingId = `${className}-heading`
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Back closes the window: it adds a step to the browser's history while open.
  useEffect(() => {
    const id = ++nextModalId
    let added = false
    let closedByBack = false
    // A moment later, so React's development double-run doesn't leave a stray step behind.
    const timer = window.setTimeout(() => {
      history.pushState({ winterGuideModal: id }, '')
      added = true
    }, 0)
    function onPopState() {
      if (!added || modalIdInHistory() === id) return
      closedByBack = true
      onCloseRef.current()
    }
    window.addEventListener('popstate', onPopState)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('popstate', onPopState)
      // Closed another way: take its step back off, so Back doesn't seem to do nothing later.
      if (added && !closedByBack && modalIdInHistory() === id) history.back()
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    // Start on the first thing to type in, or else the first button.
    const start = dialog?.querySelector<HTMLElement>('input') ?? dialog?.querySelector('button')
    start?.focus()
    const pageOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab' || !dialog) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button, input, summary, a[href]')]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = pageOverflow
    }
  }, [onClose])

  return (
    // A tap on the dimmed area outside the window closes it; the keyboard uses Escape instead.
    <div
      className="modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        ref={dialogRef}
        className={`panel modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
      >
        <div className="modal-top">
          <h2 id={headingId}>{title}</h2>
          <button type="button" className="retry-button" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

export default Modal
