import { formatUsd, jacketName, valueScore, warmthLabel, type Jacket, type Style } from './jackets'
import { comparisonHighlights } from './compareJackets'
import { formatTemp, type TempUnit } from './temperature'

export type Precipitation = 'none' | 'rain' | 'snow'

export interface Conditions {
  /** Feels-like temperature, including wind chill, in °F. */
  feelsLikeF: number
  walkMinutes: number
  /** Most the user will spend, or null to ignore price (e.g. jackets they already own). */
  budgetUsd: number | null
  precipitation: Precipitation
  /** People who run cold need a jacket rated about 10°F colder. */
  runsCold?: boolean
  /** How temperatures are written in the reasons; °F when left out. */
  unit?: TempUnit
}

export type Suggestion =
  | { kind: 'match'; jacket: Jacket; reason: string }
  | { kind: 'closest'; jacket: Jacket; reason: string }
  | { kind: 'empty'; reason: string }

/** A suggestion that names a jacket. */
export type JacketSuggestion = Exclude<Suggestion, { kind: 'empty' }>

interface JacketCheck {
  warmEnough: boolean
  dryEnough: boolean
  affordable: boolean
}

/** Longer walks need a jacket rated colder than the air, since you cool down over time. */
export function walkMarginF(walkMinutes: number): number {
  if (walkMinutes > 30) return 15
  if (walkMinutes > 15) return 10
  if (walkMinutes > 5) return 5
  return 0
}

/** How much colder than the air the jacket's rating must be. */
function neededRatingF(conditions: Conditions): number {
  const runsColdMarginF = conditions.runsCold ? 10 : 0
  return conditions.feelsLikeF - walkMarginF(conditions.walkMinutes) - runsColdMarginF
}

/** Water-resistant is enough for dry Champaign snow; rain needs waterproof. */
export function keepsYouDry(
  jacket: { water: Jacket['water'] },
  precipitation: Precipitation,
): boolean {
  if (precipitation === 'none') return true
  if (precipitation === 'snow') return jacket.water !== 'none'
  return jacket.water === 'waterproof'
}

function checkJacket(jacket: Jacket, conditions: Conditions): JacketCheck {
  return {
    warmEnough: jacket.ratedToF <= neededRatingF(conditions),
    dryEnough: keepsYouDry(jacket, conditions.precipitation),
    affordable: conditions.budgetUsd === null || jacket.priceUsd <= conditions.budgetUsd,
  }
}

function fits(check: JacketCheck): boolean {
  return check.warmEnough && check.dryEnough && check.affordable
}

function matchReason(jacket: Jacket, conditions: Conditions): string {
  const { unit } = conditions
  let warmth = `Warm down to ${warmthLabel(jacket, unit)}, and it feels like ${formatTemp(conditions.feelsLikeF, unit)} out`
  if (conditions.walkMinutes > 5) warmth += ` on a ${conditions.walkMinutes}-minute walk`
  if (conditions.runsCold) warmth += ', with extra margin because you get cold easily'
  const parts = [warmth]
  if (conditions.precipitation !== 'none') {
    parts.push(`${jacket.water} for the ${conditions.precipitation}`)
  }
  if (conditions.budgetUsd !== null) {
    const budget = formatUsd(conditions.budgetUsd)
    parts.push(`about ${formatUsd(jacket.priceUsd)}, within your ${budget} budget`)
  }
  return parts.join('; ') + '.'
}

/**
 * "Warmest of these · handles your 15°F, 15-minute walk · keeps snow out · $40 under budget":
 * what sets this pick apart, then how it fits, in a few words.
 */
function whyItFits(
  jacket: Jacket,
  conditions: Conditions,
  style: Style | null,
  standout: string | null,
): string {
  const handles = standout === null ? 'Handles' : 'handles'
  let warmth = `${handles} your ${formatTemp(conditions.feelsLikeF, conditions.unit)}`
  if (conditions.walkMinutes > 5) warmth += `, ${conditions.walkMinutes}-minute walk`
  if (conditions.runsCold) warmth += ' with room to spare'
  const parts = [warmth]
  if (conditions.precipitation !== 'none') parts.push(`keeps ${conditions.precipitation} out`)
  if (conditions.budgetUsd !== null) {
    // What's left after the jacket goes to the rest of the kit (Asmii, 2026-11-05).
    const left = Math.round((conditions.budgetUsd - jacket.priceUsd) * 100) / 100
    parts.push(left > 0 ? `${formatUsd(left)} left for the kit` : 'uses your whole budget')
  }
  if (style !== null) parts.push(`${style} style`)
  return [standout, ...parts].filter((part) => part !== null).join(' · ')
}

function closestReason(jacket: Jacket, check: JacketCheck, conditions: Conditions): string {
  const underBudget =
    conditions.budgetUsd === null ? '' : ` under ${formatUsd(conditions.budgetUsd)}`
  const inWeather = conditions.precipitation === 'none' ? '' : ` in the ${conditions.precipitation}`
  const shortfalls: string[] = []
  if (!check.warmEnough) {
    // Say what's needed: with walk and cold-easily margins, "warm to -9°C" can fall short on a
    // -9°C day, which reads as a contradiction without it.
    const needed = formatTemp(neededRatingF(conditions), conditions.unit)
    const why = conditions.runsCold ? ', with extra margin because you get cold easily' : ''
    shortfalls.push(
      `only warm to ${warmthLabel(jacket, conditions.unit)}; you need one warm to about ${needed}${why}`,
    )
  }
  if (!check.dryEnough) {
    shortfalls.push(conditions.precipitation === 'rain' ? 'not waterproof' : 'not water-resistant')
  }
  if (!check.affordable) shortfalls.push(`${formatUsd(jacket.priceUsd)}, over budget`)
  return (
    `Nothing${underBudget} handles ${formatTemp(conditions.feelsLikeF, conditions.unit)}${inWeather}. ` +
    `The closest is ${jacketName(jacket)} (about ${formatUsd(jacket.priceUsd)}): ` +
    `${shortfalls.join(', ')}.`
  )
}

