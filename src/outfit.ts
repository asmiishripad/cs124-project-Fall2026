import { keepsYouDry, walkMarginF, type Precipitation } from './suggestJacket'
import { formatTemp, formatTempChange, type TempUnit } from './temperature'
import {
  LAYER_TYPES,
  type AccessoryType,
  type OwnedAccessory,
  type OwnedItem,
  type OwnedJacket,
  type OwnedLayer,
} from './wardrobe'

/** At or above this feels-like temperature, a winter jacket isn't needed. */
export const NO_JACKET_ABOVE_F = 55
/** At or below this, a hat and gloves are worth wearing. */
const HAT_AND_GLOVES_AT_F = 32
/** At or below this, a scarf helps and mittens beat gloves. */
const VERY_COLD_AT_F = 15
/** A jacket rated this far below what's needed will feel too warm. */
const MUCH_WARMER_BY_F = 25
/** Later today only matters if it gets at least this much colder. */
const LATER_COLDER_BY_F = 5

/** How someone handles cold: running cold needs more warmth, running warm less. */
export type ColdTolerance = 'warm' | 'average' | 'cold'

export const COLD_TOLERANCE_CHOICES: { value: ColdTolerance; label: string }[] = [
  { value: 'warm', label: 'I run warm' },
  { value: 'average', label: 'Average' },
  { value: 'cold', label: 'I get cold easily' },
]

/** Extra °F of warmth needed: someone who gets cold easily dresses about 10°F warmer. */
const TOLERANCE_MARGIN_F: Record<ColdTolerance, number> = { warm: -5, average: 0, cold: 10 }

/** Whether a scarf or neck gaiter helps on a day, the rule the kit shares with outfits. */
export function scarfHelps(feelsLikeF: number, coldTolerance: ColdTolerance = 'average'): boolean {
  return feelsLikeF - TOLERANCE_MARGIN_F[coldTolerance] <= VERY_COLD_AT_F
}

export function isColdTolerance(value: unknown): value is ColdTolerance {
  return COLD_TOLERANCE_CHOICES.some((choice) => choice.value === value)
}

export interface OutfitConditions {
  feelsLikeF: number
  walkMinutes: number
  precipitation: Precipitation
  /** Average when left out. */
  coldTolerance?: ColdTolerance
  /** Extra °F to dress for, learned from "How did it feel?" answers; 0 when left out. */
  personalMarginF?: number
  /** How temperatures are written in the reasons and notes; °F when left out. */
  unit?: TempUnit
  /** The coldest it will feel later today, if colder than now. */
  later?: { feelsLikeF: number; whenLabel: string }
}

export interface OutfitPick {
  item: OwnedItem
  reason: string
}

export interface Outfit {
  picks: OutfitPick[]
  /** Things worth knowing: not warm enough, not waterproof, colder later. */
  notes: string[]
  /** Useful items for today that the wardrobe doesn't have yet. */
  missing: string[]
  /** True when even the warmest combination isn't warm enough. */
  tooCold: boolean
}

function layerWarmth(layer: OwnedLayer): number {
  return LAYER_TYPES.find((type) => type.value === layer.layerType)?.extraWarmthF ?? 0
}

function firstAccessory(items: OwnedItem[], types: AccessoryType[]): OwnedAccessory | undefined {
  const accessories = items.filter((item): item is OwnedAccessory => item.kind === 'accessory')
  for (const type of types) {
    const found = accessories.find((item) => item.accessoryType === type)
    if (found) return found
  }
  return undefined
}

/**
 * Picks the least-warm jacket that's warm enough (so you don't overheat), adds
 * layers when no jacket is warm enough on its own, and adds accessories for
 * the cold, rain, and snow. Only ever suggests clothes from the wardrobe.
 */
