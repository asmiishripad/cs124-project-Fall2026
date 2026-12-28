import {
  ACCESSORIES,
  accessoryWarmthLabel,
  type Accessory,
  type AccessoryKind,
} from './accessories'
import type { FitChoice } from './compareJackets'
import { scarfHelps } from './outfit'
import type { Precipitation } from './suggestJacket'
import { formatTemp, type TempUnit } from './temperature'

export interface KitPick {
  slot: 'Gloves' | 'Hat' | 'Boots' | 'Scarf'
  /** null when nothing in the app fits; the reason then says so. */
  item: Accessory | null
  reason: string
  /** Suggested for the weather but doesn't fit what's left of the budget. */
  overBudget?: boolean
}

export interface KitConditions {
  feelsLikeF: number
  precipitation: Precipitation
  unit?: TempUnit
  /** "I get cold easily": warm-enough mittens are picked over gloves. */
  runsCold?: boolean
}

function fitsYou(item: Accessory, fit: FitChoice): boolean {
  return item.fit === null || fit === 'both' || item.fit === fit
}

function cheapest(items: Accessory[]): Accessory | null {
  return items.reduce<Accessory | null>(
    (best, item) => (best === null || item.priceUsd < best.priceUsd ? item : best),
    null,
  )
}

/** "Warmer" or "Warmest" on the store's own scale, for items with no °F rating. */
function hasWarmLabel(item: Accessory): boolean {
  return /^Warme(r|st)\b/.test(item.storeWarmthLabel ?? '')
}

/**
 * Asmii's rule (2026-10-29): a real rating that covers the day comes first; when nothing
 * rated is warm enough, fall back to the store's Warmer / Warmest label, and say so.
 * To fit a budget (2026-11-05), a cheaper labeled item may replace a rated one.
 */
function warmEnough(
  candidates: Accessory[],
  conditions: KitConditions,
  slot: KitPick['slot'],
  toFitBudget: boolean,
): KitPick {
  const { feelsLikeF, unit } = conditions
  const rated = cheapest(
    candidates.filter((item) => item.ratedToF !== null && item.ratedToF <= feelsLikeF),
  )
  const labeled = cheapest(candidates.filter(hasWarmLabel))
  if (toFitBudget && rated && labeled && labeled.priceUsd < rated.priceUsd) {
    return {
      slot,
      item: labeled,
      reason: `No warmth rating found; picked by the store's "${labeled.storeWarmthLabel}" label, to fit your budget.`,
    }
  }
  if (rated) {
    return {
      slot,
      item: rated,
      reason: `Warm to ${accessoryWarmthLabel(rated, unit)}, enough for ${formatTemp(feelsLikeF, unit)}.`,
    }
  }
  if (labeled) {
    return {
      slot,
      item: labeled,
      reason: `No warmth rating found; picked by the store's "${labeled.storeWarmthLabel}" label.`,
    }
  }
  return {
    slot,
    item: null,
    reason: `None in the app is rated or labeled warm enough for ${formatTemp(feelsLikeF, unit)}.`,
  }
}

/**
 * Mittens keep fingers warmer than gloves, so someone who gets cold easily gets warm-enough
 * mittens when there are any (2026-11-05); otherwise gloves or mittens, as for everyone.
 */
function chooseGloves(
  handwear: Accessory[],
  conditions: KitConditions,
  toFitBudget: boolean,
): KitPick {
  if (conditions.runsCold) {
    const mittens = handwear.filter((item) => item.kind === 'mittens')
    const pick = warmEnough(mittens, conditions, 'Gloves', toFitBudget)
    if (pick.item)
      return { ...pick, reason: `Mittens, because you get cold easily. ${pick.reason}` }
  }
  return warmEnough(handwear, conditions, 'Gloves', toFitBudget)
}

/**
 * Gloves, a hat, boots, and (on very cold days) a scarf to go with the jacket, for the same
 * weather and fit. With
 * toFitBudget, each slot takes the cheapest warm-enough item, rated or labeled.
 */
