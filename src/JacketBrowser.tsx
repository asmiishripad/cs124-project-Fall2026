import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import {
  ESTIMATE_MARGIN_F,
  FIT_CHOICES,
  MAX_COMPARED,
  SORT_ORDERS,
  WARM_ENOUGH_CHOICES,
  isSortOrder,
  isWarmEnoughChoice,
  jacketsForFit,
  jacketsMatchingSearch,
  jacketsWarmEnoughFor,
  jacketsWithinBudget,
  sortJackets,
  type FitChoice,
  type SortOrder,
} from './compareJackets'
import JacketCard from './JacketCard'
import JacketComparison from './JacketComparison'
import { JACKETS, checkedMonths, formatUsd, jacketName, type Jacket } from './jackets'
import { isBoolean, isNumberBetween, usePersistentState } from './usePersistentState'
import { formatTemp, formatTempChange, useTempUnit } from './temperature'
import { countOf } from './plural'

const MIN_BUDGET_USD = 50
/** Above the most expensive jacket, so the slider's top end means "any price". */
const MAX_BUDGET_USD = 2000
/** Common budgets, since landing on an exact amount with the slider is fiddly on a phone. */
const QUICK_BUDGETS_USD = [100, 200, 300, 500, MAX_BUDGET_USD]

function budgetLabel(budgetUsd: number): string {
  return budgetUsd >= MAX_BUDGET_USD ? 'Any price' : `Up to ${formatUsd(budgetUsd)}`
}

function emptyListMessage(
  search: string,
  budgetUsd: number,
  waterproofOnly: boolean,
  cheapestPrice: number | null,
) {
  if (cheapestPrice === null) {
    if (search.trim() === '') {
      return 'No jackets match these filters. Try a milder "Warm enough for" or Reset filters.'
    }
    const filter = waterproofOnly ? ' waterproof' : ''
    return (
      `No${filter} jackets match "${search.trim()}". ` +
      'Try a brand like Columbia or a word like parka.'
    )
  }
  const under = budgetUsd < MAX_BUDGET_USD ? ` at or under ${formatUsd(budgetUsd)}` : ''
  if (waterproofOnly) {
    return (
      `No waterproof jackets${under}. The cheapest is about ${formatUsd(cheapestPrice)}, ` +
      'so try raising your budget or unticking Waterproof only.'
    )
  }
  return (
    `No jackets${under}. The cheapest is about ${formatUsd(cheapestPrice)}, ` +
    'so try raising your budget.'
  )
}

/** What the search at the top can ask the list to do. */
export interface JacketListHandle {
  /** Clears only the choices that hide this jacket (fit, budget, waterproof, warmth). */
  reveal: (jacket: Jacket) => void
}

