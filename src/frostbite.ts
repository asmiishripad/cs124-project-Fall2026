import { formatTemp, type TempUnit } from './temperature'

/** Where the frostbite numbers come from, linked next to every warning. */
export const NWS_WIND_CHILL_URL = 'https://www.weather.gov/safety/cold-wind-chill-chart'

/**
 * The National Weather Service's stated example (checked 2026-11-08): "the wind chill is
 * -19°F. At this wind chill temperature, exposed skin can freeze in 30 minutes." Its chart
 * also shades 10- and 5-minute zones, but those depend on wind and air temperature together,
 * so the app doesn't guess their edges from a feels-like number.
 */
const FROSTBITE_30_MIN_WIND_CHILL_F = -19

/**
 * A frostbite warning for a feels-like temperature, or null when it's warmer than the NWS
 * threshold. Feels-like from Open-Meteo is close to, but not exactly, the NWS wind chill.
 */
export function frostbiteWarning(feelsLikeF: number, unit: TempUnit = 'F'): string | null {
  if (feelsLikeF > FROSTBITE_30_MIN_WIND_CHILL_F) return null
  const threshold = formatTemp(FROSTBITE_30_MIN_WIND_CHILL_F, unit)
  return (
    `Frostbite risk: at a wind chill of ${threshold}, exposed skin can freeze in about 30 minutes, ` +
    "and faster when it's colder. Cover your face, ears, and hands."
  )
}
