import ExternalLink from './ExternalLink'
import {
  JACKETS,
  formatUsd,
  insulationLabel,
  jacketName,
  lengthLabel,
  warmthLabel,
  waterLabel,
  type Jacket,
} from './jackets'
import { accessoryName } from './accessories'
import { jacketsForFit, warmthSourceLabel } from './compareJackets'
import { chooseKit, fitKitToBudget, kitCostUsd, type KitPick } from './kit'
import type { Request } from './suggesterForm'
import {
  cheapestFitIgnoringBudget,
  rankJackets,
  suggestJacket,
  type Conditions,
  type JacketSuggestion,
  type RankedPick,
} from './suggestJacket'
import { useTempUnit, type TempUnit } from './temperature'
import type { WinterDay } from './winterClimate'

/** "Mittens" when the gloves slot holds mittens, so the label matches the item. */
function slotLabel(pick: KitPick): string {
  return pick.item?.kind === 'mittens' ? 'Mittens' : pick.slot
}

/**
 * Gloves, a hat, boots, and (on very cold days) a scarf for the same day and fit. With a
 * jacket, the total counts what fits the budget, and anything the weather needs that doesn't
 * fit is marked; without one (no jacket fits), the kit is shown on its own with what it costs.
 */
function KitPicks({
  kit,
  topJacket,
  budgetUsd,
}: {
  kit: KitPick[]
  topJacket: Jacket | null
  /** null for no budget. */
  budgetUsd: number | null
}) {
  const inBudget = kit.filter((pick) => !pick.overBudget)
  const total = Math.round((kitCostUsd(inBudget) + (topJacket?.priceUsd ?? 0)) * 100) / 100
  const title = topJacket === null ? "The kit you'd need" : 'Complete the kit'
  const left = budgetUsd === null ? null : Math.round((budgetUsd - total) * 100) / 100
  return (
    <section className="kit" aria-label={title}>
      <h3>{title}</h3>
      <ul className="kit-list">
        {kit.map((pick) => (
          <li key={pick.slot} className={pick.overBudget ? 'over-budget' : undefined}>
            <span className="kit-slot">{slotLabel(pick)}</span>
            <span>
              {pick.item ? (
                <>
                  <span className="owned-name">{accessoryName(pick.item)}</span>{' '}
                  <span className="kit-price">{formatUsd(pick.item.priceUsd)}</span>
                </>
              ) : (
                <span className="no-data">Nothing in the app fits</span>
              )}
              {pick.overBudget && left !== null && (
                <span className="over-budget-note">
                  Suggested for this weather, but it doesn't fit your budget:{' '}
                  {left > 0 ? `${formatUsd(left)} left` : 'nothing left'}.
                </span>
              )}
              <span className="owned-detail">{pick.reason}</span>
            </span>
          </li>
        ))}
      </ul>
      {topJacket === null ? (
        <p className="kit-total">
          The kit: <strong>{formatUsd(total)}</strong>
        </p>
      ) : (
        <p className="kit-total">
          With the #1 jacket ({jacketName(topJacket)}): <strong>{formatUsd(total)}</strong>
          {budgetUsd !== null && <>, within your {formatUsd(budgetUsd)} budget</>}
          {kit.some((pick) => pick.overBudget) && " (not counting what doesn't fit)"}
        </p>
      )}
    </section>
  )
}

function NoMatch({
  jackets,
  conditions,
  kit,
}: {
  jackets: Jacket[]
  conditions: Conditions
  kit: KitPick[]
}) {
  const closest = suggestJacket(jackets, conditions)
  if (closest.kind === 'empty') {
    return (
      <div className="result result-closest" aria-live="polite">
        {closest.reason}
      </div>
    )
  }
  const cheapestFit =
    conditions.budgetUsd === null ? null : cheapestFitIgnoringBudget(jackets, conditions)
  return (
    <div className="no-match" aria-live="polite">
      <SuggestionCard suggestion={closest} label="No exact match" />
      {cheapestFit && (
        <p className="budget-hint">
          Raise your budget to about <strong>{formatUsd(cheapestFit.priceUsd)}</strong> to get a
          jacket that fits: {jacketName(cheapestFit)}. The jacket comes first; gloves, a hat, and
          boots are added if what's left covers them.
        </p>
      )}
      <KitPicks kit={kit} topJacket={null} budgetUsd={null} />
    </div>
  )
}

/**
 * Asmii's rule (2026-11-05): the budget buys the jacket first, so the top 3 use the whole
 * budget; the kit then fills what the #1 jacket leaves, and says what doesn't fit.
 */
function planWithKit(jackets: Jacket[], request: Request, unit: TempUnit) {
  const conditions: Conditions = { ...request.conditions, unit }
  const picks = rankJackets(jackets, conditions, request.style)
  const kitConditions = { ...request.conditions, unit }
  const budget = request.conditions.budgetUsd
  const kit =
    picks.length === 0 || budget === null
      ? chooseKit(kitConditions, request.fit)
      : fitKitToBudget(kitConditions, request.fit, budget - picks[0].jacket.priceUsd)
  return { kit, conditions, picks }
}