export function chooseOutfit(wardrobe: OwnedItem[], conditions: OutfitConditions): Outfit {
  const picks: OutfitPick[] = []
  const notes: string[] = []
  const missing: string[] = []
  const { feelsLikeF, precipitation } = conditions
  const unit = conditions.unit ?? 'F'
  const temp = (fahrenheit: number) => formatTemp(fahrenheit, unit)
  // How you handle cold, plus what your "How did it feel?" answers have taught the app.
  const toleranceMarginF =
    TOLERANCE_MARGIN_F[conditions.coldTolerance ?? 'average'] + (conditions.personalMarginF ?? 0)
  // How cold it feels to this person: colder than the forecast for someone who runs cold.
  const feelsToYouF = feelsLikeF - toleranceMarginF
  const neededF = feelsToYouF - walkMarginF(conditions.walkMinutes)
  let tooCold = false

  const jackets = wardrobe.filter((item): item is OwnedJacket => item.kind === 'jacket')
  const layers = wardrobe
    .filter((item): item is OwnedLayer => item.kind === 'layer')
    .sort((a, b) => layerWarmth(b) - layerWarmth(a))

  if (feelsToYouF >= NO_JACKET_ABOVE_F) {
    notes.push(`At ${temp(feelsLikeF)} you don't need a winter jacket today.`)
  } else if (jackets.length === 0) {
    missing.push('a jacket')
    tooCold = true
  } else {
    // Rain soaks a jacket that isn't waterproof, so prefer one that keeps you dry.
    const dry = jackets.filter((jacket) => keepsYouDry(jacket, precipitation))
    const choices = dry.length > 0 ? dry : jackets
    if (dry.length === 0 && precipitation !== 'none') {
      notes.push(`None of your jackets keep out ${precipitation} well.`)
    }
    const warmEnough = choices
      .filter((jacket) => jacket.ratedToF <= neededF)
      .sort((a, b) => b.ratedToF - a.ratedToF)
    const jacket = warmEnough[0] ?? [...choices].sort((a, b) => a.ratedToF - b.ratedToF)[0]
    const walk = conditions.walkMinutes > 5 ? ` on a ${conditions.walkMinutes}-minute walk` : ''
    const tolerance =
      conditions.coldTolerance === 'cold'
        ? ', and you get cold easily'
        : conditions.coldTolerance === 'warm'
          ? ', and you run warm'
          : ''
    picks.push({
      item: jacket,
      reason: `Warm to about ${temp(jacket.ratedToF)}; it feels like ${temp(feelsLikeF)}${walk}${tolerance}.`,
    })

    if (jacket.ratedToF <= neededF - MUCH_WARMER_BY_F) {
      notes.push(
        'This jacket is warmer than you need today. A lighter one would do if you have it.',
      )
    }

    // Not warm enough alone: add the warmest layers until it is (at most two).
    let shortByF = jacket.ratedToF - neededF
    for (const layer of layers) {
      if (shortByF <= 0 || picks.length >= 3) break
      picks.push({
        item: layer,
        reason: `Adds about ${formatTempChange(layerWarmth(layer), unit)} of warmth under your jacket.`,
      })
      shortByF -= layerWarmth(layer)
    }
    if (shortByF > 0) {
      tooCold = true
      notes.push(
        `Even with your layers you'll be about ${formatTempChange(shortByF, unit)} too cold. Keep the walk short.`,
      )
    }
  }

  if (feelsToYouF <= HAT_AND_GLOVES_AT_F) {
    const hat = firstAccessory(wardrobe, ['hat'])
    if (hat)
      picks.push({ item: hat, reason: 'Below freezing, you lose a lot of heat through your head.' })
    else missing.push('a hat')

    const handTypes: AccessoryType[] =
      feelsToYouF <= VERY_COLD_AT_F ? ['mittens', 'gloves'] : ['gloves', 'mittens']
    const hands = firstAccessory(wardrobe, handTypes)
    if (hands) {
      const reason =
        hands.accessoryType === 'mittens' && feelsToYouF <= VERY_COLD_AT_F
          ? 'Mittens keep fingers warmer than gloves in this cold.'
          : 'Keeps your hands from going numb.'
      picks.push({ item: hands, reason })
    } else missing.push('gloves')
  }

  if (feelsToYouF <= VERY_COLD_AT_F) {
    const scarf = firstAccessory(wardrobe, ['scarf'])
    if (scarf) picks.push({ item: scarf, reason: 'Covers your neck and face from the wind.' })
    else missing.push('a scarf or neck gaiter')
  }

  if (precipitation !== 'none') {
    const bootTypes: AccessoryType[] = ['waterproof-boots', 'boots']
    const boots = firstAccessory(wardrobe, bootTypes)
    if (boots) {
      picks.push({
        item: boots,
        reason:
          boots.accessoryType === 'waterproof-boots'
            ? `Keeps your feet dry in the ${precipitation}.`
            : `Better than sneakers in the ${precipitation}, though not fully waterproof.`,
      })
    } else missing.push('waterproof boots')
  }

  if (precipitation === 'rain') {
    const umbrella = firstAccessory(wardrobe, ['umbrella'])
    const jacket = picks.find((pick) => pick.item.kind === 'jacket')?.item
    const jacketIsWaterproof = jacket?.kind === 'jacket' && jacket.water === 'waterproof'
    // Asmii takes an umbrella in the rain even with a waterproof jacket (2026-10-29).
    // On a mild day no jacket is picked, so the umbrella is all that keeps the rain off.
    if (umbrella) {
      picks.push({
        item: umbrella,
        reason: jacketIsWaterproof
          ? 'Keeps rain off your face and bag, too.'
          : jacket
            ? "Your jacket isn't waterproof, so bring this."
            : 'Keeps you dry in the rain.',
      })
    } else if (!jacketIsWaterproof) {
      missing.push('a rain jacket or umbrella')
    }
  }

  const later = conditions.later
  if (later && later.feelsLikeF <= feelsLikeF - LATER_COLDER_BY_F) {
    // Judged as it will feel to this person, like every other rule here.
    const laterToYouF = later.feelsLikeF - toleranceMarginF
    const wearingHat = picks.some(
      (pick) => pick.item.kind === 'accessory' && pick.item.accessoryType === 'hat',
    )
    const extra =
      laterToYouF <= HAT_AND_GLOVES_AT_F && !wearingHat
        ? ' Take your hat and gloves if you have them.'
        : ' Bring an extra layer if you will be out late.'
    notes.push(`It will feel like ${temp(later.feelsLikeF)} by ${later.whenLabel}.${extra}`)
  }

  return { picks, notes, missing, tooCold }
}

/** "puffer + fleece + gloves", for a one-line summary. */
export function outfitSummary(outfit: Outfit): string {
  return outfit.picks.map((pick) => pick.item.name).join(' + ')
}
