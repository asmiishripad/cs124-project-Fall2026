import CopyLinkButton from './CopyLinkButton'
import {
  ESTIMATE_MARGIN_F,
  comparisonHighlights,
  comparisonLink,
  warmthSourceLabel,
} from './compareJackets'
import {
  fitLabel,
  formatUsd,
  insulationLabel,
  jacketName,
  lengthLabel,
  valueScore,
  warmthLabel,
  waterLabel,
  type Jacket,
} from './jackets'
import { formatTempChange, useTempUnit } from './temperature'

/** Copies a link that reopens this comparison, e.g. to ask a friend which to buy. */
function ShareComparison({ jacketIds }: { jacketIds: string[] }) {
  const link = comparisonLink(jacketIds, window.location.origin + window.location.pathname)
  return <CopyLinkButton link={link} />
}

function JacketComparison({
  jackets,
  onRemove,
}: {
  jackets: Jacket[]
  onRemove: (jacket: Jacket) => void
}) {
  const unit = useTempUnit()
  if (jackets.length === 0) {
    return (
      <div className="result result-waiting">
        Tick <strong>Compare</strong> on 2 or 3 jackets below to see them side by side.
      </div>
    )
  }
  if (jackets.length === 1) {
    return (
      <div className="result result-waiting">
        Tick one more jacket to compare with <strong>{jacketName(jackets[0])}</strong>.
      </div>
    )
  }

  const { warmestIds, cheapestIds, bestValueIds } = comparisonHighlights(jackets)
  const margin = formatTempChange(ESTIMATE_MARGIN_F, unit)
  // Ties between brand ratings are exact, so only a tie involving an estimate is "about".
  const tiedOnEstimates = jackets.some(
    (jacket) => warmestIds.includes(jacket.id) && jacket.warmthSource === 'estimate',
  )
  const namesOf = (ids: string[]) =>
    jackets
      .filter((jacket) => ids.includes(jacket.id))
      .map(jacketName)
      .join(' and ')

  return (
    <section className="panel comparison" aria-label="Comparison">
      <div className="comparison-top">
        <p className="comparison-summary">
          {warmestIds.length === 1 &&
          warmestIds[0] === cheapestIds[0] &&
          cheapestIds.length === 1 ? (
            <>
              <strong>{namesOf(warmestIds)}</strong> is both the warmest and the cheapest.
            </>
          ) : (
            <>
              {warmestIds.length > 1 && tiedOnEstimates ? (
                <>
                  About equally warm: <strong>{namesOf(warmestIds)}</strong> (estimates are give or
                  take {margin}).
                </>
              ) : warmestIds.length > 1 ? (
                <>
                  Equally warm: <strong>{namesOf(warmestIds)}</strong>.
                </>
              ) : (
                <>
                  Warmest: <strong>{namesOf(warmestIds)}</strong>.
                </>
              )}{' '}
              Cheapest: <strong>{namesOf(cheapestIds)}</strong>.
            </>
          )}
        </p>
        <ShareComparison jacketIds={jackets.map((jacket) => jacket.id)} />
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Spec</span>
            </th>
            {jackets.map((jacket) => (
              <th scope="col" key={jacket.id}>
                <span className="comparison-brand">{jacket.brand}</span>
                {fitLabel(jacket.fit)} {jacket.model}
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => onRemove(jacket)}
                  aria-label={`Remove ${jacketName(jacket)} from comparison`}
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
            {jackets.map((jacket) => (
              <td key={jacket.id} className={cheapestIds.includes(jacket.id) ? 'best' : ''}>
                about {formatUsd(jacket.priceUsd)}
                {cheapestIds.includes(jacket.id) && <span className="badge">Cheapest</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Warm down to</th>
            {jackets.map((jacket) => (
              <td key={jacket.id} className={warmestIds.includes(jacket.id) ? 'best' : ''}>
                {warmthLabel(jacket, unit)}
                {warmestIds.includes(jacket.id) && (
                  <span className="badge">
                    {warmestIds.length > 1 ? 'About as warm' : 'Warmest'}
                  </span>
                )}
                <span className="warmth-source">{warmthSourceLabel(jacket, unit)}</span>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Warmth per $100</th>
            {jackets.map((jacket) => (
              <td key={jacket.id} className={bestValueIds.includes(jacket.id) ? 'best' : ''}>
                {formatTempChange(valueScore(jacket), unit)}
                {bestValueIds.includes(jacket.id) && <span className="badge">Best value</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Water</th>
            {jackets.map((jacket) => (
              <td key={jacket.id} className={jacket.water === 'waterproof' ? 'best' : ''}>
                {waterLabel(jacket.water)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Insulation</th>
            {jackets.map((jacket) => (
              <td key={jacket.id}>{insulationLabel(jacket)}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Length</th>
            {jackets.map((jacket) => (
              <td key={jacket.id}>{lengthLabel(jacket.length)}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Style</th>
            {jackets.map((jacket) => (
              <td key={jacket.id} className="capitalize">
                {jacket.styles.join(', ')}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="sample-note comparison-note">
        "Brand rating" is the brand's own number. "About" means our estimate from the insulation,
        length, and published reviews, give or take {margin}, because most brands don't publish one.
      </p>
    </section>
  )
}

export default JacketComparison