/**
 * Picks the jacket that fits the conditions, from any list: a store catalog
 * ("what to buy") or the jackets the user owns ("what to wear today").
 *
 * When several fit, it picks the one that is just warm enough (the warmest
 * rating closest to what's needed), then the cheapest, so you don't overheat
 * or overpay. When none fit, it returns the closest one and says what it lacks.
 */
export function suggestJacket(jackets: Jacket[], conditions: Conditions): Suggestion {
  if (jackets.length === 0) {
    return { kind: 'empty', reason: 'There are no jackets to choose from yet.' }
  }

  const checked = jackets.map((jacket) => ({ jacket, check: checkJacket(jacket, conditions) }))

  const matches = checked
    .filter(({ check }) => fits(check))
    .sort((a, b) => b.jacket.ratedToF - a.jacket.ratedToF || a.jacket.priceUsd - b.jacket.priceUsd)
  if (matches.length > 0) {
    const { jacket } = matches[0]
    return { kind: 'match', jacket, reason: matchReason(jacket, conditions) }
  }

  // Prefer jackets you can afford, then the warmest, then ones that keep you dry:
  // being too cold matters more than getting wet. When nothing is affordable,
  // point to the cheapest jacket that would otherwise work.
  const worksIgnoringPrice = (check: JacketCheck) => check.warmEnough && check.dryEnough
  const [closest] = [...checked].sort((a, b) => {
    const byAffordable = Number(!a.check.affordable) - Number(!b.check.affordable)
    if (byAffordable !== 0) return byAffordable
    if (!a.check.affordable) {
      return (
        Number(!worksIgnoringPrice(a.check)) - Number(!worksIgnoringPrice(b.check)) ||
        a.jacket.priceUsd - b.jacket.priceUsd
      )
    }
    return (
      a.jacket.ratedToF - b.jacket.ratedToF ||
      Number(!a.check.dryEnough) - Number(!b.check.dryEnough)
    )
  })
  return {
    kind: 'closest',
    jacket: closest.jacket,
    reason: closestReason(closest.jacket, closest.check, conditions),
  }
}

export interface RankedPick {
  jacket: Jacket
  /** One short line on why it fits these conditions, shown without tapping. */
  whyItFits: string
  reason: string
  isBestValue: boolean
  matchesStyle: boolean
}

/**
 * Up to `limit` jackets that fit the conditions, for the "what to buy" top 3.
 * Ranks jackets matching the chosen style first, then by best value (warmth
 * per dollar), then by price. The same jacket in two fits only appears once.
 */
export function rankJackets(
  jackets: Jacket[],
  conditions: Conditions,
  style: Style | 'any',
  limit = 3,
): RankedPick[] {
  const matchesStyle = (jacket: Jacket) => style === 'any' || jacket.styles.includes(style)
  const ranked = jackets
    .filter((jacket) => fits(checkJacket(jacket, conditions)))
    .sort(
      (a, b) =>
        Number(matchesStyle(b)) - Number(matchesStyle(a)) ||
        valueScore(b) - valueScore(a) ||
        a.priceUsd - b.priceUsd,
    )

  const seenModels = new Set<string>()
  const picks = ranked.filter((jacket) => {
    const model = `${jacket.brand}|${jacket.model}`
    if (seenModels.has(model)) return false
    seenModels.add(model)
    return true
  })
  const top = picks.slice(0, limit)
  /** True when this pick has the lowest value of `key` on its own, with no tie. */
  const lowestAlone = (jacket: Jacket, key: (j: Jacket) => number) =>
    top.length > 1 && top.every((other) => other === jacket || key(other) > key(jacket))
  const bestValue = Math.max(...top.map(valueScore))
  // Same rule as the comparison: no single "Warmest" when close estimates can't be told apart.
  const { warmestIds } = comparisonHighlights(top)

  return top.map((jacket) => {
    const isBestValue = top.length > 1 && valueScore(jacket) === bestValue
    let reason = matchReason(jacket, conditions)
    if (style !== 'any') {
      reason += matchesStyle(jacket) ? ` Suits a ${style} style.` : ` Not especially ${style}.`
    }
    if (isBestValue) reason += ' The most warmth for the money of these picks.'
    const styleShown = style !== 'any' && matchesStyle(jacket) ? style : null
    const standout = lowestAlone(jacket, (j) => j.priceUsd)
      ? 'Cheapest of these'
      : top.length > 1 && warmestIds.length === 1 && warmestIds[0] === jacket.id
        ? 'Warmest of these'
        : null
    return {
      jacket,
      whyItFits: whyItFits(jacket, conditions, styleShown, standout),
      reason,
      isBestValue,
      matchesStyle: matchesStyle(jacket),
    }
  })
}

/**
 * The cheapest jacket that would fit if price didn't matter, so the app can say
 * how much more budget a match needs. Null when no jacket fits at any price.
 */
export function cheapestFitIgnoringBudget(
  jackets: Jacket[],
  conditions: Conditions,
): Jacket | null {
  const anyPrice = { ...conditions, budgetUsd: null }
  const fitting = jackets.filter((jacket) => fits(checkJacket(jacket, anyPrice)))
  if (fitting.length === 0) return null
  return fitting.reduce((cheapest, jacket) =>
    jacket.priceUsd < cheapest.priceUsd ? jacket : cheapest,
  )
}
