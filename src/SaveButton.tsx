import { useWishlist } from './wishlist'

/** "♡ Save" on a jacket or gear card; tap again to take it off the wishlist. */
function SaveButton({ id, name }: { id: string; name: string }) {
  const { ids, toggle } = useWishlist()
  const saved = ids.includes(id)
  return (
    <button
      type="button"
      className="save-button"
      aria-pressed={saved}
      aria-label={`Save ${name} to wishlist`}
      onClick={() => toggle(id)}
    >
      {saved ? '♥ Saved' : '♡ Save'}
    </button>
  )
}

export default SaveButton
