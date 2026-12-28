import { describe, expect, it } from 'vitest'
import {
  coldestHour,
  formatHour,
  parseForecast,
  parseDailyTimes,
  precipitationFromWeatherCode,
  bestWalkTime,
  upcomingDays,
  weekdayName,
  type HourlyForecast,
} from './forecast'

describe('forecast', () => {
  it('reads hourly feels-like temperatures and rain or snow from an Open-Meteo response', () => {
    const hours = parseForecast({
      hourly: {
        time: ['2026-01-20T08:00', '2026-01-20T09:00'],
        apparent_temperature: [4.2, -1.5],
        weather_code: [3, 73],
      },
    })
    expect(hours).toEqual([
      { time: '2026-01-20T08:00', feelsLikeF: 4.2, precipitation: 'none' },
      { time: '2026-01-20T09:00', feelsLikeF: -1.5, precipitation: 'snow' },
    ])
    expect(coldestHour(hours).time).toBe('2026-01-20T09:00')
  })

  it('rejects a response without temperatures', () => {
    expect(() => parseForecast({})).toThrow()
    expect(() =>
      parseForecast({ hourly: { time: [], apparent_temperature: [], weather_code: [] } }),
    ).toThrow()
    expect(() =>
      parseForecast({ hourly: { time: ['2026-01-20T08:00'], apparent_temperature: [4] } }),
    ).toThrow()
  })

  it('skips hours with missing data instead of reading them as 0°F or dry', () => {
    const hours = parseForecast({
      hourly: {
        time: ['2026-01-20T08:00', '2026-01-20T09:00', '2026-01-20T10:00', '2026-01-20T11:00'],
        apparent_temperature: [4, null, 6, '7'],
        weather_code: [3, 73, null, 3],
      },
    })
    expect(hours).toEqual([{ time: '2026-01-20T08:00', feelsLikeF: 4, precipitation: 'none' }])
  })

  it('rejects a response where every hour is missing its temperature', () => {
    expect(() =>
      parseForecast({
        hourly: { time: ['2026-01-20T08:00'], apparent_temperature: [null], weather_code: [3] },
      }),
    ).toThrow('without temperatures')
    expect(() => parseForecast(null)).toThrow()
    expect(() => parseForecast('not json')).toThrow()
  })

  it('marks freezing rain and freezing drizzle hours as icy, still counting them as rain', () => {
    const hours = parseForecast({
      hourly: {
        time: ['2026-01-20T08:00', '2026-01-20T09:00', '2026-01-20T10:00', '2026-01-20T11:00'],
        apparent_temperature: [30, 29, 28, 27],
        weather_code: [61, 66, 57, 0],
      },
    })
    expect(hours.map((hour) => [hour.precipitation, hour.icy ?? false])).toEqual([
      ['rain', false],
      ['rain', true],
      ['rain', true],
      ['none', false],
    ])
  })

  it("notes when the next days' daytime turns icy", () => {
    const hours = parseForecast({
      hourly: {
        time: ['2026-01-20T20:00', '2026-01-21T09:00', '2026-01-21T15:00', '2026-01-22T12:00'],
        apparent_temperature: [20, 25, 28, 30],
        weather_code: [0, 3, 67, 61],
      },
    })
    const [tomorrow, dayAfter] = upcomingDays(hours)
    expect(tomorrow.icyStarts).toBe('2026-01-21T15:00')
    expect(dayAfter.icyStarts).toBeUndefined()
  })

  it('plans the next days for your walk hours instead of 8 AM – 6 PM when you have them', () => {
    const at = (time: string, feelsLikeF: number): HourlyForecast => ({
      time,
      feelsLikeF,
      precipitation: 'none',
    })
    const hours = [
      at('2026-01-20T22:00', 0),
      at('2026-01-21T09:00', 25),
      at('2026-01-21T12:00', 5), // coldest daytime hour, but not a walk hour
      at('2026-01-21T17:00', 20),
    ]
    expect(upcomingDays(hours)[0].coldestFeelsLikeF).toBe(5)
    expect(upcomingDays(hours, 2, [9, 17])[0].coldestFeelsLikeF).toBe(20)
  })

  it("reads each day's sunrise and sunset, skipping anything malformed", () => {
    const reply = {
      daily: {
        time: ['2026-01-20', '2026-01-21', '2026-01-22'],
        sunrise: ['2026-01-20T07:12', '2026-01-21T07:11', undefined],
        sunset: ['2026-01-20T16:51', null, 'dusk'],
      },
    }
    expect(parseDailyTimes(reply, 'sunset')).toEqual({ '2026-01-20': '16:51' })
    expect(parseDailyTimes(reply, 'sunrise')).toEqual({
      '2026-01-20': '07:12',
      '2026-01-21': '07:11',
    })
    expect(parseDailyTimes({}, 'sunset')).toEqual({})
    expect(parseDailyTimes(null, 'sunrise')).toEqual({})
  })

  it('turns weather codes into rain, snow, or dry', () => {
    expect(precipitationFromWeatherCode(0)).toBe('none')
    expect(precipitationFromWeatherCode(45)).toBe('none')
    expect(precipitationFromWeatherCode(61)).toBe('rain')
    expect(precipitationFromWeatherCode(66)).toBe('rain')
    expect(precipitationFromWeatherCode(75)).toBe('snow')
    expect(precipitationFromWeatherCode(86)).toBe('snow')
    expect(precipitationFromWeatherCode(95)).toBe('rain')
  })

  it('formats hours the way people say them', () => {
    expect(formatHour('2026-01-20T00:00')).toBe('12 AM')
    expect(formatHour('2026-01-20T09:00')).toBe('9 AM')
    expect(formatHour('2026-01-20T12:00')).toBe('12 PM')
    expect(formatHour('2026-01-20T18:00')).toBe('6 PM')
  })

  it("sums up tomorrow's and the day after's daytime, ignoring night and today", () => {
    const hour = (time: string, feelsLikeF: number, precipitation = 'none'): HourlyForecast => ({
      time,
      feelsLikeF,
      precipitation: precipitation as HourlyForecast['precipitation'],
    })
    const hours = [
      hour('2026-01-20T20:00', 10), // today: left out
      hour('2026-01-21T03:00', -20), // tomorrow, 3 AM: night, left out
      hour('2026-01-21T08:00', 12),
      hour('2026-01-21T15:00', 6, 'snow'),
      hour('2026-01-21T18:00', 9, 'snow'),
      hour('2026-01-22T09:00', 30, 'rain'),
      hour('2026-01-22T12:00', 33),
      hour('2026-01-23T12:00', 40), // a third day: only two are wanted
    ]
    expect(upcomingDays(hours)).toEqual([
      {
        date: '2026-01-21',
        coldestFeelsLikeF: 6,
        precipitation: 'snow',
        precipitationStarts: '2026-01-21T15:00',
      },
      {
        date: '2026-01-22',
        coldestFeelsLikeF: 30,
        precipitation: 'rain',
        precipitationStarts: '2026-01-22T09:00',
      },
    ])
    expect(weekdayName('2026-01-21')).toBe('Wednesday')
  })

  it('suggests a warmer or drier hour to walk only when it is worth waiting for', () => {
    const at = (clock: number, feelsLikeF: number, precipitation = 'none'): HourlyForecast => ({
      time: `2026-01-20T${String(clock).padStart(2, '0')}:00`,
      feelsLikeF,
      precipitation: precipitation as HourlyForecast['precipitation'],
    })
    // Warming up: 2 PM is 8°F warmer.
    expect(bestWalkTime([at(9, 10), at(11, 14), at(14, 18), at(16, 15)])).toMatchObject({
      hour: { time: '2026-01-20T14:00' },
      warmerByF: 8,
      drierThanNow: false,
    })
    // Steady: only 3°F warmer at best, so stay quiet.
    expect(bestWalkTime([at(9, 10), at(11, 12), at(14, 13)])).toBeNull()
    // Snowing now, dry at 1 PM even though the warmest hour is still snowy.
    expect(bestWalkTime([at(9, 20, 'snow'), at(11, 25, 'snow'), at(13, 19)])).toMatchObject({
      hour: { time: '2026-01-20T13:00' },
      warmerByF: -1,
      drierThanNow: true,
    })
  })

  describe('exact edges', () => {
    const at = (time: string, feelsLikeF: number): HourlyForecast => ({
      time,
      feelsLikeF,
      precipitation: 'none',
    })

    it('counts 8:00 AM and 6:00 PM as daytime, but not 7 AM or 7 PM', () => {
      const hours = [
        at('2026-01-20T22:00', 0),
        at('2026-01-21T07:00', -30),
        at('2026-01-21T08:00', 10),
        at('2026-01-21T18:00', 5),
        at('2026-01-21T19:00', -30),
      ]
      expect(upcomingDays(hours)[0].coldestFeelsLikeF).toBe(5)
      expect(
        upcomingDays([at('2026-01-20T22:00', 0), at('2026-01-21T08:00', 10)])[0],
      ).toMatchObject({ coldestFeelsLikeF: 10 })
    })

    it('suggests waiting at exactly 5°F warmer, but not 4°F', () => {
      expect(bestWalkTime([at('2026-01-20T09:00', 10), at('2026-01-20T12:00', 15)])).toMatchObject({
        warmerByF: 5,
      })
      expect(bestWalkTime([at('2026-01-20T09:00', 10), at('2026-01-20T12:00', 14)])).toBeNull()
    })

    it('has nothing to suggest with only one hour, or none', () => {
      expect(bestWalkTime([at('2026-01-20T09:00', 10)])).toBeNull()
      expect(bestWalkTime([])).toBeNull()
      expect(upcomingDays([])).toEqual([])
    })
  })
})
