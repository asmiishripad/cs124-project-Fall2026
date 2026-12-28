import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ExternalLink from './ExternalLink'
import Icon from './Icon'
import AccessoryList, { type ShopCategory } from './AccessoryList'
import { gearSearchId } from './search'
import HelpPanel from './HelpPanel'
import JacketBrowser, { type JacketListHandle } from './JacketBrowser'
import { idsFromShareHash, isFitChoice, type FitChoice } from './compareJackets'
import JacketSearch, { JACKET_SEARCH_ID } from './JacketSearch'
import JacketSuggester from './JacketSuggester'
import MyClothes from './MyClothes'
import WhatToWear from './WhatToWear'
import SharedWishlistPrompt from './SharedWishlistPrompt'
import WishlistPanel from './WishlistPanel'
import { WishlistContext, ownedItemFromWishlist, wishlistFromHash } from './wishlist'
import { clothesFromHash, isWardrobe, withCurrentCatalogData, type OwnedItem } from './wardrobe'
import { ACCESSORIES } from './accessories'
import { JACKETS, checkedMonths } from './jackets'

import { TempUnitContext, isTempUnit, type TempUnit } from './temperature'
import { clearSavedChoices, isStringArray, usePersistentState } from './usePersistentState'
import { countOf } from './plural'

/** When all the jacket and gear data was checked, for the footer. */
const DATA_CHECKED = checkedMonths([...JACKETS, ...ACCESSORIES].map((item) => item.checkedOn))

type Screen = 'wear' | 'clothes' | 'find'

const SCREENS: { id: Screen; label: string }[] = [
  { id: 'wear', label: "Today's outfit" },
  { id: 'clothes', label: 'My clothes' },
  { id: 'find', label: 'Find winter gear' },
]

/** What Find winter gear shows: jackets, or one kind of gear for the rest of the winter kit. */
type ShopFor = ShopCategory

const SHOP_FOR_CHOICES: { id: ShopFor; label: string }[] = [
  { id: 'jackets', label: 'Jackets' },
  { id: 'gloves', label: 'Gloves & mittens' },
  { id: 'boots', label: 'Boots' },
  { id: 'hats', label: 'Hats' },
  { id: 'scarves', label: 'Scarves' },
]

function isShopFor(value: unknown): value is ShopFor {
  return SHOP_FOR_CHOICES.some(({ id }) => id === value)
}

function isScreen(value: unknown): value is Screen {
  return SCREENS.some(({ id }) => id === value)
}

