import { matchesSearch } from './search'
import { JACKETS, jacketName, valueScore, type Fit, type Jacket } from './jackets'
import { formatTempChange, type TempUnit } from './temperature'

/** Most jackets you can compare at once; more columns don't fit on a phone. */
export const MAX_COMPARED = 3

/** Which jackets to show: one fit, or both. */
export type FitChoice = Fit | 'both'

export const FIT_CHOICES: { value: FitChoice; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'women', label: "Women's" },
  { value: 'men', label: "Men's" },
]

export function jacketsForFit(jackets: Jacket[], fit: FitChoice): Jacket[] {
  return fit === 'both' ? jackets : jackets.filter((jacket) => jacket.fit === fit)
}

/** Jackets at or under the budget, cheapest first. */
export function jacketsWithinBudget(jackets: Jacket[], budgetUsd: number): Jacket[] {
  return jackets
    .filter((jacket) => jacket.priceUsd <= budgetUsd)
    .sort((a, b) => a.priceUsd - b.priceUsd)
}

export interface ComparisonHighlights {
  /** Ids of the warmest jackets (several when tied). */
  warmestIds: string[]
  /** Ids of the cheapest jackets (several when tied). */
  cheapestIds: string[]
  /** Ids of the jackets with the most warmth per dollar (several when tied). */
  bestValueIds: string[]
}

/** How far off our warmth estimates can be (4 of 5 checked against outside evidence were within it). */
export const ESTIMATE_MARGIN_F = 10

/**
 * Where a jacket's warmth number comes from, shown wherever the number is: "brand rating" or
 * "our estimate, ±10°F". The top 3 showed the number without it (Asmii, 2026-11-25).
 */
export function warmthSourceLabel(jacket: Jacket, unit: TempUnit = 'F'): string {
  return jacket.warmthSource === 'brand'
    ? 'brand rating'
    : `our estimate, ±${formatTempChange(ESTIMATE_MARGIN_F, unit)}`
}

/**
 * Which of the compared jackets are the warmest and the cheapest. Estimates are give or take
 * 10°F, so jackets within that of the warmest count as tied for warmest when an estimate is
 * involved (Asmii, 2026-11-09), instead of crowning one on a difference the data can't show.
 * Exactly 10°F apart is not a tie: estimates come in 10°F steps, so a full step is a real
 * difference, and counting it as a tie would leave most comparisons without a warmest.
 */
export function comparisonHighlights(jackets: Jacket[]): ComparisonHighlights {
  if (jackets.length === 0) return { warmestIds: [], cheapestIds: [], bestValueIds: [] }
  const coldestRating = Math.min(...jackets.map((jacket) => jacket.ratedToF))
  const lowestPrice = Math.min(...jackets.map((jacket) => jacket.priceUsd))
  const highestValue = Math.max(...jackets.map(valueScore))
  const closeToWarmest = jackets.filter((j) => j.ratedToF - coldestRating < ESTIMATE_MARGIN_F)
  const tied = closeToWarmest.some((j) => j.warmthSource === 'estimate')
  return {
    warmestIds: (tied ? closeToWarmest : jackets.filter((j) => j.ratedToF === coldestRating)).map(
      (j) => j.id,
    ),
    cheapestIds: jackets.filter((j) => j.priceUsd === lowestPrice).map((j) => j.id),
    bestValueIds: jackets.filter((j) => valueScore(j) === highestValue).map((j) => j.id),
  }
}

export type SortOrder = 'price' | 'warmest' | 'value'

export const SORT_ORDERS: { value: SortOrder; label: string }[] = [
  { value: 'price', label: 'Price: low to high' },
  { value: 'warmest', label: 'Warmest first' },
  { value: 'value', label: 'Best value (warmth per dollar)' },
]

/** A sorted copy; ties go to the cheaper jacket. */
export function sortJackets(jackets: Jacket[], order: SortOrder): Jacket[] {
  const byPrice = (a: Jacket, b: Jacket) => a.priceUsd - b.priceUsd
  return [...jackets].sort((a, b) => {
    if (order === 'warmest') return a.ratedToF - b.ratedToF || byPrice(a, b)
    if (order === 'value') return valueScore(b) - valueScore(a) || byPrice(a, b)
    return byPrice(a, b)
  })
}

export function isFitChoice(value: unknown): value is FitChoice {
  return FIT_CHOICES.some((choice) => choice.value === value)
}

export function isSortOrder(value: unknown): value is SortOrder {
  return SORT_ORDERS.some((order) => order.value === value)
}

/** Jackets whose name matches the search; see matchesSearch for how words match. */
export function jacketsMatchingSearch(jackets: Jacket[], search: string): Jacket[] {
  return jackets.filter((jacket) => matchesSearch(jacketName(jacket), jacket.brand, search))
}

/** "Warm enough for" choices in the jacket list, in °F; null means any jacket. */
export const WARM_ENOUGH_CHOICES = [30, 20, 10, 0, -10] as const

export function isWarmEnoughChoice(value: unknown): value is number | null {
  return value === null || WARM_ENOUGH_CHOICES.some((choice) => choice === value)
}

/** Jackets that keep you warm down to `feelsLikeF`, or all jackets when it's null. */
export function jacketsWarmEnoughFor(jackets: Jacket[], feelsLikeF: number | null): Jacket[] {
  return feelsLikeF === null ? jackets : jackets.filter((jacket) => jacket.ratedToF <= feelsLikeF)
}

/** The id as written in a link, or null for a broken % code, which would otherwise throw. */
export function decodeOrNull(text: string): string | null {
  try {
    return decodeURIComponent(text)
  } catch {
    return null
  }
}

/** A shared comparison link ends in "#compare=" plus the jacket ids, e.g. "#compare=a,b". */
const SHARE_PREFIX = '#compare='

export function comparisonLink(jacketIds: string[], pageUrl: string): string {
  return `${pageUrl}${SHARE_PREFIX}${jacketIds.map(encodeURIComponent).join(',')}`
}

/**
 * The jackets a shared link asks to compare, ignoring unknown or repeated ids,
 * or null when the link isn't a comparison link.
 */
export function idsFromShareHash(hash: string): string[] | null {
  if (!hash.startsWith(SHARE_PREFIX)) return null
  const known = new Set(JACKETS.map((jacket) => jacket.id))
  const ids = [
    ...new Set(
      hash
        .slice(SHARE_PREFIX.length)
        .split(',')
        .map(decodeOrNull)
        .filter((id): id is string => id !== null && known.has(id)),
    ),
  ].slice(0, MAX_COMPARED)
  return ids.length > 0 ? ids : null
}
