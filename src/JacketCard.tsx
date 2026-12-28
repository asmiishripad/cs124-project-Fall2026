import { warmthSourceLabel } from './compareJackets'
import ExternalLink from './ExternalLink'
import PriceAge from './PriceAge'
import SaveButton from './SaveButton'
import {
  fitLabel,
  formatUsd,
  insulationLabel,
  jacketCardId,
  jacketName,
  lengthLabel,
  valueScore,
  WARMTH_BAND_LABELS,
  warmthBand,
  warmthLabel,
  waterLabel,
  type Jacket,
} from './jackets'
import { convertTempsInText, formatTempChange, useTempUnit } from './temperature'

/** A hover hint on the warmth tag, for anyone wondering where the number comes from. */
const WARMTH_SOURCE_HINT = {
  brand: "The brand's own published rating.",
  estimate:
    "Most brands don't publish a rating, so this is our estimate from the insulation, length, " +
    'and published reviews.',
}

function JacketCard({
  jacket,
  isCompared,
  onToggleCompared,
}: {
  jacket: Jacket
  isCompared: boolean
  onToggleCompared: () => void
}) {
  const band = warmthBand(jacket)
  const unit = useTempUnit()
  return (
    <li
      id={jacketCardId(jacket)}
      tabIndex={-1}
      className={`jacket-card band-${band}${isCompared ? ' compared' : ''}`}
    >
      <span className="band-tag">{WARMTH_BAND_LABELS[band]}</span>
      <div className="jacket-card-head">
        <h3>
          <span className="jacket-brand">
            {jacket.brand} · {fitLabel(jacket.fit)}
          </span>{' '}
          {jacket.model}
        </h3>
        <div className="price-block">
          <p className="jacket-price">about {formatUsd(jacket.priceUsd)}</p>
          <PriceAge checkedOn={jacket.checkedOn} />
        </div>
      </div>
      {jacket.priceNote && <p className="price-note">{jacket.priceNote}</p>}
      <dl className="specs">
        <div>
          <dt>Warm down to</dt>
          <dd>
            {warmthLabel(jacket, unit)}
            <span className="tag" title={WARMTH_SOURCE_HINT[jacket.warmthSource]}>
              {warmthSourceLabel(jacket, unit)}
            </span>
          </dd>
        </div>
        <div>
          <dt>Insulation</dt>
          <dd>{insulationLabel(jacket)}</dd>
        </div>
        <div>
          <dt>Water</dt>
          <dd>{waterLabel(jacket.water)}</dd>
        </div>
        <div>
          <dt>Length</dt>
          <dd>{lengthLabel(jacket.length)}</dd>
        </div>
        <div>
          <dt>Style</dt>
          <dd className="capitalize">{jacket.styles.join(', ')}</dd>
        </div>
        <div>
          <dt>Warmth per $100</dt>
          <dd>{formatTempChange(valueScore(jacket), unit)}</dd>
        </div>
      </dl>
      {jacket.warmthNote && (
        <p className="price-note">{convertTempsInText(jacket.warmthNote, unit)}.</p>
      )}
      <div className="jacket-card-foot">
        <label className="compare-toggle">
          <input
            type="checkbox"
            checked={isCompared}
            onChange={onToggleCompared}
            aria-label={`Compare ${jacketName(jacket)}`}
          />
          {isCompared ? 'Comparing ✓' : 'Compare'}
        </label>
        <SaveButton id={jacket.id} name={jacketName(jacket)} />
        <ExternalLink href={jacket.sourceUrl}>Where we checked this</ExternalLink>
      </div>
    </li>
  )
}

export default JacketCard