function SuggestionResults({
  request,
  onCompare,
  winterDay,
  dayLabel,
}: {
  request: Request | null
  onCompare: (jacketIds: string[]) => void
  /** The day picks plan for before any answers: Champaign's, or your own winter's. */
  winterDay: WinterDay
  /** "a cold Champaign day" or "a typical cold day near you". */
  dayLabel: string
}) {
  const unit = useTempUnit()
  if (request === null) {
    return <GeneralPicks onCompare={onCompare} winterDay={winterDay} dayLabel={dayLabel} />
  }

  const jackets = jacketsForFit(JACKETS, request.fit)
  const { kit, conditions, picks } = planWithKit(jackets, request, unit)
  if (picks.length === 0) return <NoMatch jackets={jackets} conditions={conditions} kit={kit} />

  return (
    <section className="picks" aria-label="Top picks" aria-live="polite">
      <div className="picks-header">
        <h2>{picksHeading(picks.length)}</h2>
        {picks.length >= 2 && (
          <button
            type="button"
            className="retry-button"
            onClick={() => onCompare(picks.map((pick) => pick.jacket.id))}
          >
            Compare these
          </button>
        )}
      </div>
      <ol className="pick-list">
        {picks.map((pick, index) => (
          <PickRow key={pick.jacket.id} pick={pick} rank={index + 1} />
        ))}
      </ol>
      {picks.length < 3 && (
        <p className="sample-note">
          {request.conditions.budgetUsd === null
            ? 'No other jackets in the app are warm enough for this. Changing the fit may show more.'
            : 'Raise your budget or change the fit to see more options.'}
        </p>
      )}
      <KitPicks kit={kit} topJacket={picks[0].jacket} budgetUsd={request.conditions.budgetUsd} />
    </section>
  )
}

/** A typical walk across campus, used for general picks before any answers. */
const TYPICAL_WALK_MINUTES = 15

/**
 * Before any answers: how the screen works, plus general picks for a cold
 * Champaign day, so the results side is useful from the first visit.
 */
function GeneralPicks({
  onCompare,
  winterDay,
  dayLabel,
}: {
  onCompare: (jacketIds: string[]) => void
  winterDay: WinterDay
  dayLabel: string
}) {
  const unit = useTempUnit()
  const conditions: Conditions = {
    ...winterDay,
    unit,
    walkMinutes: TYPICAL_WALK_MINUTES,
    budgetUsd: null,
  }
  const picks = rankJackets(JACKETS, conditions, 'any')

  return (
    <section className="picks" aria-label="Good picks for winter" aria-live="polite">
      <div className="how-it-works">
        <h2>How it works</h2>
        <ol>
          <li>
            <strong>Walk:</strong> how many minutes you'll be outside on a cold day.
          </li>
          <li>
            <strong>Jacket:</strong> budget, fit, and style, then press{' '}
            <strong>Suggest a jacket</strong>.
          </li>
        </ol>
      </div>
      {picks.length > 0 && (
        <>
          <div className="picks-header">
            <h2>Good picks for winter</h2>
            <button
              type="button"
              className="retry-button"
              onClick={() => onCompare(picks.map((pick) => pick.jacket.id))}
            >
              Compare these
            </button>
          </div>
          <p className="sample-note">
            For a {TYPICAL_WALK_MINUTES}-minute walk on {dayLabel} and any budget. Answer the
            questions for picks that fit you.
          </p>
          <ol className="pick-list">
            {picks.map((pick, index) => (
              <PickRow key={pick.jacket.id} pick={pick} rank={index + 1} showTopPick={false} />
            ))}
          </ol>
          <KitPicks
            kit={chooseKit(conditions, 'both')}
            topJacket={picks[0].jacket}
            budgetUsd={null}
          />
        </>
      )}
    </section>
  )
}

function picksHeading(count: number): string {
  if (count >= 3) return 'Your top 3'
  return count === 1 ? 'Only 1 jacket fits' : `Only ${count} jackets fit`
}

/** One row per pick, with why it fits; tapping it opens the full reason and where the specs came from. */
function PickRow({
  pick,
  rank,
  showTopPick = true,
}: {
  pick: RankedPick
  rank: number
  /** False for general picks, which aren't tailored to the user yet. */
  showTopPick?: boolean
}) {
  const { jacket } = pick
  const unit = useTempUnit()
  return (
    <li className="pick-row">
      <details>
        <summary>
          <span className="pick-rank">{rank}</span>
          <span className="pick-main">
            <span className="pick-name">{jacketName(jacket)}</span>
            <span className="pick-meta">
              {warmthLabel(jacket, unit)} ({warmthSourceLabel(jacket, unit)}) ·{' '}
              {waterLabel(jacket.water)}
              {showTopPick && rank === 1 && <span className="badge badge-gold">Top pick</span>}
              {pick.isBestValue && <span className="badge">Best value</span>}
            </span>
            <span className="pick-why">{pick.whyItFits}</span>
          </span>
          <span className="pick-price">{formatUsd(jacket.priceUsd)}</span>
        </summary>
        <div className="pick-details">
          <p>{pick.reason}</p>
          <p className="pick-facts">
            {lengthLabel(jacket.length)} · {insulationLabel(jacket)} ·{' '}
            <ExternalLink href={jacket.sourceUrl}>Where we checked this</ExternalLink>
          </p>
        </div>
      </details>
    </li>
  )
}

function SuggestionCard({ suggestion, label }: { suggestion: JacketSuggestion; label: string }) {
  const isMatch = suggestion.kind === 'match'
  return (
    <div className={`result ${isMatch ? 'result-match' : 'result-closest'}`}>
      <p className="result-label">{label}</p>
      <h2 className="result-name">
        {jacketName(suggestion.jacket)} · about {formatUsd(suggestion.jacket.priceUsd)}
      </h2>
      <p>{suggestion.reason}</p>
    </div>
  )
}

export default SuggestionResults
