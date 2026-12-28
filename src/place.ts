import { fetchJson } from './fetchJson'

/**
 * Where Today's outfit gets its weather. Champaign is the default; Asmii can pick another city
 * by name or use their location (2026-11-09). Jacket advice and the readiness check stay
 * Champaign's, since the app is a guide to a Champaign winter.
 */
export interface Place {
  /** Short name for headings, e.g. "Chicago" or "your location". */
  name: string
  /** Fuller name for lists, e.g. "Chicago, Illinois, United States". */
  label: string
  latitude: number
  longitude: number
}

export const CHAMPAIGN: Place = {
  name: 'Champaign',
  label: 'Champaign, Illinois, United States',
  latitude: 40.1164,
  longitude: -88.2434,
}

export function isPlace(value: unknown): value is Place {
  if (typeof value !== 'object' || value === null) return false
  const place = value as Record<string, unknown>
  return (
    typeof place.name === 'string' &&
    place.name !== '' &&
    typeof place.label === 'string' &&
    typeof place.latitude === 'number' &&
    place.latitude >= -90 &&
    place.latitude <= 90 &&
    typeof place.longitude === 'number' &&
    place.longitude >= -180 &&
    place.longitude <= 180
  )
}

/**
 * The place for "Use my location". Rounded to two decimals (about 1 km), which is plenty for a
 * forecast and avoids sending your exact position to the weather service.
 */
export function placeFromCoordinates(latitude: number, longitude: number): Place | null {
  const place = {
    name: 'your location',
    label: 'Your location',
    latitude: Math.round(latitude * 100) / 100,
    longitude: Math.round(longitude * 100) / 100,
  }
  return isPlace(place) ? place : null
}

interface GeocodingResult {
  name?: unknown
  admin1?: unknown
  country?: unknown
  latitude?: unknown
  longitude?: unknown
}

/** Turns an Open-Meteo city search response into places, skipping anything malformed. */
export function parsePlaces(data: unknown): Place[] {
  const results = (data as { results?: unknown })?.results
  if (!Array.isArray(results)) return []
  return results.flatMap((value: unknown) => {
    if (typeof value !== 'object' || value === null) return []
    const result = value as GeocodingResult
    const parts = [result.name, result.admin1, result.country].filter(
      (part): part is string => typeof part === 'string' && part !== '',
    )
    const place = {
      name: String(result.name ?? ''),
      label: parts.join(', '),
      // Read as-is, not with Number(): Number(null) is 0, which would put a city at 0, 0.
      latitude: result.latitude,
      longitude: result.longitude,
    }
    return isPlace(place) ? [place] : []
  })
}

const MAX_QUERY_LENGTH = 100

/** Up to five cities matching a name, from Open-Meteo's free city search (no key needed). */
export async function searchPlaces(query: string): Promise<Place[]> {
  // No city name is anywhere near 100 characters; a longer paste is cut rather than sent whole.
  const name = Array.from(query.trim()).slice(0, MAX_QUERY_LENGTH).join('').trim()
  if (name.length < 2) return []
  const url =
    'https://geocoding-api.open-meteo.com/v1/search' +
    `?name=${encodeURIComponent(name)}&count=5&language=en&format=json`
  return parsePlaces(await fetchJson(url, 'city search'))
}

/**
 * The person's location from the browser, rounded like placeFromCoordinates. The browser asks
 * them first; a refusal or failure rejects with a message saying which.
 */
export function findMyPlace(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error("This browser can't share your location."))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const place = placeFromCoordinates(position.coords.latitude, position.coords.longitude)
        if (place) resolve(place)
        else reject(new Error("Couldn't read your location."))
      },
      () => reject(new Error('Location is turned off or was declined.')),
      { timeout: 10_000 },
    )
  })
}
