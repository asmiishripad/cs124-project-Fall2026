import { useCallback, useEffect, useState } from 'react'
import { demoForecastHours, demoScenarioFromSearch, type DemoScenario } from './demoWeather'
import type { Place } from './place'
import {
  NEXT_HOURS,
  fetchForecast,
  upcomingDays,
  type DayForecast,
  type HourlyForecast,
  type DailyTimes,
} from './forecast'

export type ForecastState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      /** The next few hours, for the strip and today's outfit. */
      hours: HourlyForecast[]
      /** Tomorrow's and the day after's daytime weather, when the forecast reaches them. */
      days: DayForecast[]
      /** Every hour of the forecast (about 3 days), for walk times later today and after. */
      allHours: HourlyForecast[]
      /** Set when showing demo weather from a ?demo= link, not the real forecast. */
      demo?: DemoScenario
      /** When this forecast arrived (ms since 1970), for "Updated 8:05 AM"; not set for demos. */
      loadedAt?: number
      /** True while a newer forecast for the same place loads; this one stays on screen. */
      refreshing?: boolean
      /** Each day's sunrise and sunset, for "It gets dark at 4:51 PM"; empty when missing. */
      sunrises: DailyTimes
      sunsets: DailyTimes
    }

/**
 * A forecast this old is refreshed when you come back to the page, so a phone tab left open
 * overnight doesn't show last night's weather as "Now" (2026-11-23).
 */
const STALE_AFTER_MS = 30 * 60 * 1000

/** Loads a place's weather for the next few hours and days, with a way to retry. */
export function useForecast(place: Place): { forecast: ForecastState; retry: () => void } {
  const [attempt, setAttempt] = useState(0)
  // A ?demo= link shows sample weather for recording the video; read once when the page opens.
  const [demo] = useState(() => demoScenarioFromSearch(window.location.search))
  const [demoHours] = useState(() => (demo ? demoForecastHours(demo, new Date()) : null))
  // Each answer remembers which request it answers, so a new place shows "loading" (and a
  // refresh of the same place keeps the old forecast up) until its own answer arrives, without
  // resetting state inside the effect.
  const placeKey = `${place.latitude},${place.longitude}`
  const request = `${placeKey},${attempt}`
  const [answer, setAnswer] = useState<{
    request: string
    placeKey: string
    forecast: ForecastState
  } | null>(null)

  useEffect(() => {
    if (demo) return
    let cancelled = false
    fetchForecast(place)
      .then(({ hours, sunrises, sunsets }) => {
        if (cancelled) return
        setAnswer({
          request,
          placeKey,
          forecast: {
            status: 'ready',
            hours: hours.slice(0, NEXT_HOURS),
            days: upcomingDays(hours),
            allHours: hours,
            loadedAt: Date.now(),
            sunrises,
            sunsets,
          },
        })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const detail = error instanceof Error ? error.message : 'Something went wrong.'
        setAnswer({ request, placeKey, forecast: { status: 'error', message: detail } })
      })
    return () => {
      cancelled = true
    }
  }, [request, placeKey, place, demo])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  const loadedAt = answer?.forecast.status === 'ready' ? answer.forecast.loadedAt : undefined
  useEffect(() => {
    if (loadedAt === undefined) return
    const loadedAtMs = loadedAt
    function refreshIfStale() {
      if (document.visibilityState === 'visible' && Date.now() - loadedAtMs > STALE_AFTER_MS) {
        retry()
      }
    }
    // Phones report coming back as visibilitychange; a laptop window brought forward, as focus.
    document.addEventListener('visibilitychange', refreshIfStale)
    window.addEventListener('focus', refreshIfStale)
    return () => {
      document.removeEventListener('visibilitychange', refreshIfStale)
      window.removeEventListener('focus', refreshIfStale)
    }
  }, [loadedAt, retry])

  const forecast: ForecastState =
    demo && demoHours
      ? {
          status: 'ready',
          hours: demoHours.slice(0, NEXT_HOURS),
          days: upcomingDays(demoHours),
          allHours: demoHours,
          demo,
          sunrises: {},
          sunsets: {},
        }
      : answer?.request === request
        ? answer.forecast
        : // Refreshing the same place: keep the last forecast up instead of flashing "Checking…".
          answer?.placeKey === placeKey && answer.forecast.status === 'ready'
          ? { ...answer.forecast, refreshing: true }
          : { status: 'loading' }
  return { forecast, retry }
}
