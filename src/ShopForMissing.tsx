import type { ShopCategory } from './AccessoryList'

/** Missing items the app has real versions of, and which list to open for each. */
const SHOP_FOR_MISSING: { missing: string; category: ShopCategory; label: string }[] = [
  // From Ready for winter? when even the warmest outfit falls short (2026-11-22).
  { missing: 'a warmer jacket', category: 'jackets', label: 'jackets' },
  { missing: 'gloves', category: 'gloves', label: 'gloves' },
  { missing: 'a hat', category: 'hats', label: 'hats' },
  { missing: 'waterproof boots', category: 'boots', label: 'boots' },
  { missing: 'a scarf or neck gaiter', category: 'scarves', label: 'scarves' },
]

/** "See real ones to buy: gloves · boots" for what an outfit is missing, or nothing. */
function ShopForMissing({
  missing,
  onShop,
}: {
  missing: string[]
  /** Opens Find winter gear on gloves, boots, hats, or scarves. */
  onShop: (category: ShopCategory) => void
}) {
  const shoppable = SHOP_FOR_MISSING.filter((option) => missing.includes(option.missing))
  if (shoppable.length === 0) return null
  return (
    <p className="shop-missing">
      See real ones to buy:{' '}
      {shoppable.map(({ category, label }) => (
        <button
          key={category}
          type="button"
          className="link-button"
          onClick={() => onShop(category)}
        >
          {label}
        </button>
      ))}
    </p>
  )
}

export default ShopForMissing
