import { fetchJson } from './fetchJson'
import { isRealNumber } from './forecast'
import { NO_JACKET_ABOVE_F } from './outfit'
import type { Place } from './place'
import type { Precipitation } from './suggestJacket'

/**
 * Last winter's real weather near a place, from Open-Meteo's free weather history (no key
 * needed). Asmii's plan (2026-11-12): detect the location, load its winter data, then use it for
 * jacket picks.
 */
export interface WinterClimate {
  /** "2025-12-01". */
  firstDay: string
  /** "2026-02-28". */
  lastDay: string
  /** The median of each day's coldest feels-like temperature, in °F. */
  typicalColdestF: number
  snowDays: number
  rainDays: number
}

/** Fewer days than this with a temperature, and the data is too thin to describe a winter. */
const MIN_DAYS_WITH_DATA = 60

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Checks a saved winter, so an old or edited save can't put bad numbers into the picks. */
function isWinterClimate(value: unknown): value is WinterClimate {
  if (typeof value !== 'object' || value === null) return false
  const winter = value as Record<string, unknown>
  const isDayCount = (count: unknown) =>
    isRealNumber(count) && Number.isInteger(count) && count >= 0 && count <= 366
  return (
    typeof winter.firstDay === 'string' &&
    DATE.test(winter.firstDay) &&
    typeof winter.lastDay === 'string' &&
    DATE.test(winter.lastDay) &&
    isRealNumber(winter.typicalColdestF) &&
    winter.typicalColdestF >= -100 &&
    winter.typicalColdestF <= 130 &&
    isDayCount(winter.snowDays) &&
    isDayCount(winter.rainDays)
  )
}

/** A saved winter, or null for Champaign. */
export function isSavedWinter(value: unknown): value is WinterClimate | null {
  return value === null || isWinterClimate(value)
}

/** December to February of the most recent winter that has fully ended. */
export function lastWinter(today: Date): { firstDay: string; lastDay: string } {
  const endYear = today.getMonth() >= 2 ? today.getFullYear() : today.getFullYear() - 1
  const leap = (endYear % 4 === 0 && endYear % 100 !== 0) || endYear % 400 === 0
  return { firstDay: `${endYear - 1}-12-01`, lastDay: `${endYear}-02-${leap ? 29 : 28}` }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/** Turns an Open-Meteo history reply into a winter summary, or throws if the data is missing. */
export function parseWinterClimate(data: unknown): WinterClimate {
  const daily = (data as { daily?: Record<string, unknown> } | null)?.daily
  const days = daily?.time
  const coldest = daily?.apparent_temperature_min
  const snow = daily?.snowfall_sum
  const rain = daily?.rain_sum
  if (![days, coldest, snow, rain].every(Array.isArray)) {
    throw new Error('The weather history came back in an unexpected format.')
  }
  const dayList = days as unknown[]
  // Missing days come back as null; they're left out, never read as 0°F.
  const coldestF = (coldest as unknown[]).filter(isRealNumber)
  if (coldestF.length < MIN_DAYS_WITH_DATA) {
    throw new Error('No reliable winter data was found for this place.')
  }
  const countDays = (amounts: unknown[]) =>
    amounts.filter((amount) => isRealNumber(amount) && amount > 0).length
  return {
    firstDay: String(dayList[0]),
    lastDay: String(dayList[dayList.length - 1]),
    typicalColdestF: Math.round(median(coldestF)),
    snowDays: countDays(snow as unknown[]),
    rainDays: countDays(rain as unknown[]),
  }
}

export async function fetchWinterClimate(place: Place, today = new Date()): Promise<WinterClimate> {
  const { firstDay, lastDay } = lastWinter(today)
  const url =
    'https://archive-api.open-meteo.com/v1/archive' +
    `?latitude=${place.latitude}&longitude=${place.longitude}` +
    `&start_date=${firstDay}&end_date=${lastDay}` +
    '&daily=apparent_temperature_min,snowfall_sum,rain_sum&temperature_unit=fahrenheit' +
    '&timezone=auto'
  return parseWinterClimate(await fetchJson(url, 'weather history'))
}

/** The day jacket picks plan for: how cold it feels, and the weather to keep out. */
export interface WinterDay {
  feelsLikeF: number
  precipitation: Precipitation
}

/** Rain needs a waterproof jacket, so a winter counts as rainy only when rain clearly wins. */
const RAIN_WINS_BY = 1.5

/**
 * The day to plan jackets for in this winter (Asmii, 2026-11-12): a typical day's coldest
 * feels-like, with rain only when rain days are at least 1.5 times snow days. Null when that
 * day is 55°F or warmer, the same line where Today's outfit drops the winter jacket.
 */
export function winterDayFrom(climate: WinterClimate): WinterDay | null {
  if (climate.typicalColdestF >= NO_JACKET_ABOVE_F) return null
  const { snowDays, rainDays } = climate
  const precipitation: Precipitation =
    snowDays === 0 && rainDays === 0
      ? 'none'
      : rainDays >= snowDays * RAIN_WINS_BY
        ? 'rain'
        : 'snow'
  return { feelsLikeF: climate.typicalColdestF, precipitation }
}
