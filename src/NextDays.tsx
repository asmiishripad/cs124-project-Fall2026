import { weekdayName, formatHour, type DailyTimes, type DayForecast } from './forecast'
import { chooseOutfit, outfitSummary, type ColdTolerance } from './outfit'
import type { OwnedItem } from './wardrobe'
import { formatTemp, useTempUnit, type TempUnit } from './temperature'
import { BE_SEEN, darkWalkNote, listWalkTimes } from './walkTimes'
import { FrostbiteWarning } from './WeatherNotes'

/** "feels like 8°F, snow from 3 PM" for one upcoming day. */
function dayWeather(day: DayForecast, unit: TempUnit): string {
  const feels = `feels like ${formatTemp(day.coldestFeelsLikeF, unit)} at its coldest`
  if (day.precipitation === 'none' || day.precipitationStarts === null) return `${feels}, dry`
  return `${feels}, ${day.precipitation} from ${formatHour(day.precipitationStarts)}`
}

/**
 * Tomorrow and the day after, so you can plan the night before: each day's daytime weather
 * (8 AM – 6 PM) and an outfit from your clothes for its coldest hour.
 */
function NextDays({
  wardrobe,
  days,
  walkMinutes,
  walkTimes,
  coldTolerance,
  marginFor,
  sunrises,
  sunsets,
}: {
  wardrobe: OwnedItem[]
  days: DayForecast[]
  walkTimes: string[]
  walkMinutes: number
  coldTolerance: ColdTolerance
  /** What "How did it feel?" answers add for a day this cold. */
  marginFor: (feelsLikeF: number) => number
  /** Each day's sunrise and sunset, for walks in the dark (2026-11-25). */
  sunrises: DailyTimes
  sunsets: DailyTimes
}) {
  const unit = useTempUnit()
  if (days.length === 0) return null
  return (
    <section className="next-days" aria-labelledby="next-days-heading">
      <h3 id="next-days-heading">The next {days.length === 1 ? 'day' : `${days.length} days`}</h3>
      <p className="sample-note">
        {walkTimes.length > 0
          ? `At your walk times: ${listWalkTimes(walkTimes)}.`
          : "Daytime only, 8 AM to 6 PM, when you're out walking."}
      </p>
      <ul className="next-days-list">
        {days.map((day) => {
          const outfit = chooseOutfit(wardrobe, {
            feelsLikeF: day.coldestFeelsLikeF,
            walkMinutes,
            precipitation: day.precipitation,
            coldTolerance,
            personalMarginF: marginFor(day.coldestFeelsLikeF),
            unit,
          })
          const darkWalk = darkWalkNote(walkTimes, sunrises[day.date], sunsets[day.date])
          return (
            <li key={day.date}>
              <span className="owned-name">{weekdayName(day.date)}</span>
              <span className="owned-detail">{dayWeather(day, unit)}</span>
              <span>
                {outfit.picks.length > 0 ? (
                  <>
                    Wear your <strong>{outfitSummary(outfit)}</strong>.
                  </>
                ) : outfit.tooCold ? (
                  'Nothing in your clothes fits this day.'
                ) : (
                  'No winter jacket needed.'
                )}
                {outfit.tooCold && ' Not warm enough on its own.'}
              </span>
              {outfit.missing.length > 0 && (
                <span className="owned-detail">Would help: {outfit.missing.join(', ')}.</span>
              )}
              {darkWalk && <span className="owned-detail">{`${darkWalk}: ${BE_SEEN}`}</span>}
              {day.icyStarts && (
                <span className="owned-detail">
                  Icy sidewalks likely from {formatHour(day.icyStarts)}: boots with grip.
                </span>
              )}
              <FrostbiteWarning feelsLikeF={day.coldestFeelsLikeF} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default NextDays
