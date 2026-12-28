import type { ShopCategory } from './AccessoryList'
import { wardrobeReadiness, type Readiness } from './readiness'
import ShopForMissing from './ShopForMissing'
import { formatTemp, useTempUnit } from './temperature'
import { useOutfitSettings } from './useOutfitSettings'
import { usePersistentState } from './usePersistentState'
import { isSavedWinter, winterDayFrom, type WinterClimate } from './winterClimate'
import type { OwnedItem } from './wardrobe'

const READINESS_LABELS: Record<Readiness, string> = {
  ready: '✓ Ready',
  almost: 'Almost',
  'not-warm-enough': 'Not warm enough',
}

/**
 * How ready your clothes are for six example Champaign winter days, using the same rules as
 * Today's outfit, with links to real gear for what's missing.
 */
function WinterReadiness({
  wardrobe,
  onShop,
}: {
  wardrobe: OwnedItem[]
  onShop: (category: ShopCategory) => void
}) {
  const unit = useTempUnit()
  const { walkMinutes, coldTolerance, marginFor } = useOutfitSettings()
  // Your local winter from Find winter gear, if you've found it and it calls for a winter jacket.
  const [yourWinter] = usePersistentState<WinterClimate | null>(
    'winterGuide.yourWinter',
    null,
    isSavedWinter,
  )
  const yourWinterDay = yourWinter === null ? null : winterDayFrom(yourWinter)
  const days = wardrobeReadiness(wardrobe, walkMinutes, coldTolerance, marginFor, yourWinterDay)
  const readyCount = days.filter((day) => day.readiness === 'ready').length
  const missing = [...new Set(days.flatMap((day) => day.missing))]

  return (
    <section className="panel readiness" aria-labelledby="readiness-heading">
      <h2 id="readiness-heading" className="form-section-title">
        Ready for winter?
      </h2>
      <p className="readiness-score">
        Ready for <strong>{readyCount}</strong> of {days.length}{' '}
        {yourWinterDay ? 'kinds of winter day, including yours' : 'kinds of Champaign day'}
      </p>
      <p className="sample-note">
        Checked with your {walkMinutes}-minute walk and how you handle cold, the same rules as
        Today's outfit. The days are examples, not a forecast.
      </p>
      <ul className="readiness-list">
        {days.map((day) => (
          <li key={day.id} className={`readiness-${day.readiness}`}>
            <span className="readiness-day">
              <span className="owned-name">{day.label}</span>
              <span className="owned-detail">
                feels like {formatTemp(day.feelsLikeF, unit)}
                {day.precipitation !== 'none' && `, ${day.precipitation}`}
              </span>
            </span>
            <span className="readiness-verdict">{READINESS_LABELS[day.readiness]}</span>
            {day.missing.length > 0 && (
              <span className="owned-detail readiness-missing">
                Missing: {day.missing.join(', ')}
              </span>
            )}
          </li>
        ))}
      </ul>
      <ShopForMissing missing={missing} onShop={onShop} />
    </section>
  )
}

export default WinterReadiness
