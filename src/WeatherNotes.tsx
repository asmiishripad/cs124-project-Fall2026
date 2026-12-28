import ExternalLink from './ExternalLink'
import { NWS_WIND_CHILL_URL, frostbiteWarning } from './frostbite'
import { bestWalkTime, formatHour, type BestWalkTime, type HourlyForecast } from './forecast'
import Icon from './Icon'
import { formatTempChange, useTempUnit, type TempUnit } from './temperature'
import { formatWalkTime, BE_SEEN, darkWalkNote } from './walkTimes'

/* Notes about today's weather beside the outfit: the best time to walk, icy sidewalks, and
   frostbite. */

/** "8°F warmer than now, and dry" or "Dry instead of rain" for the best hour to walk. */
function bestWalkReason(best: BestWalkTime, nowWeather: string, unit: TempUnit): string {
  const change = formatTempChange(Math.abs(best.warmerByF), unit)
  if (!best.drierThanNow) return `${change} warmer than now`
  if (best.warmerByF > 0) return `${change} warmer than now, and dry`
  if (best.warmerByF < 0) return `Dry instead of ${nowWeather}, though ${change} colder`
  return `Dry instead of ${nowWeather}`
}

/** The best hour to walk in the next few hours, when it's worth waiting for. */
export function BestWalkTimeNote({ hours }: { hours: HourlyForecast[] }) {
  const unit = useTempUnit()
  const best = bestWalkTime(hours)
  if (best === null) return null
  return (
    <p className="later-note best-walk">
      <Icon name="clock" />
      <span>
        <strong>Best time to walk: {formatHour(best.hour.time)}.</strong>{' '}
        {bestWalkReason(best, hours[0].precipitation, unit)}.
      </span>
    </p>
  )
}

/**
 * Rain or snow coming later in the next few hours while it's dry now, so "and dry" for now isn't
 * the whole story (found in the video dry run, 2026-11-22).
 */
export function LaterWeatherNote({ hours }: { hours: HourlyForecast[] }) {
  if (hours.length === 0 || hours[0].precipitation !== 'none') return null
  const wet = hours.find((hour) => hour.precipitation !== 'none')
  // Freezing rain gets the icy sidewalk warning instead, so it isn't said twice.
  if (!wet || wet.icy) return null
  const kind = wet.precipitation === 'snow' ? 'snow' : 'rain'
  const advice =
    kind === 'snow'
      ? 'waterproof boots help if you will be out then.'
      : 'take an umbrella or a waterproof jacket if you will be out then.'
  return (
    <p className="later-note">
      <Icon name={kind} />
      <span>
        {kind === 'snow' ? 'Snow' : 'Rain'} from {formatHour(wet.time)}: {advice}
      </span>
    </p>
  )
}

/**
 * When it gets dark today, from the forecast's sunset (2026-11-22): a walk time after dark gets
 * advice to be seen, since winter evenings get dark early. Before sunrise it says it's dark
 * now, not when it gets dark later (2026-11-23).
 */
export function SunsetNote({
  sunrise,
  sunset,
  nowTime,
  walkTimes,
}: {
  /** Today's sunrise, "07:02", or undefined when the forecast didn't include one. */
  sunrise: string | undefined
  /** Today's sunset, "16:51", or undefined when the forecast didn't include one. */
  sunset: string | undefined
  /** The current forecast hour, "2026-01-20T08:00". */
  nowTime: string
  /** Your walk times, "17:15". */
  walkTimes: string[]
}) {
  if (!sunset) return null
  const now = nowTime.slice(11, 16)
  const at = formatWalkTime(sunset)
  const bright = BE_SEEN
  if (now > sunset) {
    return (
      <p className="later-note">
        It's dark out (sunset was {at}): {bright}
      </p>
    )
  }
  if (sunrise && now < sunrise) {
    return (
      <p className="later-note">
        It's dark until sunrise at {formatWalkTime(sunrise)}: {bright}
      </p>
    )
  }
  // Walks still ahead today that start after sunset.
  const darkWalk = darkWalkNote(
    walkTimes.filter((time) => time.slice(0, 2) >= now.slice(0, 2)),
    undefined,
    sunset,
  )
  return (
    <p className="later-note">{darkWalk ? `${darkWalk}: ${bright}` : `It gets dark at ${at}.`}</p>
  )
}

/** Icy sidewalks when freezing rain or drizzle is in the forecast for these hours. */
export function IcyWarning({ hours, nowTime }: { hours: HourlyForecast[]; nowTime: string }) {
  const icy = hours.find((hour) => hour.icy)
  if (!icy) return null
  // Compared with the real current hour: with walk times, the first hour checked may be later.
  const when = icy.time === nowTime ? 'now' : `from ${formatHour(icy.time)}`
  return (
    <p className="weather-warning" role="note">
      <strong>
        Icy sidewalks likely {when} (freezing rain or drizzle in the forecast): wear boots with grip
        and leave extra time.
      </strong>
    </p>
  )
}

/** A frostbite warning with its National Weather Service source, or nothing on milder days. */
export function FrostbiteWarning({ feelsLikeF }: { feelsLikeF: number }) {
  const unit = useTempUnit()
  const warning = frostbiteWarning(feelsLikeF, unit)
  if (warning === null) return null
  return (
    <p className="weather-warning" role="note">
      <strong>{warning}</strong>{' '}
      <ExternalLink href={NWS_WIND_CHILL_URL}>National Weather Service</ExternalLink>
    </p>
  )
}
