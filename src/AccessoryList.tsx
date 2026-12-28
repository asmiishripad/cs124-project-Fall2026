import { useRef, useState } from 'react'
import AccessoryComparison from './AccessoryComparison'
import {
  ACCESSORIES,
  accessoryInsulationLabel,
  accessoryKindLabel,
  accessoryName,
  accessoryWarmthLabel,
  accessoryWaterLabel,
  accessoriesMatchingSearch,
  accessoryMatchesSearch,
  gearCardId,
  type Accessory,
  type AccessoryKind,
} from './accessories'
import { MAX_COMPARED } from './compareJackets'
import ExternalLink from './ExternalLink'
import ItemSearch from './ItemSearch'
import PriceAge from './PriceAge'
import SaveButton from './SaveButton'
import { gearSearchId } from './search'
import { checkedMonths, fitLabel, formatUsd } from './jackets'
import { convertTempsInText, useTempUnit } from './temperature'
import { isBoolean, isStringArray, usePersistentState } from './usePersistentState'

function AccessoryCard({
  accessory,
  isCompared,
  onToggleCompared,
}: {
  accessory: Accessory
  isCompared: boolean
  onToggleCompared: () => void
}) {
  const unit = useTempUnit()
  return (
    <li
      id={gearCardId(accessory)}
      tabIndex={-1}
      className={`jacket-card accessory-card${isCompared ? ' compared' : ''}`}
    >
      <span className="band-tag">{accessoryKindLabel(accessory)}</span>
      <div className="jacket-card-head">
        <h3>
          <span className="jacket-brand">
            {accessory.brand}
            {accessory.fit && ` · ${fitLabel(accessory.fit)}`}
          </span>{' '}
          {accessory.model}
        </h3>
        <div className="price-block">
          <p className="jacket-price">{formatUsd(accessory.priceUsd)}</p>
          <PriceAge checkedOn={accessory.checkedOn} />
        </div>
      </div>
      <dl className="specs">
        <div>
          <dt>Warm down to</dt>
          <dd className={accessory.ratedToF === null ? 'no-data' : undefined}>
            {accessoryWarmthLabel(accessory, unit)}
          </dd>
        </div>
        {accessory.storeWarmthLabel && (
          <div>
            <dt>Store's warmth label</dt>
            <dd>{accessory.storeWarmthLabel}</dd>
          </div>
        )}
        <div>
          <dt>Water</dt>
          <dd className={accessory.water === null ? 'no-data' : undefined}>
            {accessoryWaterLabel(accessory)}
          </dd>
        </div>
        <div>
          <dt>Insulation</dt>
          <dd className={accessory.insulation === null ? 'no-data' : undefined}>
            {accessoryInsulationLabel(accessory)}
          </dd>
        </div>
      </dl>
      {accessory.warmthNote && (
        <p className="price-note">{convertTempsInText(accessory.warmthNote, unit)}</p>
      )}
      <div className="jacket-card-foot">
        <label className="compare-toggle">
          <input
            type="checkbox"
            checked={isCompared}
            onChange={onToggleCompared}
            aria-label={`Compare ${accessoryName(accessory)}`}
          />
          {isCompared ? 'Comparing ✓' : 'Compare'}
        </label>
        {accessory.warmthEvidenceUrl && (
          <ExternalLink href={accessory.warmthEvidenceUrl}>
            Reviews behind the estimate
          </ExternalLink>
        )}
        <SaveButton id={accessory.id} name={accessoryName(accessory)} />
        <ExternalLink href={accessory.sourceUrl}>Where we checked this</ExternalLink>
      </div>
    </li>
  )
}

export type AccessoryCategory = 'gloves' | 'boots' | 'hats' | 'scarves'

/** A list in Find winter gear: the jackets, or one of the gear lists. */
export type ShopCategory = 'jackets' | AccessoryCategory

/** What each list shows, its budgets, and where its choices are saved. */
const CATEGORIES: Record<
  AccessoryCategory,
  {
    kinds: AccessoryKind[]
    title: string
    /** For "Boot comparison". */
    noun: string
    /** For "Comparing boots"; not always noun + "s" (scarves). */
    plural: string
    /** Budgets that split this list usefully; null means any price. */
    budgetsUsd: (number | null)[]
    /** Shown in the search box. */
    searchExample: string
    /** Said after "No … match". */
    searchHint: string
    storageKeys: { budget: string; waterproofOnly: string; compared: string }
  }
