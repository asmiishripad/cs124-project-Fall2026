import { useState } from 'react'
import { priceAge } from './jackets'

/** "checked Nov 16", plus "may have changed" once a price is over a month old. */
function PriceAge({ checkedOn }: { checkedOn: string }) {
  // Today's date, read once when the card appears, so drawing the card again gives the same answer.
  const [today] = useState(() => new Date())
  const { label, stale } = priceAge(checkedOn, today)
  return (
    <p className={stale ? 'price-age stale' : 'price-age'}>
      {label}
      {/* Its own line, so the price column stays narrow and the name keeps room on phones. */}
      {stale && (
        <span className="price-age-stale">
          <span className="visually-hidden"> · </span>may have changed
        </span>
      )}
    </p>
  )
}

export default PriceAge