function App() {
  const [screen, setScreen] = usePersistentState<Screen>('winterGuide.screen', 'wear', isScreen)

  useEffect(() => {
    const label = SCREENS.find(({ id }) => id === screen)?.label
    document.title = `${label} · Winter Guide`
  }, [screen])
  const [savedWardrobe, setWardrobe] = usePersistentState<OwnedItem[]>(
    'winterGuide.wardrobe',
    [],
    isWardrobe,
  )
  const wardrobe = useMemo(() => withCurrentCatalogData(savedWardrobe), [savedWardrobe])
  const [shopFor, setShopFor] = usePersistentState<ShopFor>(
    'winterGuide.shopFor',
    'jackets',
    isShopFor,
  )
  const [fit, setFit] = usePersistentState<FitChoice>('winterGuide.fit', 'both', isFitChoice)
  const [helpOpen, setHelpOpen] = useState(false)
  // One jacket search, typed at the top of Find winter gear or above the list (Asmii, 2026-11-17).
  const [jacketSearch, setJacketSearch] = useState('')
  // Lets the search at the top show a card the jacket list's filters were hiding.
  const jacketListRef = useRef<JacketListHandle>(null)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  // Items from a shared wishlist link, read once when the page opens; a window asks first.
  const [sharedWishlist, setSharedWishlist] = useState(() => wishlistFromHash(window.location.hash))
  function closeSharedWishlist(add: boolean) {
    if (add && sharedWishlist) {
      setWishlistIds([...wishlistIds, ...sharedWishlist.filter((id) => !wishlistIds.includes(id))])
      setWishlistOpen(true)
    }
    setSharedWishlist(null)
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }
  const wishlistButtonRef = useRef<HTMLButtonElement>(null)
  const closeWishlist = useCallback(() => {
    setWishlistOpen(false)
    wishlistButtonRef.current?.focus()
  }, [])
  const helpButtonRef = useRef<HTMLButtonElement>(null)
  // Closing Help puts the keyboard back on the Help button, where the person was.
  const closeHelp = useCallback(() => {
    setHelpOpen(false)
    helpButtonRef.current?.focus()
  }, [])
  const [tempUnit, setTempUnit] = usePersistentState<TempUnit>(
    'winterGuide.tempUnit',
    'F',
    isTempUnit,
  )
  const [comparedIds, setComparedIds] = usePersistentState<string[]>(
    'winterGuide.comparedIds',
    [],
    isStringArray,
  )
  const [wishlistIds, setWishlistIds] = usePersistentState<string[]>(
    'winterGuide.wishlist',
    [],
    isStringArray,
  )
  const wishlist = useMemo(
    () => ({
      ids: wishlistIds,
      toggle: (id: string) =>
        setWishlistIds(
          wishlistIds.includes(id)
            ? wishlistIds.filter((saved) => saved !== id)
            : [...wishlistIds, id],
        ),
    }),
    [wishlistIds, setWishlistIds],
  )

  /** "I bought it": the item leaves the wishlist and joins My clothes under its real name. */
  function buyFromWishlist(id: string) {
    const owned = ownedItemFromWishlist(id)
    if (owned) setWardrobe([...wardrobe, owned])
    setWishlistIds(wishlistIds.filter((saved) => saved !== id))
  }

  /** Shows these jackets side by side, scrolled to the list below the top 3. */
  const compareJackets = useCallback(
    (ids: string[]) => {
      setComparedIds(ids)
      setScreen('find')
      setShopFor('jackets')
      requestAnimationFrame(() =>
        document.getElementById('browse-jackets')?.scrollIntoView({ block: 'start' }),
      )
    },
    [setComparedIds, setScreen, setShopFor],
  )

  /** Opens Find winter gear on gloves, boots, or hats, from what an outfit is missing. */
  function openGearList(category: ShopCategory) {
    setScreen('find')
    setShopFor(category)
    window.scrollTo(0, 0)
  }

  // "/" jumps to a search box, like many sites' (Asmii, 2026-11-25): on Find winter gear, the
  // search of the list you're on (Boots → the boots search); elsewhere, which have no search
  // of their own, the jacket search. Not while typing in a box or with a window open.
  useEffect(() => {
    function jumpToSearch(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      const list = screen === 'find' ? shopFor : 'jackets'
      setScreen('find')
      setShopFor(list)
      // Wait for the list to be on screen before moving the cursor there.
      window.requestAnimationFrame(() => {
        const box = document.getElementById(
          list === 'jackets' ? JACKET_SEARCH_ID : gearSearchId(list),
        )
        box?.focus()
        box?.scrollIntoView({ block: 'center' })
      })
    }
    document.addEventListener('keydown', jumpToSearch)
    return () => document.removeEventListener('keydown', jumpToSearch)
  }, [screen, shopFor, setScreen, setShopFor])

  // Opening a shared comparison link shows those jackets side by side.
  useEffect(() => {
    const shared = idsFromShareHash(window.location.hash)
    if (shared === null) return
    compareJackets(shared)
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [compareJackets])

  // Opening a clothes link (from "Copy a link to my clothes") fills in My clothes, after asking.
  useEffect(() => {
    const shared = clothesFromHash(window.location.hash)
    if (shared === null) return
    history.replaceState(null, '', window.location.pathname + window.location.search)
    const count = countOf(shared.length, 'item')
    if (
      window.confirm(`Replace the clothes saved in this browser with the ${count} from this link?`)
    ) {
      setWardrobe(shared)
      setScreen('clothes')
    }
  }, [setWardrobe, setScreen])

  /** Clears this device's clothes and choices, e.g. before someone else tries the app. */
  function startFresh() {
    if (!window.confirm('Remove your clothes and saved choices from this device and start over?')) {
      return
    }
    clearSavedChoices()
    window.location.reload()
  }

  return (
    <TempUnitContext.Provider value={tempUnit}>
      <WishlistContext.Provider value={wishlist}>
        <main className={`app screen-${screen}`}>
          <header className="hero">
            <span className="hero-badge">
              <Icon name="snowflake" />
            </span>
            <div className="hero-text">
              {/* Floated, so on phones the title and tagline wrap around it instead of narrowing. */}
              <div className="header-actions">
                <div className="unit-switch" role="group" aria-label="Temperature units">
                  {(['F', 'C'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      aria-pressed={tempUnit === unit}
                      onClick={() => setTempUnit(unit)}
                    >
                      °{unit}
                    </button>
                  ))}
                </div>
                <div className="header-buttons">
                  <button
                    ref={wishlistButtonRef}
                    type="button"
                    className="header-button"
                    aria-haspopup="dialog"
                    aria-expanded={wishlistOpen}
                    aria-label={`Wishlist, ${wishlistIds.length} saved`}
                    onClick={() => setWishlistOpen(!wishlistOpen)}
                  >
                    ♥ {wishlistIds.length}
                  </button>
                  <button
                    ref={helpButtonRef}
                    type="button"
                    className="header-button"
                    aria-haspopup="dialog"
                    aria-expanded={helpOpen}
                    onClick={() => setHelpOpen(!helpOpen)}
                  >
                    ? Help
                  </button>
                </div>
              </div>
              <h1>Winter Guide</h1>
              <p className="tagline">
                What to wear today, and which winter gear to buy, for a Champaign-Urbana winter.
              </p>
            </div>
          </header>
          <nav className="tabs" aria-label="Screens">
            {SCREENS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`tab tab-${id}`}
                aria-pressed={screen === id}
                onClick={() => setScreen(id)}
              >
                <span className="tab-label">{label}</span>
              </button>
            ))}
          </nav>
          {screen === 'wear' && (
            <WhatToWear
              wardrobe={wardrobe}
              onFindJacket={() => {
                setScreen('find')
                setShopFor('jackets')
              }}
              onShop={openGearList}
            />
          )}
          {screen === 'clothes' && (
            <MyClothes items={wardrobe} onChange={setWardrobe} onShop={openGearList} />
          )}
          {screen === 'find' && (
            <div className="shop-for quick-picks" role="group" aria-label="Shop for">
              {SHOP_FOR_CHOICES.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className="fit-button"
                  aria-pressed={shopFor === id}
                  onClick={() => setShopFor(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {screen === 'find' && shopFor !== 'jackets' && (
            <AccessoryList key={shopFor} category={shopFor} />
          )}
          {screen === 'find' && shopFor === 'jackets' && (
            <>
              {/* First on the screen at every width; in one column the results come last. */}
              <JacketSearch
                search={jacketSearch}
                onSearchChange={setJacketSearch}
                onReveal={(jacket) => jacketListRef.current?.reveal(jacket)}
              />
              <JacketSuggester fit={fit} onFitChange={setFit} onCompare={compareJackets} />
              <section
                id="browse-jackets"
                className="browse-jackets"
                aria-labelledby="browse-heading"
              >
                <h2 id="browse-heading">Browse and compare all {JACKETS.length} jackets</h2>
                <JacketBrowser
                  ref={jacketListRef}
                  fit={fit}
                  onFitChange={setFit}
                  comparedIds={comparedIds}
                  onComparedIdsChange={setComparedIds}
                  search={jacketSearch}
                  onSearchChange={setJacketSearch}
                />
              </section>
            </>
          )}
          {helpOpen && <HelpPanel onClose={closeHelp} />}
          {sharedWishlist && (
            <SharedWishlistPrompt
              count={sharedWishlist.filter((id) => !wishlistIds.includes(id)).length}
              alreadySaved={sharedWishlist.filter((id) => wishlistIds.includes(id)).length}
              onAnswer={closeSharedWishlist}
            />
          )}
          {wishlistOpen && <WishlistPanel onBought={buyFromWishlist} onClose={closeWishlist} />}
          <footer className="site-footer">
            <p>
              Weather data by{' '}
              <ExternalLink href="https://open-meteo.com/">Open-Meteo.com</ExternalLink>. Jacket and
              gear prices and specs from brand and retailer listings, checked {DATA_CHECKED}.
            </p>
            <button type="button" className="link-button" onClick={startFresh}>
              Start fresh
            </button>
          </footer>
        </main>
      </WishlistContext.Provider>
    </TempUnitContext.Provider>
  )
}

export default App
