import { useState } from 'react'
import PriceAge from './PriceAge'
import SaveButton from './SaveButton'

/** Enough results to see at a glance; more than this and the list below shows them all. */
const MAX_RESULTS = 6

/** One match, as the results under the box show it. */
export interface SearchMatch {
  /** The item's id, which is also what ♡ Save puts on the wishlist. */
  key: string
  name: string
  /** "about $340 · warm to about 20°F · Water-resistant". */
  facts: string
  checkedOn: string
  /** The id of its card in the list below. */
  cardId: string
  /**
   * Makes the card visible when it isn't on the page (e.g. by switching Women's / Men's).
   */
  reveal?: () => void
}

/** Runs once React has redrawn and the layout has settled (two frames from now). */
function afterRedraw(run: () => void) {
  window.requestAnimationFrame(() => window.requestAnimationFrame(run))
}

/** Scrolls to a card and outlines it for a moment; false if it isn't on the page. */
function jumpToCard(cardId: string): boolean {
  const card = document.getElementById(cardId)
  if (!card) return false
  card.scrollIntoView({ block: 'center' })
  // In Safari the page could stop short of the card (Asmii, 2026-11-26); if it isn't on screen
  // after scrolling, scroll straight to it.
  const box = card.getBoundingClientRect()
  if (box.bottom <= 0 || box.top >= window.innerHeight) {
    window.scrollTo({ top: window.scrollY + box.top - (window.innerHeight - box.height) / 2 })
  }
  card.classList.add('just-found')
  card.focus({ preventScroll: true })
  window.setTimeout(() => card.classList.remove('just-found'), 2000)
  return true
}

/**
 * A search box whose matches show right under it with their key facts, each with "Show its
 * card", for jackets and every gear list (Asmii, 2026-11-17), and ♡ Save straight from the
 * results (2026-11-25).
 */
function ItemSearch({
  inputId,
  label,
  placeholder,
  plural,
  emptyHint,
  hiddenHint,
  search,
  onSearchChange,
  matches,
  shortcutKey,
}: {
  inputId: string
  /** The search box label, e.g. "Search all 39 jackets" or "Search all 9 winter boots". */
  label: string
  placeholder: string
  /** "jackets" or "boots", for "No jackets match" and "3 boots match". */
  plural: string
  /** Said after "No … match", e.g. "Try a brand like Columbia or a word like parka." */
  emptyHint: string
  /** How to show a card the list's filters hide, e.g. "Tap Reset filters there to see its card." */
  hiddenHint: string
  search: string
  onSearchChange: (search: string) => void
  /** Everything that matches the search, best first. */
  matches: SearchMatch[]
  /** A key that jumps here from anywhere in the app ("/"), shown beside the label. */
  shortcutKey?: string
}) {
  const [hiddenNote, setHiddenNote] = useState<string | null>(null)
  // Whether the keyboard or a tap is inside the search; on wide screens the jacket search's
  // drop-down closes when you leave it, so it doesn't sit over the top 3 (2026-11-22).
  const [active, setActive] = useState(false)
  const searching = search.trim() !== ''
  const shown = matches.slice(0, MAX_RESULTS)

  function showCard(match: SearchMatch) {
    setHiddenNote(null)
    setActive(false)
    // Take the cursor out of the search box first, so the browser doesn't scroll back to keep
    // the box in view while the page moves to the card.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    // A card hidden by a choice like Women's / Men's is shown first.
    if (!document.getElementById(match.cardId)) match.reveal?.()
    // Jump once the results have closed and the list has redrawn, so nothing moves afterwards.
    afterRedraw(() => {
      if (!jumpToCard(match.cardId)) {
        setHiddenNote(`${match.name} is hidden by the filters on the list below. ${hiddenHint}`)
      }
    })
  }

  return (
    <div
      className={active ? 'item-search is-active' : 'item-search'}
      onFocus={() => setActive(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActive(false)
      }}
    >
      <div className="item-search-label-row">
        <label htmlFor={inputId} className="fit-choice-label">
          {label}
        </label>
        {shortcutKey && (
          <span className="search-shortcut" aria-hidden="true">
            Press <kbd>{shortcutKey}</kbd>
          </span>
        )}
      </div>
      <input
        id={inputId}
        type="search"
        aria-keyshortcuts={shortcutKey}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        autoComplete="off"
        placeholder={placeholder}
        value={search}
        onChange={(event) => {
          setHiddenNote(null)
          setActive(true)
          onSearchChange(event.target.value)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && matches.length > 0) showCard(matches[0])
        }}
      />
      {/* Everything under the box, so wide screens can show it as a drop-down. */}
      {(searching || hiddenNote) && (
        // Clicks inside keep the focus in the box: Safari doesn't focus a clicked button, so
        // without this the drop-down would think you'd left and close mid-click.
        <div className="item-search-results" onMouseDown={(event) => event.preventDefault()}>
          {searching && (
            <p className="sample-note" role="status">
              {matches.length === 0
                ? `No ${plural} match "${search.trim()}". ${emptyHint}`
                : matches.length === 1
                  ? '1 match.'
                  : `${matches.length} ${plural} match${matches.length > MAX_RESULTS ? `; the first ${MAX_RESULTS} are below, and the list further down shows them all` : ''}.`}
            </p>
          )}
          {shown.length > 0 && (
            <ul className="search-results-list" aria-label={`Matching ${plural}`}>
              {shown.map((match) => (
                <li key={match.key}>
                  <span className="search-result-name">{match.name}</span>
                  <span className="search-result-facts">{match.facts}</span>
                  <PriceAge checkedOn={match.checkedOn} />
                  <div className="search-result-actions">
                    <button type="button" className="link-button" onClick={() => showCard(match)}>
                      Show its card ↓<span className="visually-hidden"> for {match.name}</span>
                    </button>
                    <SaveButton id={match.key} name={match.name} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {hiddenNote && (
            <p className="sample-note" role="alert">
              {hiddenNote}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default ItemSearch