function JacketBrowser({
  fit,
  onFitChange: setFit,
  comparedIds,
  onComparedIdsChange,
  search,
  onSearchChange: setSearch,
  ref,
}: {
  fit: FitChoice
  onFitChange: (fit: FitChoice) => void
  comparedIds: string[]
  onComparedIdsChange: (ids: string[]) => void
  /** Typed in the search box at the top of Find winter gear; it narrows this list too. */
  search: string
  onSearchChange: (search: string) => void
  ref?: Ref<JacketListHandle>
}) {
  const [budgetUsd, setBudgetUsd] = usePersistentState(
    'winterGuide.budgetUsd',
    MAX_BUDGET_USD,
    isNumberBetween(MIN_BUDGET_USD, MAX_BUDGET_USD),
  )
  const [sortOrder, setSortOrder] = usePersistentState<SortOrder>(
    'winterGuide.sortOrder',
    'price',
    isSortOrder,
  )
  const [waterproofOnly, setWaterproofOnly] = usePersistentState(
    'winterGuide.waterproofOnly',
    false,
    isBoolean,
  )
  const [warmEnoughF, setWarmEnoughF] = usePersistentState<number | null>(
    'winterGuide.warmEnoughF',
    null,
    isWarmEnoughChoice,
  )
  const unit = useTempUnit()
  // "Show its card" from the search shows the card even when the list's own filters hid it,
  // instead of a note saying to reset them (found in Asmii's Safari, 2026-11-26).
  useImperativeHandle(ref, () => ({
    reveal: (jacket: Jacket) => {
      if (fit !== 'both' && jacket.fit !== fit) setFit('both')
      if (jacket.priceUsd > budgetUsd) setBudgetUsd(MAX_BUDGET_USD)
      if (waterproofOnly && jacket.water !== 'waterproof') setWaterproofOnly(false)
      if (warmEnoughF !== null && jacket.ratedToF > warmEnoughF) setWarmEnoughF(null)
    },
  }))
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [limitMessage, setLimitMessage] = useState<string | null>(null)
  const comparisonRef = useRef<HTMLDivElement>(null)

  const matchingFilters = jacketsWarmEnoughFor(
    jacketsMatchingSearch(jacketsForFit(JACKETS, fit), search),
    warmEnoughF,
  ).filter((jacket) => !waterproofOnly || jacket.water === 'waterproof')
  const shown = sortJackets(jacketsWithinBudget(matchingFilters, budgetUsd), sortOrder)
  // Flash the count when a filter changes it, but not when the screen first opens.
  const [lastCount, setLastCount] = useState(shown.length)
  const [countChanges, setCountChanges] = useState(0)
  if (shown.length !== lastCount) {
    setLastCount(shown.length)
    setCountChanges(countChanges + 1)
  }
  const compared = comparedIds
    .map((id) => JACKETS.find((jacket) => jacket.id === id))
    .filter((jacket): jacket is Jacket => jacket !== undefined)
  const cheapestPrice =
    matchingFilters.length === 0 ? null : Math.min(...matchingFilters.map((j) => j.priceUsd))

  function toggleCompared(jacket: Jacket) {
    if (comparedIds.includes(jacket.id)) {
      onComparedIdsChange(comparedIds.filter((id) => id !== jacket.id))
      setLimitMessage(null)
    } else if (comparedIds.length >= MAX_COMPARED) {
      setLimitMessage(
        `You can compare up to ${MAX_COMPARED} jackets. ` +
          `Untick one before adding ${jacketName(jacket)}.`,
      )
    } else {
      onComparedIdsChange([...comparedIds, jacket.id])
      setLimitMessage(null)
    }
  }

  // Each filter in use, as a chip you can tap to remove. The search is typed in the box at the
  // top of Find winter gear (the list's own box was removed as a duplicate, Asmii, 2026-11-26),
  // so a chip here shows it and clears it.
  const activeFilters: { label: string; remove: () => void }[] = []
  if (search.trim() !== '') {
    activeFilters.push({ label: `Matching "${search.trim()}"`, remove: () => setSearch('') })
  }
  if (fit !== 'both') {
    const label = FIT_CHOICES.find((choice) => choice.value === fit)?.label ?? fit
    activeFilters.push({ label, remove: () => setFit('both') })
  }
  if (warmEnoughF !== null) {
    activeFilters.push({
      label: `Warm to ${formatTemp(warmEnoughF, unit)}`,
      remove: () => setWarmEnoughF(null),
    })
  }
  if (budgetUsd < MAX_BUDGET_USD) {
    activeFilters.push({
      label: budgetLabel(budgetUsd),
      remove: () => setBudgetUsd(MAX_BUDGET_USD),
    })
  }
  if (waterproofOnly) {
    activeFilters.push({ label: 'Waterproof', remove: () => setWaterproofOnly(false) })
  }
  const filtersActive = activeFilters.length > 0 || sortOrder !== 'price'

  function resetFilters() {
    setSearch('')
    setFit('both')
    setBudgetUsd(MAX_BUDGET_USD)
    setSortOrder('price')
    setWaterproofOnly(false)
    setWarmEnoughF(null)
  }

  function clearCompared() {
    onComparedIdsChange([])
    setLimitMessage(null)
  }

  function showComparison() {
    comparisonRef.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <section
      className={`browser${filtersOpen ? ' filters-open' : ''}${compared.length > 0 ? ' has-compare-bar' : ''}`}
    >
      <div className="panel browser-filters">
        <h2 className="visually-hidden">Filters</h2>
        <div className="filter-bar">
          <button
            type="button"
            className="filters-toggle"
            aria-expanded={filtersOpen}
            aria-controls="filter-panel"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <span aria-hidden="true">{filtersOpen ? '▴' : '▾'}</span> Filters
            {activeFilters.length > 0 && (
              <span className="filters-count">
                {activeFilters.length}
                <span className="visually-hidden"> on</span>
              </span>
            )}
          </button>
          <label className="sort-field">
            Sort by
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
            >
              {SORT_ORDERS.map((order) => (
                <option key={order.value} value={order.value}>
                  {order.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filtersActive && (
          <div className="active-filters" role="group" aria-label="Filters in use">
            {activeFilters.map((filter) => (
              <button
                key={filter.label}
                type="button"
                className="filter-chip"
                aria-label={`Remove filter: ${filter.label}`}
                onClick={filter.remove}
              >
                {filter.label} <span aria-hidden="true">×</span>
              </button>
            ))}
            <button type="button" className="link-button" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        )}

        <div id="filter-panel" className="filter-panel" hidden={!filtersOpen}>
          <div className="fit-choice" role="group" aria-labelledby="fit-choice-label">
            <span id="fit-choice-label" className="fit-choice-label">
              Show
            </span>
            {FIT_CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                className="fit-button"
                aria-pressed={fit === choice.value}
                onClick={() => setFit(choice.value)}
              >
                {choice.label}
              </button>
            ))}
          </div>
          <div className="warm-choice" role="group" aria-labelledby="warm-choice-label">
            <span id="warm-choice-label" className="fit-choice-label">
              Warm enough for
            </span>
            <div className="warm-buttons">
              {[null, ...WARM_ENOUGH_CHOICES].map((choice) => (
                <button
                  key={choice ?? 'any'}
                  type="button"
                  className="fit-button"
                  aria-pressed={warmEnoughF === choice}
                  onClick={() => setWarmEnoughF(choice)}
                >
                  {choice === null ? 'Any' : formatTemp(choice, unit)}
                </button>
              ))}
            </div>
          </div>
          <div className="budget">
            <label htmlFor="budget-slider" className="budget-label">
              Budget: <strong>{budgetLabel(budgetUsd)}</strong>
            </label>
            <input
              id="budget-slider"
              type="range"
              min={MIN_BUDGET_USD}
              max={MAX_BUDGET_USD}
              step={10}
              value={budgetUsd}
              onChange={(event) => setBudgetUsd(Number(event.target.value))}
            />
            <div className="quick-budgets" role="group" aria-label="Quick budgets">
              {QUICK_BUDGETS_USD.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  className="fit-button"
                  aria-pressed={budgetUsd === amount}
                  onClick={() => setBudgetUsd(amount)}
                >
                  {amount >= MAX_BUDGET_USD ? 'Any' : formatUsd(amount)}
                </button>
              ))}
            </div>
          </div>
          <label className="compare-toggle">
            <input
              type="checkbox"
              checked={waterproofOnly}
              onChange={(event) => setWaterproofOnly(event.target.checked)}
            />
            Waterproof only
          </label>
          <details className="warmth-help">
            <summary>How we estimate warmth</summary>
            <p>
              Most brands don't publish a temperature rating, so for those jackets we estimate the
              coldest feels-like temperature they keep you comfortable in on a walk. The estimate
              comes from the type and fill power of the insulation, how much of it there is, the
              length (thigh-length keeps more of you warm), whether the shell blocks wind, and
              published reviews where there are any. In November 2026, 10 estimates were checked
              against outside evidence: 5 had some, 4 of those were within{' '}
              {formatTempChange(ESTIMATE_MARGIN_F, unit)}, and the one that was too warm was
              corrected.
            </p>
            <p>
              Treat estimates as give or take {formatTempChange(ESTIMATE_MARGIN_F, unit)}; how warm
              a jacket feels also depends on what you wear under it and whether you run cold.
              Numbers marked "brand rating" come from the brand itself (Canada Goose, and Lands' End
              from its own testing). Best value means the most warmth (degrees below{' '}
              {formatTemp(60, unit)}) per $100.
            </p>
          </details>
          <button type="button" className="show-results" onClick={() => setFiltersOpen(false)}>
            Show {countOf(shown.length, 'jacket')}
          </button>
        </div>
      </div>

      <div className="browser-results">
        <p
          key={countChanges}
          className={`budget-count result-count${countChanges > 0 ? ' count-changed' : ''}`}
          aria-live="polite"
        >
          {shown.length} of {matchingFilters.length} {waterproofOnly ? 'waterproof ' : ''}
          {matchingFilters.length === 1 ? 'jacket' : 'jackets'}
          {search.trim() !== '' && ` matching "${search.trim()}"`}
          {warmEnoughF !== null && ` warm enough for ${formatTemp(warmEnoughF, unit)}`}
          {budgetUsd < MAX_BUDGET_USD && ` at or under ${formatUsd(budgetUsd)}`}
        </p>
        <div ref={comparisonRef} className="comparison-anchor">
          <JacketComparison jackets={compared} onRemove={toggleCompared} />
        </div>

        {limitMessage && (
          <p className="limit-message" role="alert">
            {limitMessage}
          </p>
        )}

        <h2 className="visually-hidden">Jackets</h2>
        {shown.length === 0 ? (
          <div className="result result-waiting empty-list">
            <p>{emptyListMessage(search, budgetUsd, waterproofOnly, cheapestPrice)}</p>
            <button type="button" className="retry-button" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        ) : (
          <ul className="jacket-list">
            {shown.map((jacket) => (
              <JacketCard
                key={jacket.id}
                jacket={jacket}
                isCompared={comparedIds.includes(jacket.id)}
                onToggleCompared={() => toggleCompared(jacket)}
              />
            ))}
          </ul>
        )}

        <p className="sample-note">
          Prices are approximate regular prices, checked in{' '}
          {checkedMonths(JACKETS.map((jacket) => jacket.checkedOn))}; sales are often lower, and
          prices change often. Each card says when its price was checked; tap{' '}
          <strong>Where we checked this</strong> for today's price.
        </p>
      </div>

      {compared.length > 0 && (
        <div className="compare-bar" role="region" aria-label="Comparing">
          <span>
            {compared.length === 1
              ? 'Comparing 1 jacket: tick one more'
              : `Comparing ${compared.length} jackets`}
          </span>
          <div className="compare-bar-actions">
            <button type="button" className="bar-button" onClick={clearCompared}>
              Clear
            </button>
            <button type="button" className="bar-button primary" onClick={showComparison}>
              View
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default JacketBrowser
