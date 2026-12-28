import { useState } from 'react'

type CopyState = 'idle' | 'copied' | 'failed'

/** Copies a link, and shows it to copy by hand if the browser blocks the clipboard. */
function CopyLinkButton({ link, label = 'Copy link' }: { link: string; label?: string }) {
  const [state, setState] = useState<CopyState>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setState('copied')
    } catch {
      // Clipboard access can be blocked; show the link so it can be copied by hand.
      setState('failed')
    }
  }

  return (
    <div className="share-comparison">
      <button type="button" className="retry-button" onClick={copy}>
        {state === 'copied' ? 'Link copied ✓' : label}
      </button>
      {state === 'failed' && (
        <label className="share-fallback">
          Copy this link:
          <input type="text" readOnly value={link} onFocus={(event) => event.target.select()} />
        </label>
      )}
    </div>
  )
}

export default CopyLinkButton
