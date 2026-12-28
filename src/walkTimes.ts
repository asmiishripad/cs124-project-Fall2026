/**
 * My walk times (Asmii, 2026-11-18): when you're usually outside, e.g. between classes, so
 * outfits plan for those hours instead of only right now.
 */

/** A few walks a day is plenty, and keeps the list short on a phone. */
export const MAX_WALK_TIMES = 4

const WALK_TIME = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isWalkTime(value: unknown): value is string {
  return typeof value === 'string' && WALK_TIME.test(value)
}

/** Checks saved walk times, so a broken save can't confuse the outfit. */
export function isWalkTimes(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_WALK_TIMES && value.every(isWalkTime)
}

/** The times with this one added, in order, without repeats, and at most four. */
export function addWalkTime(times: string[], time: string): string[] {
  if (!isWalkTime(time) || times.includes(time) || times.length >= MAX_WALK_TIMES) return times
  return [...times, time].sort()
}

/** "17:15" → "5:15 PM". */
export function formatWalkTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const suffix = hours < 12 ? 'AM' : 'PM'
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

/** The forecast hour a walk falls in: a 5:15 PM walk uses the 5 PM forecast. */
export function walkHour(time: string): number {
  return Number(time.slice(0, 2))
}

/** "9:50 AM and 5:15 PM", or "9:50 AM, 12:30 PM, and 5:15 PM". */
export function listWalkTimes(times: string[]): string {
  const words = times.map(formatWalkTime)
  if (words.length <= 2) return words.join(' and ')
  return `${words.slice(0, -1).join(', ')}, and ${words[words.length - 1]}`
}

/** Advice for a walk in the dark, after the note that says when it is. */
export const BE_SEEN = 'wear something bright or reflective.'

/**
 * "Your 5:15 PM walk is after dark (sunset 4:51 PM)" for the first of these walk times that's
 * before sunrise or after sunset, or null when they're all in daylight (or the times are
 * missing). Times are "HH:MM", in the forecast's own time zone.
 */
export function darkWalkNote(
  walkTimes: string[],
  sunrise: string | undefined,
  sunset: string | undefined,
): string | null {
  for (const time of [...walkTimes].sort()) {
    if (sunrise && time < sunrise) {
      return `Your ${formatWalkTime(time)} walk is before sunrise (${formatWalkTime(sunrise)})`
    }
    if (sunset && time > sunset) {
      return `Your ${formatWalkTime(time)} walk is after dark (sunset ${formatWalkTime(sunset)})`
    }
  }
  return null
}