export function chooseKit(
  conditions: KitConditions,
  fit: FitChoice,
  { toFitBudget = false }: { toFitBudget?: boolean } = {},
): KitPick[] {
  const wet = conditions.precipitation !== 'none'
  const ofKind = (kinds: AccessoryKind[]) =>
    ACCESSORIES.filter((item) => kinds.includes(item.kind) && fitsYou(item, fit))

  const gloves = chooseGloves(ofKind(['gloves', 'mittens']), conditions, toFitBudget)

  const boots = warmEnough(
    ofKind(['boots']).filter((item) => !wet || item.water === 'waterproof'),
    conditions,
    'Boots',
    toFitBudget,
  )

  // No hat publishes a rating, so pick on keeping snow or rain off, then price.
  const hats = ofKind(['hat'])
  const dryHat = wet ? cheapest(hats.filter((item) => item.water !== null)) : null
  const hatItem = dryHat ?? cheapest(hats)
  const hat: KitPick = {
    slot: 'Hat',
    item: hatItem,
    reason:
      hatItem === null
        ? 'No hats in the app yet.'
        : dryHat
          ? `No hat publishes a warmth rating; the cheapest that keeps out ${conditions.precipitation}.`
          : 'No hat publishes a warmth rating; the cheapest one.',
  }

  // A scarf only on days the outfit rules would add one (15°F feels-like or colder, sooner
  // for someone who runs cold), so the kit and Today's outfit agree.
  if (!scarfHelps(conditions.feelsLikeF, conditions.runsCold ? 'cold' : 'average')) {
    return [gloves, hat, boots]
  }
  // No scarf publishes a rating, so the cheapest one.
  const scarfItem = cheapest(ofKind(['scarf']))
  const scarf: KitPick = {
    slot: 'Scarf',
    item: scarfItem,
    reason:
      scarfItem === null
        ? 'No scarves in the app yet.'
        : 'No scarf publishes a warmth rating; the cheapest one, for your neck and face.',
  }
  return [gloves, hat, boots, scarf]
}

/** What the kit costs, leaving out slots where nothing fit. */
export function kitCostUsd(kit: KitPick[]): number {
  return kit.reduce((total, pick) => total + (pick.item?.priceUsd ?? 0), 0)
}

/**
 * Asmii's rule (2026-11-05): the budget buys the jacket first. Gloves, a hat, boots, and a scarf
 * are then added in that order while they fit what's left; anything the weather needs that
 * still doesn't fit is marked overBudget. Filling is tried preferring rated gear and preferring
 * cheaper gear, and whichever fits more of the kit wins (rated gear on a tie), so $200 gloves
 * don't crowd out a hat and boots.
 */
export function fitKitToBudget(
  conditions: KitConditions,
  fit: FitChoice,
  leftUsd: number,
): KitPick[] {
  const preferred = chooseKit(conditions, fit)
  const cheaper = chooseKit(conditions, fit, { toFitBudget: true })
  const ratedFirst = fillInOrder(preferred, cheaper, leftUsd, false)
  const cheapestFirst = fillInOrder(preferred, cheaper, leftUsd, true)
  const fitting = (kit: KitPick[]) => kit.filter((pick) => pick.item && !pick.overBudget).length
  return fitting(cheapestFirst) > fitting(ratedFirst) ? cheapestFirst : ratedFirst
}

function fillInOrder(
  preferred: KitPick[],
  cheaper: KitPick[],
  leftUsd: number,
  cheaperFirst: boolean,
): KitPick[] {
  let left = leftUsd
  return preferred.map((pick, slot) => {
    if (pick.item === null) return pick
    const options = cheaperFirst ? [cheaper[slot], pick] : [pick, cheaper[slot]]
    const choice = options.find((option) => option.item !== null && option.item.priceUsd <= left)
    if (choice?.item) {
      left = Math.round((left - choice.item.priceUsd) * 100) / 100
      return choice
    }
    // Show the cheapest warm-enough option, since it's the closest to fitting; it didn't fit,
    // so its reason mustn't claim it was picked "to fit your budget".
    const closest = cheaper[slot]
    return {
      ...closest,
      reason: closest.reason.replace(', to fit your budget.', '.'),
      overBudget: true,
    }
  })
}
