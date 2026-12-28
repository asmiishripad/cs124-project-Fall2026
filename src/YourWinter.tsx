import { useState } from 'react'
import ExternalLink from './ExternalLink'
import { findMyPlace } from './place'
import { formatTemp, useTempUnit } from './temperature'
import { fetchWinterClimate, winterDayFrom, type WinterClimate } from './winterClimate'

type LookupState =
  { status: 'idle' } | { status: 'working'; message: string } | { status: 'error'; message: string }

/** "Dec 2025 – Feb 2026" for a winter's first and last days. */
function winterSpan(climate: WinterClimate): string {
  const month = (day: string) =>
    new Date(`${day}T12:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  return `${month(climate.firstDay)} – ${month(climate.lastDay)}`
}

/**
 * How cold winter gets where you are, from last winter's real weather, on request (the browser asks first), so jacket
 * picks can plan for your own winter instead of Champaign's (Asmii's idea, 2026-11-12).
 */
function YourWinter({
  climate,
  onClimateChange,
}: {
  /** The winter found for your location, or null for Champaign. */
  climate: WinterClimate | null
  onClimateChange: (climate: WinterClimate | null) => void
}) {
  const unit = useTempUnit()
  const [lookup, setLookup] = useState<LookupState>({ status: 'idle' })

  function useMyLocation() {
    setLookup({ status: 'working', message: 'Finding your location…' })
    findMyPlace()
      .then((place) => {
        setLookup({ status: 'working', message: 'Looking up the winter near you…' })
        return fetchWinterClimate(place)
      })
      .then((found) => {
        setLookup({ status: 'idle' })
        onClimateChange(found)
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Something went wrong.'
        setLookup({ status: 'error', message })
      })
  }

  const mild = climate !== null && winterDayFrom(climate) === null

  return (
    <section className="your-winter" aria-labelledby="your-winter-heading">
      <h3 id="your-winter-heading">Your winter</h3>
      <div role="status">
        {lookup.status !== 'idle' && <p className="sample-note">{lookup.message}</p>}
        {climate !== null && (
          <>
            <p>
              Your local winter: a typical day gets as cold as{' '}
              <strong>{formatTemp(climate.typicalColdestF, unit)}</strong>, with snow on{' '}
              {climate.snowDays} days and rain on {climate.rainDays}.{' '}
              {mild
                ? "That's mild enough that a winter jacket isn't needed, so the picks below stay planned for a cold Champaign day."
                : 'The picks below now plan for your winter.'}
            </p>
            <p className="sample-note">
              Based on {winterSpan(climate)} weather records from{' '}
              <ExternalLink href="https://open-meteo.com/">Open-Meteo</ExternalLink>.
            </p>
          </>
        )}
      </div>
      {climate === null ? (
        <>
          <button
            type="button"
            className="retry-button"
            onClick={useMyLocation}
            disabled={lookup.status === 'working'}
          >
            📍 Find my local winter
          </button>
          <p className="sample-note">
            Uses your location to see how cold winter gets where you live, and plans the picks for
            it.
          </p>
        </>
      ) : (
        <button type="button" className="link-button" onClick={() => onClimateChange(null)}>
          Back to Champaign
        </button>
      )}
    </section>
  )
}

export default YourWinter
