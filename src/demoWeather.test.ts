import { describe, expect, it } from 'vitest'
import { demoScenarioFromSearch, demoForecastHours } from './demoWeather'

describe('demo weather (for recording the video)', () => {
  it('only turns on with a known ?demo= link', () => {
    expect(demoScenarioFromSearch('?demo=icy')?.label).toBe('an icy morning')
    expect(demoScenarioFromSearch('?demo=frostbite')?.label).toBe('a bitter cold day')
    expect(demoScenarioFromSearch('?demo=spaceship')).toBeNull()
    expect(demoScenarioFromSearch('')).toBeNull()
  })

  it('makes three days of hours from now, with the weather the scenario shows', () => {
    const now = new Date('2026-01-20T08:20:00')
    const icy = demoForecastHours(demoScenarioFromSearch('?demo=icy')!, now)
    expect(icy).toHaveLength(72)
    expect(icy[0].time).toBe('2026-01-20T08:00')
    expect(icy.slice(0, 6).some((hour) => hour.icy)).toBe(true)
    const bitter = demoForecastHours(demoScenarioFromSearch('?demo=frostbite')!, now)
    expect(Math.min(...bitter.slice(0, 6).map((hour) => hour.feelsLikeF))).toBeLessThanOrEqual(-19)
  })
})
