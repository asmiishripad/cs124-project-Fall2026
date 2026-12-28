import { useState } from 'react'
import { formatUsd } from './jackets'
import Modal from './Modal'
import CopyLinkButton from './CopyLinkButton'
import { useWishlist, wishlistEntries, wishlistLink } from './wishlist'

/**
 * What you've saved to buy, with the running total, in its own window opened from the ♥ button
 * in the header (Asmii's choice, 2026-11-09). "I bought it" moves an item into My clothes, so
 * Today's outfit and the readiness check start using it.
 */
function WishlistPanel({
  onBought,
  onClose,
}: {
  onBought: (id: string) => void
  onClose: () => void
}) {
  const { ids, toggle } = useWishlist()
  const [status, setStatus] = useState<string | null>(null)
  const entries = wishlistEntries(ids)
  const total = Math.round(entries.reduce((sum, entry) => sum + entry.priceUsd, 0) * 100) / 100

  return (
    <Modal title="My wishlist" className="wishlist" onClose={onClose}>
      <p className="wardrobe-status" role="status">
        {status}
      </p>
      {entries.length === 0 ? (
        <p className="sample-note">
          Nothing saved yet. In <strong>Find winter gear</strong>, tap <strong>♡ Save</strong> on
          any jacket, gloves, boots, hat, or scarf to keep it here.
        </p>
      ) : (
        <>
          <ul className="wishlist-list">
            {entries.map((entry) => (
              <li key={entry.id}>
                <span className="wishlist-item">
                  <span className="owned-name">{entry.name}</span>
                  <span className="kit-price">{formatUsd(entry.priceUsd)}</span>
                </span>
                <span className="wishlist-actions">
                  <button
                    type="button"
                    className="retry-button"
                    onClick={() => {
                      onBought(entry.id)
                      setStatus(`${entry.name} is now in My clothes.`)
                    }}
                  >
                    I bought it
                  </button>
                  <button
                    type="button"
                    className="link-button"
                    aria-label={`Remove ${entry.name} from wishlist`}
                    onClick={() => {
                      toggle(entry.id)
                      setStatus(`Removed ${entry.name}.`)
                    }}
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <p className="kit-total">
            Total: <strong>{formatUsd(total)}</strong>
          </p>
          <p className="sample-note">
            Share it, say with family buying a gift: the link adds these to their wishlist.
          </p>
          <CopyLinkButton
            link={wishlistLink(ids, window.location.origin + window.location.pathname)}
            label="Copy a link to my wishlist"
          />
        </>
      )}
    </Modal>
  )
}

export default WishlistPanel
