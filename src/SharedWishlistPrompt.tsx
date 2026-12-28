import Modal from './Modal'
import { countOf } from './plural'

/** Asks before adding a shared wishlist's items to this browser's wishlist (Asmii, 2026-11-18). */
function SharedWishlistPrompt({
  count,
  alreadySaved,
  onAnswer,
}: {
  /** Items on the link that aren't in this wishlist yet. */
  count: number
  /** Items on the link this wishlist already has (e.g. opening your own link, 2026-11-23). */
  alreadySaved: number
  /** true to add the items (and open the wishlist), false to leave this wishlist as it is. */
  onAnswer: (add: boolean) => void
}) {
  const items = countOf(count, 'item')
  const total = count + alreadySaved
  if (count === 0) {
    return (
      <Modal
        title="Already in your wishlist"
        className="shared-wishlist"
        onClose={() => onAnswer(false)}
      >
        <p>
          {total === 1
            ? 'The item on this link is already in your wishlist.'
            : `All ${total} items on this link are already in your wishlist.`}
        </p>
        <div className="crash-actions">
          <button type="button" className="bar-button primary" onClick={() => onAnswer(true)}>
            Open my wishlist
          </button>
        </div>
      </Modal>
    )
  }
  return (
    <Modal
      title="Add to your wishlist?"
      className="shared-wishlist"
      onClose={() => onAnswer(false)}
    >
      <p>
        {alreadySaved === 0
          ? `This link has ${items} someone saved. Add ${count === 1 ? 'it' : 'them'} to your wishlist?`
          : `This link has ${countOf(total, 'item')} someone saved; ${alreadySaved} ${alreadySaved === 1 ? 'is' : 'are'} already in your wishlist. Add the other ${items}?`}
      </p>
      <div className="crash-actions">
        <button type="button" className="bar-button primary" onClick={() => onAnswer(true)}>
          Add {items}
        </button>
        <button type="button" className="bar-button" onClick={() => onAnswer(false)}>
          No thanks
        </button>
      </div>
    </Modal>
  )
}

export default SharedWishlistPrompt
