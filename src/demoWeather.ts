import type { HourlyForecast } from './forecast'

/**
 * Sample weather for recording the video (Asmii, 2026-11-18), so the icy and frostbite
 * warnings can be shown on any day. Only a hidden ?demo= link turns it on, the screen says
 * plainly that it isn't the real forecast, and "How did it feel?" is hidden while it's on.
 */
export interface DemoScenario {
  key: string
  /** "an icy morning", for "Demo weather (an icy morning)". */
  label: string
  /** The weather for an hour, counting from now (0 is the current hour). */
  hour: (hoursFromNow: number) => Omit<HourlyForecast, 'time'>
}

const SCENARIOS: DemoScenario[] = [
  {
    key: 'icy',
    label: 'an icy morning',
    // Just below freezing, with freezing drizzle two to four hours from now and again tomorrow.
    hour: (n) =>
      (n >= 2 && n <= 4) || (n >= 30 && n <= 32)
        ? { feelsLikeF: 28, precipitation: 'rain', icy: true }
        : { feelsLikeF: 30 + (n % 3), precipitation: 'none' },
  },
  {
    key: 'frostbite',
    label: 'a bitter cold day',
    // Past the National Weather Service's -19°F frostbite threshold, with light snow later.
    hour: (n) => ({ feelsLikeF: -22 - (n % 4), precipitation: n >= 3 && n <= 5 ? 'snow' : 'none' }),
  },
]

/** The demo scenario a page address asks for, e.g. "?demo=icy", or null for real weather. */
export function demoScenarioFromSearch(search: string): DemoScenario | null {
  const key = new URLSearchParams(search).get('demo')
  return SCENARIOS.find((scenario) => scenario.key === key) ?? null
}

/** Three days of sample hours starting this hour, in the same shape as the real forecast. */
export function demoForecastHours(scenario: DemoScenario, now: Date): HourlyForecast[] {
  const start = new Date(now)
  start.setMinutes(0, 0, 0)
  return Array.from({ length: 72 }, (_, n) => {
    const at = new Date(start.getTime() + n * 60 * 60 * 1000)
    const pad = (value: number) => String(value).padStart(2, '0')
    const time = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:00`
    return { time, ...scenario.hour(n) }
  })
}
