import { chooseOutfit, type ColdTolerance } from './outfit'
import type { Precipitation } from './suggestJacket'
import type { OwnedItem } from './wardrobe'
import type { WinterDay } from './winterClimate'

/**
 * Example Champaign winter days to check a wardrobe against. These are examples, not a
 * forecast or a claim about how often each happens.
 */
const WINTER_DAYS: {
  id: string
  label: string
  feelsLikeF: number
  precipitation: Precipitation
}[] = [
  { id: 'mild', label: 'Mild', feelsLikeF: 40, precipitation: 'none' },
  { id: 'cold', label: 'Cold', feelsLikeF: 20, precipitation: 'none' },
  { id: 'very-cold', label: 'Very cold', feelsLikeF: 0, precipitation: 'none' },
  { id: 'bitter', label: 'Bitter cold', feelsLikeF: -15, precipitation: 'none' },
  { id: 'snowy', label: 'Snowy', feelsLikeF: 20, precipitation: 'snow' },
  { id: 'rainy', label: 'Rainy', feelsLikeF: 40, precipitation: 'rain' },
]

export type Readiness = 'ready' | 'almost' | 'not-warm-enough'

export interface DayReadiness {
  id: string
  label: string
  feelsLikeF: number
  precipitation: Precipitation
  readiness: Readiness
  /** What the outfit rules say would help, e.g. "waterproof boots". */
  missing: string[]
}

/**
 * How ready your clothes are for each example day, using the same rules as Today's outfit:
 * ready when nothing is missing, almost when warm enough but something would help, and not
 * warm enough when even your warmest combination falls short.
 */
export function wardrobeReadiness(
  wardrobe: OwnedItem[],
  walkMinutes: number,
  coldTolerance: ColdTolerance,
  /** What "How did it feel?" answers add for a day this cold. */
  marginFor: (feelsLikeF: number) => number = () => 0,
  /** Your local winter's typical cold day, from Find my local winter (Asmii, 2026-11-18). */
  yourWinterDay: WinterDay | null = null,
): DayReadiness[] {
  const days = yourWinterDay
    ? [
        { id: 'your-winter', label: 'A typical cold day where you live', ...yourWinterDay },
        ...WINTER_DAYS,
      ]
    : WINTER_DAYS
  return days.map((day) => {
    const outfit = chooseOutfit(wardrobe, {
      feelsLikeF: day.feelsLikeF,
      walkMinutes,
      precipitation: day.precipitation,
      coldTolerance,
      personalMarginF: marginFor(day.feelsLikeF),
    })
    const readiness: Readiness = outfit.tooCold
      ? 'not-warm-enough'
      : outfit.missing.length > 0
        ? 'almost'
        : 'ready'
    // When even the warmest outfit falls short, the jacket is the main thing missing; saying only
    // "a scarf" would suggest a scarf fixes it (found in the video dry run, 2026-11-22).
    const missing =
      outfit.tooCold && !outfit.missing.includes('a jacket')
        ? ['a warmer jacket', ...outfit.missing]
        : outfit.missing
    return { ...day, readiness, missing }
  })
}
