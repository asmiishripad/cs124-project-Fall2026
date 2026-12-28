import {
  accessoryInsulationLabel,
  accessoryKindLabel,
  accessoryName,
  accessoryWarmthLabel,
  accessoryWaterLabel,
  hasWarmthRating,
  type Accessory,
} from './accessories'
import { fitLabel, formatUsd } from './jackets'
import { useTempUnit } from './temperature'

/** Ids of the lowest value; ties share the badge. */
function lowestIds<T extends Accessory>(items: T[], valueOf: (item: T) => number): string[] {
  const lowest = Math.min(...items.map(valueOf))
  return items.filter((item) => valueOf(item) === lowest).map((item) => item.id)
}

function namesOf(items: Accessory[], ids: string[]): string {
  return items
    .filter((item) => ids.includes(item.id))
    .map(accessoryName)
    .join(' and ')
}

/** Gloves or boots side by side; warmth is only compared between items that have a rating. */
function AccessoryComparison({
  noun,
  items,
  onRemove,
}: {
  /** "glove" or "boot", for the comparison's name. */
  noun: string
  items: Accessory[]
  onRemove: (item: Accessory) => void
}) {
  const unit = useTempUnit()
  if (items.length === 0) {
    return (
      <div className="result result-waiting">
        Tick <strong>Compare</strong> on 2 or 3 below to see them side by side.
      </div>
    )
  }
  if (items.length === 1) {
    return (
      <div className="result result-waiting">
        Tick one more to compare with <strong>{accessoryName(items[0])}</strong>.
      </div>
    )
  }

  const cheapestIds = lowestIds(items, (item) => item.priceUsd)
  const rated = items.filter(hasWarmthRating)
  // A "Warmest" badge only means something when at least two have a rating to compare.
  const warmestIds = rated.length >= 2 ? lowestIds(rated, (item) => item.ratedToF) : []

  return (
    <section
      className="panel comparison"
      aria-label={`${noun[0].toUpperCase()}${noun.slice(1)} comparison`}
    >
      <div className="comparison-top">
        <p className="comparison-summary">
          Cheapest: <strong>{namesOf(items, cheapestIds)}</strong>.{' '}
          {warmestIds.length > 0 ? (
            <>
              Warmest: <strong>{namesOf(items, warmestIds)}</strong>.
            </>
          ) : (
            'Not enough warmth ratings to say which is warmest.'
          )}
        </p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Spec</span>
            </th>
            {items.map((item) => (
              <th scope="col" key={item.id}>
                <span className="comparison-brand">
                  {item.brand}
                  {item.fit && ` · ${fitLabel(item.fit)}`}
                </span>
                {item.model}
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => onRemove(item)}
                  aria-label={`Remove ${accessoryName(item)} from comparison`}
                >
                  ×
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Price</th>
            {items.map((item) => (
              <td key={item.id} className={cheapestIds.includes(item.id) ? 'best' : ''}>
                {formatUsd(item.priceUsd)}
                {cheapestIds.includes(item.id) && <span className="badge">Cheapest</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Warm down to</th>
            {items.map((item) => (
              <td
                key={item.id}
                className={
                  warmestIds.includes(item.id) ? 'best' : item.ratedToF === null ? 'no-data' : ''
                }
              >
                {accessoryWarmthLabel(item, unit)}
                {warmestIds.includes(item.id) && <span className="badge">Warmest</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Store's warmth label</th>
            {items.map((item) => (
              <td key={item.id} className={item.storeWarmthLabel ? '' : 'no-data'}>
                {item.storeWarmthLabel ?? 'None'}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Water</th>
            {items.map((item) => (
              <td
                key={item.id}
                className={
                  item.water === 'waterproof' ? 'best' : item.water === null ? 'no-data' : ''
                }
              >
                {accessoryWaterLabel(item)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Kind</th>
            {items.map((item) => (
              <td key={item.id}>{accessoryKindLabel(item)}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Insulation</th>
            {items.map((item) => (
              <td key={item.id} className={item.insulation === null ? 'no-data' : ''}>
                {accessoryInsulationLabel(item)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  )
}

export default AccessoryComparison
