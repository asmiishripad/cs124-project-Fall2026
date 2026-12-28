import { vi } from 'vitest'

/** Fakes the weather service so the forecast never arrives, for tests that don't need it. */
export function stubWeatherStillLoading() {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
}

/**
 * Fakes Open-Meteo's answer: one feels-like °F and weather code per hour (0 dry, 61 rain,
 * 73 snow), starting at 8 AM on 2026-01-20.
 */
export function stubForecast(
  feelsLikeByHour: number[],
  weatherCodes = feelsLikeByHour.map(() => 0),
) {
  const time = feelsLikeByHour.map((_, i) => `2026-01-20T${String(8 + i).padStart(2, '0')}:00`)
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        hourly: { time, apparent_temperature: feelsLikeByHour, weather_code: weatherCodes },
      }),
    }),
  )
}

/** Fakes the browser's location: it either finds a position or is declined. */
export function stubLocation(result: { latitude: number; longitude: number } | 'declined') {
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: {
      getCurrentPosition: (found: PositionCallback, failed: PositionErrorCallback) =>
        result === 'declined'
          ? failed({ code: 1 } as GeolocationPositionError)
          : found({ coords: result } as GeolocationPosition),
    },
  })
}

/**
 * Fakes Open-Meteo's weather history: every day of last winter at this coldest feels-like °F,
 * with snow on the first `snowDays` days and rain on the first `rainDays`.
 */
export function stubWinterHistory(coldestF: number, snowDays: number, rainDays: number, days = 90) {
  const each = Array.from({ length: days }, (_, i) => i)
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        daily: {
          time: each.map((i) => (i === 0 ? '2025-12-01' : '2026-02-28')),
          apparent_temperature_min: each.map(() => coldestF),
          snowfall_sum: each.map((i) => (i < snowDays ? 2 : 0)),
          rain_sum: each.map((i) => (i < rainDays ? 1 : 0)),
        },
      }),
    }),
  )
}