> = {
  gloves: {
    kinds: ['gloves', 'mittens'],
    title: 'Gloves and mittens',
    noun: 'glove',
    plural: 'gloves',
    budgetsUsd: [30, 50, 100, null],
    searchExample: 'Burton or mittens',
    searchHint: 'Try a brand like Burton or a word like mittens.',
    storageKeys: {
      budget: 'winterGuide.gloveBudgetUsd',
      waterproofOnly: 'winterGuide.gloveWaterproofOnly',
      compared: 'winterGuide.comparedGloveIds',
    },
  },
  boots: {
    kinds: ['boots'],
    title: 'Winter boots',
    noun: 'boot',
    plural: 'boots',
    budgetsUsd: [150, 180, 200, null],
    searchExample: 'Sorel or sneaker',
    searchHint: 'Try a brand like Sorel or a word like sneaker.',
    storageKeys: {
      budget: 'winterGuide.bootBudgetUsd',
      waterproofOnly: 'winterGuide.bootWaterproofOnly',
      compared: 'winterGuide.comparedBootIds',
    },
  },
  hats: {
    kinds: ['hat'],
    title: 'Winter hats',
    noun: 'hat',
    plural: 'hats',
    budgetsUsd: [30, 45, 60, null],
    searchExample: 'wool or beanie',
    searchHint: 'Try a word like wool or beanie.',
    storageKeys: {
      budget: 'winterGuide.hatBudgetUsd',
      waterproofOnly: 'winterGuide.hatWaterproofOnly',
      compared: 'winterGuide.comparedHatIds',
    },
  },
  scarves: {
    kinds: ['scarf'],
    title: 'Scarves and neck gaiters',
    noun: 'scarf',
    plural: 'scarves',
    budgetsUsd: [30, 60, 100, null],
    searchExample: 'gaiter or wool',
    searchHint: 'Try a word like gaiter or wool.',
    storageKeys: {
      budget: 'winterGuide.scarfBudgetUsd',
      waterproofOnly: 'winterGuide.scarfWaterproofOnly',
      compared: 'winterGuide.comparedScarfIds',
    },
  },
}

/** Why the list is empty and what to try, naming only what's actually narrowing it. */
function emptyListMessage(
  search: string,
  budgetUsd: number | null,
  waterproofOnly: boolean,
): string {
  const filters = [
    budgetUsd !== null && `fit ${formatUsd(budgetUsd)}`,
    waterproofOnly && 'are waterproof',
  ].filter((part): part is string => part !== false)
  const tries = [
    budgetUsd !== null && 'a higher budget',
    waterproofOnly && 'untick Waterproof only',
  ].filter((part): part is string => part !== false)
  if (search.trim() === '') {
    return `None of these ${filters.join(' and ')}. Try ${tries.join(' or ')}.`
  }
  const matching = `None match "${search.trim()}"`
  return filters.length === 0
    ? `${matching}.`
    : `${matching} and ${filters.join(' and ')}. Try ${tries.join(' or ')}.`
}

