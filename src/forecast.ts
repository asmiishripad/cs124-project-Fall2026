import { fetchJson } from './fetchJson'
import type { Place } from './place'
import type { Precipitation } from './suggestJacket'

export interface HourlyForecast {
  /** Local time at the forecast's place, e.g. "2026-10-13T17:00". */
  time: string
  feelsLikeF: number
  precipitation: Precipitation
  /** Freezing rain or freezing drizzle this hour, so sidewalks are likely icy. */
  icy?: boolean
}

/** The current hour plus the next 5, so a user can see what it will feel like later today. */
export const NEXT_HOURS = 6
/** Enough hours to reach the end of the day after tomorrow's daytime, from any time today. */
const FORECAST_HOURS = 72
/** Daytime for planning outfits: when you're walking to and from class (Asmii, 2026-11-06). */
const DAYTIME_FIRST_HOUR = 8
const DAYTIME_LAST_HOUR = 18

/** The forecast for a place, in its own local time ("auto"), so hours read like a clock there. */
function forecastUrl(place: Place): string {
  return (
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${place.latitude}&longitude=${place.longitude}` +
    '&hourly=apparent_temperature,weather_code&daily=sunrise,sunset&temperature_unit=fahrenheit' +
    `&timezone=auto&forecast_hours=${FORECAST_HOURS}`
  )
}

/** WMO codes 56–57 (freezing drizzle) and 66–67 (freezing rain): rain that ices sidewalks. */
function isFreezingRain(code: number): boolean {
  return code === 56 || code === 57 || code === 66 || code === 67
}

/**
 * Rain or snow from a WMO weather code, the standard codes Open-Meteo uses:
 * 71–77 and 85–86 are snow; 51–67, 80–82 and 95–99 are drizzle, rain, or storms.
 */
export function precipitationFromWeatherCode(code: number): Precipitation {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rain'
  return 'none'
}

interface OpenMeteoHourly {
  time?: unknown
  apparent_temperature?: unknown
  weather_code?: unknown
}

/** A real, finite number; not null, text, or NaN (Number(null) would be 0). */
export function isRealNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Turns an Open-Meteo response into hourly forecasts, or throws if it is malformed. */
export function parseForecast(data: unknown): HourlyForecast[] {
  const hourly = (data as { hourly?: OpenMeteoHourly })?.hourly
  const times = hourly?.time
  const temps = hourly?.apparent_temperature
  const codes = hourly?.weather_code
  if (
    !Array.isArray(times) ||
    !Array.isArray(temps) ||
    !Array.isArray(codes) ||
    times.length !== temps.length ||
    times.length !== codes.length
  ) {
    throw new Error('The forecast came back in an unexpected format.')
  }
  // Open-Meteo sends null for an hour it has no data for. Number(null) is 0, so reading it
  // as a number would show a made-up 0°F (or a dry hour); those hours are skipped instead.
  const hours = times.flatMap((time, i): HourlyForecast[] => {
    const feelsLikeF = temps[i]
    const code = codes[i]
    if (typeof time !== 'string' || !isRealNumber(feelsLikeF) || !isRealNumber(code)) return []
    const hour: HourlyForecast = {
      time,
      feelsLikeF,
      precipitation: precipitationFromWeatherCode(code),
    }
    if (isFreezingRain(code)) hour.icy = true
    return [hour]
  })
  if (hours.length === 0) {
    throw new Error('The forecast came back without temperatures.')
  }
  return hours
}

/** Each day's sunrise or sunset as "16:51", by date ("2026-01-20"), in the place's own time. */
export type DailyTimes = Record<string, string>

const DAILY_TIME = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/

/**
 * Sunrises or sunsets from an Open-Meteo reply, skipping missing or malformed ones (never
 * guessed).
 */
export function parseDailyTimes(data: unknown, field: 'sunrise' | 'sunset'): DailyTimes {
  const values = (data as { daily?: Record<string, unknown> } | null)?.daily?.[field]
  if (!Array.isArray(values)) return {}
  const byDate: DailyTimes = {}
  for (const value of values) {
    const match = typeof value === 'string' ? DAILY_TIME.exec(value) : null
    if (match) byDate[match[1]] = match[2]
  }
  return byDate
}

export async function fetchForecast(
  place: Place,
): Promise<{ hours: HourlyForecast[]; sunrises: DailyTimes; sunsets: DailyTimes }> {
  const data = await fetchJson(forecastUrl(place), 'weather service')
  return {
    hours: parseForecast(data),
    sunrises: parseDailyTimes(data, 'sunrise'),
    sunsets: parseDailyTimes(data, 'sunset'),
  }
}

/** Only suggest another hour when it's this much warmer, so steady days stay quiet. */
const WORTH_WAITING_FOR_F = 5

export interface BestWalkTime {
  hour: HourlyForecast
  /** How much warmer it feels than now, rounded; 0 or less when it's only drier. */
  warmerByF: number
  /** True when it's raining or snowing now but this hour is dry. */
  drierThanNow: boolean
}

/**
 * A better hour to walk in the next few hours, or null when now is about as good: prefers a
 * dry hour when it's wet now, then the warmest, and only when the difference is worth waiting
 * for (5°F, or dry instead of wet).
 */
export function bestWalkTime(hours: HourlyForecast[]): BestWalkTime | null {
  const [now, ...later] = hours
  if (now === undefined || later.length === 0) return null
  const dryLater = later.filter((hour) => hour.precipitation === 'none')
  const nowWet = now.precipitation !== 'none'
  const candidates = nowWet && dryLater.length > 0 ? dryLater : later
  const warmest = candidates.reduce((best, hour) =>
    hour.feelsLikeF > best.feelsLikeF ? hour : best,
  )
  const warmerByF = Math.round(warmest.feelsLikeF - now.feelsLikeF)
  const drierThanNow = nowWet && warmest.precipitation === 'none'
  if (!drierThanNow && warmerByF < WORTH_WAITING_FOR_F) return null
  return { hour: warmest, warmerByF, drierThanNow }
}

/** One upcoming day's daytime weather, for planning an outfit the night before. */
export interface DayForecast {
  /** "2026-11-07". */
  date: string
  /** The coldest feels-like temperature between 8 AM and 6 PM. */
  coldestFeelsLikeF: number
  /** Snow if any daytime hour has snow, else rain if any has rain. */
  precipitation: Precipitation
  /** When that rain or snow starts, e.g. "2026-11-07T15:00"; null on a dry day. */
  precipitationStarts: string | null
  /** When freezing rain or drizzle starts, if it does in the daytime. */
  icyStarts?: string
}

/**
 * Tomorrow's and the day after's daytime (8 AM – 6 PM), from the hourly forecast; or, when you
 * have walk times, just those hours (e.g. [9, 17]).
 */
export function upcomingDays(
  hours: HourlyForecast[],
  count = 2,
  walkHours: number[] = [],
): DayForecast[] {
  const today = hours[0]?.time.slice(0, 10)
  const byDate = new Map<string, HourlyForecast[]>()
  for (const hour of hours) {
    const date = hour.time.slice(0, 10)
    const clock = Number(hour.time.slice(11, 13))
    const counts =
      walkHours.length > 0
        ? walkHours.includes(clock)
        : clock >= DAYTIME_FIRST_HOUR && clock <= DAYTIME_LAST_HOUR
    if (date === today || !counts) continue
    byDate.set(date, [...(byDate.get(date) ?? []), hour])
  }
  return [...byDate.entries()].slice(0, count).map(([date, daytime]) => {
    const wet =
      daytime.find((hour) => hour.precipitation === 'snow') ??
      daytime.find((hour) => hour.precipitation === 'rain')
    const day: DayForecast = {
      date,
      coldestFeelsLikeF: Math.round(coldestHour(daytime).feelsLikeF),
      precipitation: wet?.precipitation ?? 'none',
      precipitationStarts: wet?.time ?? null,
    }
    const icy = daytime.find((hour) => hour.icy)
    if (icy) day.icyStarts = icy.time
    return day
  })
}

/** "2026-11-07" → "Saturday". */
export function weekdayName(date: string): string {
  // Noon avoids the date shifting across a time-zone boundary.
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' })
}

export function coldestHour(hours: HourlyForecast[]): HourlyForecast {
  return hours.reduce((coldest, hour) => (hour.feelsLikeF < coldest.feelsLikeF ? hour : coldest))
}

/** "2026-10-13T17:00" → "5 PM". */
export function formatHour(time: string): string {
  const hour24 = Number(time.slice(11, 13))
  const suffix = hour24 < 12 ? 'AM' : 'PM'
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12
  return `${hour12} ${suffix}`
}
