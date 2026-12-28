import { describe, expect, it } from 'vitest'
import {
  isSavedWinter,
  lastWinter,
  parseWinterClimate,
  winterDayFrom,
  type WinterClimate,
} from './winterClimate'

/** An Open-Meteo history reply with one value per day. */
function history(coldestF: (number | null)[], snowDays = 0, rainDays = 0) {
  const time = coldestF.map((_, i) => `2025-12-${String((i % 28) + 1).padStart(2, '0')}`)
  return {
    daily: {
      time,
      apparent_temperature_min: coldestF,
      snowfall_sum: coldestF.map((_, i) => (i < snowDays ? 1.2 : 0)),
      rain_sum: coldestF.map((_, i) => (i >= coldestF.length - rainDays ? 3 : null)),
    },
  }
}

describe('winter climate', () => {
  it('uses the most recent winter that has fully ended', () => {
    expect(lastWinter(new Date('2026-11-12T12:00'))).toEqual({
      firstDay: '2025-12-01',
      lastDay: '2026-02-28',
    })
    // In January, last winter is the one before, since this one isn't over.
    expect(lastWinter(new Date('2027-01-15T12:00'))).toEqual({
      firstDay: '2025-12-01',
      lastDay: '2026-02-28',
    })
    expect(lastWinter(new Date('2028-06-01T12:00')).lastDay).toBe('2028-02-29')
  })

  it("sums up a winter: the median day's coldest feels-like, and days with snow and rain", () => {
    const coldest = Array.from({ length: 90 }, (_, i) => i - 30) // -30°F to 59°F
    const climate = parseWinterClimate(history(coldest, 21, 22))
    expect(climate).toMatchObject({ typicalColdestF: 15, snowDays: 21, rainDays: 22 })
  })

  it('leaves out missing days instead of reading them as 0°F', () => {
    const coldest = [...Array(70).fill(-10), ...Array(20).fill(null)]
    expect(parseWinterClimate(history(coldest)).typicalColdestF).toBe(-10)
  })

  it('says no reliable data was found rather than guessing from too few days', () => {
    const thin = [...Array(30).fill(10), ...Array(60).fill(null)]
    expect(() => parseWinterClimate(history(thin))).toThrow('No reliable winter data')
    expect(() => parseWinterClimate({ error: true })).toThrow()
    expect(() => parseWinterClimate(null)).toThrow()
  })
})

describe('winterDayFrom', () => {
  const winter = (typicalColdestF: number, snowDays: number, rainDays: number): WinterClimate => ({
    firstDay: '2025-12-01',
    lastDay: '2026-02-28',
    typicalColdestF,
    snowDays,
    rainDays,
  })

  it('plans for snow unless rain clearly wins, as last winter in each city would', () => {
    expect(winterDayFrom(winter(12, 21, 22))).toEqual({ feelsLikeF: 12, precipitation: 'snow' }) // Champaign
    expect(winterDayFrom(winter(1, 34, 16))?.precipitation).toBe('snow') // Minneapolis
    expect(winterDayFrom(winter(35, 6, 55))?.precipitation).toBe('rain') // Seattle
  })

  it('counts rain as winning from exactly 1.5 times the snow days', () => {
    expect(winterDayFrom(winter(20, 10, 15))?.precipitation).toBe('rain')
    expect(winterDayFrom(winter(20, 10, 14))?.precipitation).toBe('snow')
    expect(winterDayFrom(winter(20, 0, 0))?.precipitation).toBe('none')
  })

  it("needs no winter jacket from 55°F, the same line as Today's outfit", () => {
    expect(winterDayFrom(winter(55, 0, 40))).toBeNull()
    expect(winterDayFrom(winter(54, 0, 40))).not.toBeNull()
  })
})

describe('isSavedWinter', () => {
  const real = {
    firstDay: '2025-12-01',
    lastDay: '2026-02-28',
    typicalColdestF: 1,
    snowDays: 34,
    rainDays: 16,
  }

  it('accepts a real saved winter, or none for Champaign', () => {
    expect(isSavedWinter(real)).toBe(true)
    expect(isSavedWinter(null)).toBe(true)
  })

  it('refuses a broken or edited save instead of planning picks from it', () => {
    expect(isSavedWinter({ ...real, typicalColdestF: '1' })).toBe(false)
    expect(isSavedWinter({ ...real, typicalColdestF: -400 })).toBe(false)
    expect(isSavedWinter({ ...real, snowDays: -2 })).toBe(false)
    expect(isSavedWinter({ ...real, rainDays: 2.5 })).toBe(false)
    expect(isSavedWinter({ ...real, firstDay: 'last winter' })).toBe(false)
    expect(isSavedWinter({ typicalColdestF: 1 })).toBe(false)
    expect(isSavedWinter('cold')).toBe(false)
  })
})
