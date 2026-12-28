import { useEffect, useState } from 'react'
import Modal from './Modal'
import { CHAMPAIGN, findMyPlace, searchPlaces, type Place } from './place'

type SearchState =
  | { status: 'idle' }
  | { status: 'searching' }
  | { status: 'done'; places: Place[] }
  | { status: 'error'; message: string }

/** Wait this long after typing stops before searching, so each keystroke isn't a request. */
const SEARCH_DELAY_MS = 350

/**
 * Choose where Today's outfit gets its weather: search a city by name, use your location, or go
 * back to Champaign (Asmii chose name and location, 2026-11-09).
 */
function CityPicker({
  current,
  onChoose,
  onClose,
}: {
  current: Place
  onChoose: (place: Place) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState<SearchState>({ status: 'idle' })
  const [locating, setLocating] = useState<string | null>(null)

  // Too short to search: show nothing, whatever an earlier search found.
  const tooShort = query.trim().length < 2
  const shown: SearchState = tooShort ? { status: 'idle' } : search

  useEffect(() => {
    if (query.trim().length < 2) return
    let cancelled = false
    const timer = setTimeout(() => {
      setSearch({ status: 'searching' })
      searchPlaces(query)
        .then((places) => {
          if (!cancelled) setSearch({ status: 'done', places })
        })
        .catch(() => {
          if (!cancelled) {
            setSearch({ status: 'error', message: "Couldn't search for cities. Try again." })
          }
        })
    }, SEARCH_DELAY_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  function choose(place: Place) {
    onChoose(place)
    onClose()
  }

  function useMyLocation() {
    setLocating('Finding your location…')
    findMyPlace()
      .then(choose)
      .catch((error: Error) => setLocating(`${error.message} Search for your city instead.`))
  }

  return (
    <Modal title="Choose a city" className="city-picker" onClose={onClose}>
      <p className="sample-note">
        Today's outfit uses this city's live weather. For jacket picks planned for your own winter,
        use Your winter in Find winter gear.
      </p>
      <label className="modal-search">
        <span className="visually-hidden">Search for a city</span>
        <input
          type="search"
          placeholder="Search a city, e.g. Chicago"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div role="status" className="city-results">
        {shown.status === 'searching' && <p className="sample-note">Searching…</p>}
        {shown.status === 'error' && <p className="sample-note">{shown.message}</p>}
        {shown.status === 'done' && shown.places.length === 0 && (
          <p className="sample-note">No cities match "{query.trim()}".</p>
        )}
      </div>
      {shown.status === 'done' && shown.places.length > 0 && (
        <ul className="city-list" aria-label="Matching cities">
          {shown.places.map((place) => (
            <li key={`${place.latitude},${place.longitude}`}>
              <button type="button" className="city-option" onClick={() => choose(place)}>
                {place.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="city-actions">
        <button type="button" className="retry-button" onClick={useMyLocation}>
          📍 Use my location
        </button>
        {current.label !== CHAMPAIGN.label && (
          <button type="button" className="link-button" onClick={() => choose(CHAMPAIGN)}>
            Back to Champaign
          </button>
        )}
      </div>
      {locating && <p className="sample-note">{locating}</p>}
    </Modal>
  )
}

export default CityPicker