/** Real gloves, mittens, boots, or hats: the winter kit beyond the jacket (Milestone 4). */
function AccessoryList({ category }: { category: AccessoryCategory }) {
  const { kinds, title, noun, plural, budgetsUsd, searchExample, searchHint, storageKeys } =
    CATEGORIES[category]
  const unit = useTempUnit()
  // Typed here, it narrows the list below too, like the jacket search (Asmii, 2026-11-17).
  const [search, setSearch] = useState('')
  const items = ACCESSORIES.filter((accessory) => kinds.includes(accessory.kind))
  const [budgetUsd, setBudgetUsd] = usePersistentState<number | null>(
    storageKeys.budget,
    null,
    (value): value is number | null => budgetsUsd.includes(value as number | null),
  )
  const [waterproofChoice, setWaterproofOnly] = usePersistentState(
    storageKeys.waterproofOnly,
    false,
    isBoolean,
  )
  // Hats and scarves have nothing waterproof, so the switch would only ever empty the list.
  const anyWaterproof = items.some((item) => item.water === 'waterproof')
  const waterproofOnly = anyWaterproof && waterproofChoice
  const [comparedIds, setComparedIds] = usePersistentState<string[]>(
    storageKeys.compared,
    [],
    isStringArray,
  )
  const [limitMessage, setLimitMessage] = useState<string | null>(null)
  const comparisonRef = useRef<HTMLDivElement>(null)
  const compared = comparedIds
    .map((id) => items.find((accessory) => accessory.id === id))
    .filter((accessory): accessory is Accessory => accessory !== undefined)

  function toggleCompared(accessory: Accessory) {
    if (comparedIds.includes(accessory.id)) {
      setComparedIds(comparedIds.filter((id) => id !== accessory.id))
      setLimitMessage(null)
    } else if (comparedIds.length >= MAX_COMPARED) {
      setLimitMessage(
        `You can compare up to ${MAX_COMPARED}. Untick one before adding ${accessoryName(accessory)}.`,
      )
    } else {
      setComparedIds([...comparedIds, accessory.id])
      setLimitMessage(null)
    }
  }

  const shown = items
    .filter(
      (accessory) =>
        (budgetUsd === null || accessory.priceUsd <= budgetUsd) &&
        (!waterproofOnly || accessory.water === 'waterproof') &&
        accessoryMatchesSearch(accessory, search),
    )
    .sort((a, b) => a.priceUsd - b.priceUsd)

  return (
    <section
      className={`browse-jackets${compared.length > 0 ? ' has-compare-bar' : ''}`}
      aria-labelledby="accessories-heading"
    >
      <h2 id="accessories-heading">
        {title} ({items.length})
      </h2>
      <p className="sample-note">
        Real {title.toLowerCase()}, checked on brand and store pages in{' '}
        {checkedMonths(items.map((item) => item.checkedOn))}. When neither the brand nor reliable
        reviews give a warmth rating, the card says so instead of guessing.
      </p>
      <ItemSearch
        inputId={gearSearchId(category)}
        shortcutKey="/"
        label={`Search all ${items.length} ${title.toLowerCase()}`}
        placeholder={`Brand or name, e.g. ${searchExample}`}
        plural={title.toLowerCase()}
        emptyHint={searchHint}
        hiddenHint={`Choose Any budget${anyWaterproof ? ' or untick Waterproof only' : ''} there to see its card.`}
        search={search}
        onSearchChange={setSearch}
        matches={
          search.trim() === ''
            ? []
            : accessoriesMatchingSearch(items, search).map((accessory) => ({
                key: accessory.id,
                name: accessoryName(accessory),
                facts: [
                  formatUsd(accessory.priceUsd),
                  accessory.ratedToF === null
                    ? 'no warmth rating found'
                    : `warm to ${accessoryWarmthLabel(accessory, unit)}`,
                  accessoryWaterLabel(accessory),
                ].join(' · '),
                checkedOn: accessory.checkedOn,
                cardId: gearCardId(accessory),
                // Show its card clears only what hides it (2026-11-26).
                reveal: () => {
                  if (budgetUsd !== null && accessory.priceUsd > budgetUsd) setBudgetUsd(null)
                  if (waterproofOnly && accessory.water !== 'waterproof') setWaterproofOnly(false)
                },
              }))
        }
      />
      <div className="glove-filters">
        <div className="quick-budgets" role="group" aria-label={`${title} budget`}>
          <span className="fit-choice-label">Budget up to</span>
          {budgetsUsd.map((amount) => (
            <button
              key={amount ?? 'any'}
              type="button"
              className="fit-button"
              aria-pressed={budgetUsd === amount}
              onClick={() => setBudgetUsd(amount)}
            >
              {amount === null ? 'Any' : formatUsd(amount)}
            </button>
          ))}
        </div>
        {anyWaterproof && (
          <label className="compare-toggle">
            <input
              type="checkbox"
              checked={waterproofOnly}
              onChange={(event) => setWaterproofOnly(event.target.checked)}
            />
            Waterproof only
          </label>
        )}
      </div>
      <p className="result-count" role="status">
        Showing {shown.length} of {items.length}
      </p>
      <div ref={comparisonRef} className="comparison-anchor">
        <AccessoryComparison noun={noun} items={compared} onRemove={toggleCompared} />
      </div>
      {limitMessage && (
        <p className="limit-message" role="alert">
          {limitMessage}
        </p>
      )}
      {shown.length === 0 ? (
        <p className="sample-note">{emptyListMessage(search, budgetUsd, waterproofOnly)}</p>
      ) : (
        <ul className="jacket-list" aria-label={title}>
          {shown.map((accessory) => (
            <AccessoryCard
              key={accessory.id}
              accessory={accessory}
              isCompared={comparedIds.includes(accessory.id)}
              onToggleCompared={() => toggleCompared(accessory)}
            />
          ))}
        </ul>
      )}
      {compared.length > 0 && (
        <div className="compare-bar" role="region" aria-label={`Comparing ${plural}`}>
          <span>
            {compared.length === 1 ? 'Comparing 1: tick one more' : `Comparing ${compared.length}`}
          </span>
          <div className="compare-bar-actions">
            <button
              type="button"
              className="bar-button"
              onClick={() => {
                setComparedIds([])
                setLimitMessage(null)
              }}
            >
              Clear
            </button>
            <button
              type="button"
              className="bar-button primary"
              onClick={() => comparisonRef.current?.scrollIntoView({ block: 'start' })}
            >
              View
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default AccessoryList
