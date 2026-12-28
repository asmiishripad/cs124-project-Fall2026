import { useState, type FormEvent } from 'react'
import ChoiceChips, { type ChipOption } from './ChoiceChips'
import { jacketsMatchingSearch } from './compareJackets'
import ExternalLink from './ExternalLink'
import { JACKETS, jacketName, waterLabel, type WaterProtection } from './jackets'
import {
  JACKET_WARMTH_LEVELS,
  MAX_NAME_LENGTH,
  ownedJacketFromCatalog,
  ownedJacketOfMyOwn,
  type JacketWarmth,
  type OwnedJacket,
} from './wardrobe'
import { formatTemp, useTempUnit } from './temperature'

const WARMTH_CHIPS: ChipOption<JacketWarmth>[] = JACKET_WARMTH_LEVELS.map((level) => ({
  value: level.value,
  label: level.label,
}))

const WATER_CHIPS: ChipOption<WaterProtection>[] = (
  ['none', 'water-resistant', 'waterproof'] as const
).map((water) => ({ value: water, label: waterLabel(water) }))

/** Enough of the app's jackets to find one without a long list. */
const MAX_CATALOG_MATCHES = 6

/** A web search for the jacket's published warmth and rain protection, to read yourself. */
function specSearchUrl(name: string): string {
  const query = `${name.trim()} jacket temperature rating waterproof`
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`
}

/**
 * Adds a jacket that isn't one of the app's. Nothing is filled in for you: a name
 * that matches the app's list offers those checked specs, and otherwise you pick
 * the warmth and rain protection, with a web search one tap away to check them.
 */
function OwnJacketForm({ onAdd }: { onAdd: (jacket: OwnedJacket) => void }) {
  const [name, setName] = useState('')
  const unit = useTempUnit()
  const [warmth, setWarmth] = useState<JacketWarmth | null>(null)
  const [water, setWater] = useState<WaterProtection | null>(null)
  const [error, setError] = useState<string | null>(null)

  const hasName = name.trim() !== ''
  const catalogMatches = hasName
    ? jacketsMatchingSearch(JACKETS, name).slice(0, MAX_CATALOG_MATCHES)
    : []

  function reset() {
    setName('')
    setWarmth(null)
    setWater(null)
    setError(null)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const missing = [
      !hasName && 'its name',
      warmth === null && 'how warm it is',
      water === null && 'its rain protection',
    ].filter((part) => part !== false)
    const jacket =
      warmth === null || water === null ? null : ownedJacketOfMyOwn(name, warmth, water)
    if (missing.length > 0 || !jacket) {
      setError(`Add ${missing.join(' and ')}.`)
      return
    }
    onAdd(jacket)
    reset()
  }

  return (
    <form className="wardrobe-add own-jacket" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="own-jacket-name">Jacket name</label>
        <input
          id="own-jacket-name"
          type="text"
          placeholder="e.g. Patagonia Jackson Glacier Parka"
          maxLength={MAX_NAME_LENGTH}
          // Brand names aren't dictionary words: autocorrect would turn "Nuptse" into a guess.
          spellCheck={false}
          autoCorrect="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      {catalogMatches.length > 0 && (
        <div className="catalog-matches">
          <p className="sample-note">In the app's list, with checked specs:</p>
          <div className="search-results">
            {catalogMatches.map((jacket) => (
              <button
                key={jacket.id}
                type="button"
                className="fit-button own-toggle"
                onClick={() => {
                  onAdd(ownedJacketFromCatalog(jacket))
                  reset()
                }}
              >
                + {jacketName(jacket)}
              </button>
            ))}
          </div>
        </div>
      )}

      {hasName ? (
        <p className="spec-search">
          Not sure of its specs?{' '}
          <ExternalLink href={specSearchUrl(name)}>Search the web for its specs</ExternalLink>, then
          pick what the brand's listing says.
        </p>
      ) : (
        <p className="sample-note">
          Type its name to search the web for its specs, then pick them below.
        </p>
      )}

      <ChoiceChips
        legend="How warm is it?"
        name="own-jacket-warmth"
        options={WARMTH_CHIPS}
        value={warmth}
        onChange={setWarmth}
      />
      <p className="sample-note">
        {warmth === null
          ? JACKET_WARMTH_LEVELS.map(
              (level) =>
                `${level.label}: to ${formatTemp(level.ratedToF, unit)}, e.g. ${level.example}`,
            ).join('. ')
          : JACKET_WARMTH_LEVELS.find((level) => level.value === warmth)?.example}
      </p>
      <ChoiceChips
        legend="Rain protection"
        name="own-jacket-water"
        options={WATER_CHIPS}
        value={water}
        onChange={setWater}
      />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="suggest-button">
        Add jacket
      </button>
    </form>
  )
}

export default OwnJacketForm
