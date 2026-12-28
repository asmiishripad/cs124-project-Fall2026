import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import {
  stubForecast,
  stubLocation,
  stubWeatherStillLoading,
  stubWinterHistory,
} from './test-helpers'
import { JACKETS } from './jackets'
import { clothesLink, ownedJacketFromCatalog, starterWardrobe } from './wardrobe'

/** The app opens on Today's outfit; most tests start from Find winter gear. */
function openFindAJacket() {
  fireEvent.click(screen.getByRole('button', { name: 'Find winter gear' }))
}

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("opens on Today's outfit, with My clothes as its own section", () => {
    stubWeatherStillLoading()
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Winter Guide' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: "Today's outfit" })).toBeInTheDocument()
    expect(document.title).toBe("Today's outfit · Winter Guide")
    expect(screen.queryByRole('heading', { name: /My clothes/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    expect(document.title).toBe('My clothes · Winter Guide')
    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    expect(screen.queryByRole('heading', { name: "Today's outfit" })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: "Today's outfit" }))
    expect(screen.getByRole('region', { name: "Today's outfit" })).toHaveTextContent(
      'Checking the weather in Champaign…',
    )

    openFindAJacket()
    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Budget:/)).toBeInTheDocument()
  })

  it('shows only the screen names in the tabs, without a line of extra text under each', () => {
    stubWeatherStillLoading()
    render(<App />)
    const tabs = within(screen.getByRole('navigation', { name: 'Screens' })).getAllByRole('button')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Today's outfit",
      'My clothes',
      'Find winter gear',
    ])
  })

  it('keeps buying a jacket in one tab and today in another', () => {
    stubWeatherStillLoading()
    render(<App />)

    // Only Today's outfit uses today's weather; Find winter gear plans for the winter.
    openFindAJacket()
    expect(screen.queryByText(/Checking the weather in Champaign/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Feels-like temperature/)).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /^Browse and compare all \d+ jackets$/ }),
    ).toBeInTheDocument()
  })

  it('remembers the open tab after a reload and names it in the page title', () => {
    stubWeatherStillLoading()
    const { unmount } = render(<App />)
    openFindAJacket()
    expect(document.title).toBe('Find winter gear · Winter Guide')
    unmount()

    render(<App />)
    expect(screen.getByRole('button', { name: 'Find winter gear' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it("keeps the Women's / Men's choice the same in the suggester and the list, after a reload", () => {
    stubWeatherStillLoading()
    const { unmount } = render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
    fireEvent.click(screen.getByRole('button', { name: "Women's" }))
    expect(screen.getByRole('radio', { name: "Women's" })).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: "Men's" }))
    expect(screen.getByRole('button', { name: "Men's" })).toHaveAttribute('aria-pressed', 'true')
    unmount()

    render(<App />)
    expect(screen.getByRole('radio', { name: "Men's" })).toBeChecked()
  })

  it('opens a shared comparison link with those jackets side by side', () => {
    stubWeatherStillLoading()
    window.history.replaceState(
      null,
      '',
      '/#compare=the-north-face-mcmurdo-parka-men,l-l-bean-maine-mountain-parka-men',
    )
    render(<App />)
    const comparison = screen.getByRole('region', { name: 'Comparison' })
    for (const name of [
      "The North Face Men's McMurdo Parka",
      "L.L.Bean Men's Maine Mountain Parka",
    ]) {
      expect(
        within(comparison).getByRole('button', { name: `Remove ${name} from comparison` }),
      ).toBeInTheDocument()
    }
    expect(window.location.hash).toBe('')
  })

  it('shows real gloves and mittens in Find winter gear, saying when no rating was found', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Gloves & mittens' }))
    const list = screen.getByRole('list', { name: 'Gloves and mittens' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(8)
    expect(list).toHaveTextContent('No warmth rating found')
    expect(screen.queryByRole('heading', { name: /Browse and compare/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Jackets' }))
    expect(screen.getByRole('heading', { name: /Browse and compare/ })).toBeInTheDocument()
  })

  it('narrows gloves by budget and waterproofing, and says when nothing fits', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Gloves & mittens' }))
    const gloveCards = () =>
      within(screen.getByRole('list', { name: 'Gloves and mittens' })).getAllByRole('listitem')

    fireEvent.click(screen.getByRole('button', { name: '$50' }))
    expect(gloveCards()).toHaveLength(3)
    expect(screen.getByText('Showing 3 of 8')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Waterproof only' }))
    expect(screen.queryByRole('list', { name: 'Gloves and mittens' })).not.toBeInTheDocument()
    expect(screen.getByText(/Try a higher budget or untick Waterproof only/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Any' }))
    expect(gloveCards().map((card) => card.querySelector('h3')?.textContent)).toEqual([
      'Burton GORE-TEX Mittens',
      "Outdoor Research · Men's Revolution Undercuff GORE-TEX Gloves",
      "Outdoor Research · Women's Revolution Undercuff GORE-TEX Gloves",
      'Hestra Army Leather Heli Ski 3-Finger Mittens',
      "Black Diamond · Men's Guide Gloves",
    ])
  })

  it('meets the first half of the Milestone 4 finish line: gloves, $50, compare two', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Gloves & mittens' }))
    fireEvent.click(screen.getByRole('button', { name: '$50' }))
    expect(document.querySelector('.result-waiting')).toHaveTextContent(
      'Tick Compare on 2 or 3 below to see them side by side.',
    )

    fireEvent.click(
      screen.getByRole('checkbox', { name: "Compare L.L.Bean Women's Ultrawarm Mittens" }),
    )
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Compare The North Face Etip Recycled Gloves' }),
    )
    const comparison = screen.getByRole('region', { name: 'Glove comparison' })
    expect(comparison).toHaveTextContent('Ultrawarm Mittens')
    expect(comparison).toHaveTextContent('Etip Recycled Gloves')
    expect(comparison).toHaveTextContent("Cheapest: L.L.Bean Women's Ultrawarm Mittens")
    // Only one of the two has a warmth number, so the app doesn't call either the warmest.
    expect(comparison).toHaveTextContent('Not enough warmth ratings to say which is warmest.')
    expect(comparison).toHaveTextContent('No warmth rating found')
    // A bar at the bottom of the screen says so, since the table can be scrolled out of view.
    expect(screen.getByRole('region', { name: 'Comparing gloves' })).toHaveTextContent(
      'Comparing 2',
    )

    fireEvent.click(
      within(comparison).getByRole('button', {
        name: "Remove L.L.Bean Women's Ultrawarm Mittens from comparison",
      }),
    )
    expect(screen.queryByRole('region', { name: 'Glove comparison' })).not.toBeInTheDocument()
  })

  it('shows real boots with brand ratings, and compares two of them', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Boots' }))
    const bootList = () => screen.getByRole('list', { name: 'Winter boots' })
    expect(within(bootList()).getAllByRole('listitem')).toHaveLength(9)
    expect(bootList()).toHaveTextContent('-40°F')
    expect(bootList()).not.toHaveTextContent('Mittens')

    // The $109.95 and $129.99 Kamiks, three $140 boots, $170, and two $180 boots fit; the
    // $250 Caribou doesn't.
    fireEvent.click(screen.getByRole('button', { name: '$180' }))
    expect(within(bootList()).getAllByRole('listitem')).toHaveLength(8)
    fireEvent.click(screen.getByRole('button', { name: '$150' }))
    expect(within(bootList()).getAllByRole('listitem')).toHaveLength(5)
    fireEvent.click(screen.getByRole('button', { name: 'Any' }))

    fireEvent.click(
      screen.getByRole('checkbox', { name: "Compare Kamik Women's Momentum L 2 Boots" }),
    )
    fireEvent.click(
      screen.getByRole('checkbox', { name: "Compare Sorel Women's Winter Carnival Boots" }),
    )
    expect(screen.getByRole('region', { name: 'Boot comparison' })).toHaveTextContent(
      "Warmest: Kamik Women's Momentum L 2 Boots.",
    )
    expect(screen.getByRole('region', { name: 'Comparing boots' })).toHaveTextContent('Comparing 2')
  })

  it('shows real hats, saying none has a published warmth rating', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Hats' }))
    const hatCards = within(screen.getByRole('list', { name: 'Winter hats' })).getAllByRole(
      'listitem',
    )
    expect(hatCards).toHaveLength(5)
    for (const card of hatCards) expect(card).toHaveTextContent('No warmth rating found')
  })

  it("opens the jacket list from Today's outfit, even if hats were open last time", async () => {
    stubForecast(Array(6).fill(-25))
    localStorage.setItem('winterGuide.shopFor', JSON.stringify('hats'))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    fireEvent.click(screen.getByRole('button', { name: "Today's outfit" }))
    fireEvent.click(await screen.findByRole('button', { name: 'Find a warmer jacket' }))
    expect(screen.getByRole('heading', { name: /Browse and compare/ })).toBeInTheDocument()
  })

  it("links what's missing from today's outfit to real ones to buy", async () => {
    stubForecast(Array(6).fill(10), Array(6).fill(73))
    render(<App />)
    // Only a puffer: no hat, gloves, or boots for a snowy 10°F day.
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    fireEvent.click(screen.getByRole('button', { name: /^\+ Heavy puffer/ }))
    fireEvent.click(screen.getByRole('button', { name: "Today's outfit" }))

    expect(await screen.findByText(/See real ones to buy/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'boots' }))
    expect(screen.getByRole('heading', { name: /Winter boots/ })).toBeInTheDocument()
  })

  it('shows real scarves and neck gaiters, saying none has a published warmth rating', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Scarves' }))
    const cards = within(
      screen.getByRole('list', { name: 'Scarves and neck gaiters' }),
    ).getAllByRole('listitem')
    expect(cards).toHaveLength(5)
    for (const card of cards) expect(card).toHaveTextContent('No warmth rating found')
    // None is waterproof, so there's no switch that would only empty the list.
    expect(screen.queryByRole('checkbox', { name: 'Waterproof only' })).not.toBeInTheDocument()
  })

  it('opens a shared comparison link on jackets, even if gloves were open last time', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.shopFor', JSON.stringify('gloves'))
    window.history.replaceState(
      null,
      '',
      '/#compare=the-north-face-mcmurdo-parka-men,l-l-bean-maine-mountain-parka-men',
    )
    render(<App />)
    expect(screen.getByRole('region', { name: 'Comparison' })).toHaveTextContent('McMurdo Parka')
  })

  it('credits the weather data source, as Open-Meteo requires', () => {
    stubWeatherStillLoading()
    render(<App />)
    // The test environment drops the space before the hidden text; real browsers keep it.
    const credit = screen.getByRole('link', {
      name: /^Open-Meteo\.com\s?\(opens in a new tab\)$/,
    })
    expect(credit).toHaveAttribute('href', 'https://open-meteo.com/')
  })

  it('switches every temperature to °C from the header, and remembers it', () => {
    stubWeatherStillLoading()
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Find winter gear' }))
    expect(screen.getByText(/feels like 15°F with/)).toBeInTheDocument()

    const units = screen.getByRole('group', { name: 'Temperature units' })
    fireEvent.click(within(units).getByRole('button', { name: '°C' }))
    expect(screen.getByText(/feels like -9°C with/)).toBeInTheDocument()
    // Everything except the switch's own °F button.
    const pageText = document.body.textContent?.replace(units.textContent ?? '', '')
    expect(pageText).not.toContain('°F')
    unmount()

    render(<App />)
    expect(
      within(screen.getByRole('group', { name: 'Temperature units' })).getByRole('button', {
        name: '°C',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('fills in My clothes from a clothes link, after asking, and leaves them alone if you say no', () => {
    stubWeatherStillLoading()
    const link = clothesLink(starterWardrobe(), 'http://localhost/')
    const myList = () => screen.getByRole('region', { name: /My clothes/ })

    // Saying no keeps this browser's clothes as they are.
    vi.stubGlobal(
      'confirm',
      vi.fn(() => false),
    )
    window.history.replaceState(null, '', `/${link.slice(link.indexOf('#'))}`)
    const { unmount } = render(<App />)
    expect(window.location.hash).toBe('')
    expect(JSON.parse(localStorage.getItem('winterGuide.wardrobe') ?? '[]')).toEqual([])
    unmount()

    // Saying yes fills them in and opens My clothes.
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    )
    window.history.replaceState(null, '', `/${link.slice(link.indexOf('#'))}`)
    render(<App />)
    expect(window.confirm).toHaveBeenCalledWith(
      'Replace the clothes saved in this browser with the 4 items from this link?',
    )
    expect(document.title).toBe('My clothes · Winter Guide')
    expect(within(myList()).getAllByRole('listitem')).toHaveLength(4)
    expect(screen.getByRole('button', { name: 'Copy a link to my clothes' })).toBeInTheDocument()
  })

  it('opens Help from the header, searches it, and closes it back to the Help button', () => {
    stubWeatherStillLoading()
    render(<App />)
    const helpButton = screen.getByRole('button', { name: '? Help' })
    fireEvent.click(helpButton)
    const help = screen.getByRole('dialog', { name: 'Help' })
    expect(within(help).getByRole('searchbox', { name: 'Search help' })).toHaveFocus()
    const questions = () =>
      within(help)
        .queryAllByRole('listitem')
        .map((item) => item.textContent)
    expect(questions().length).toBeGreaterThan(10)

    fireEvent.change(within(help).getByRole('searchbox'), { target: { value: 'budget' } })
    expect(questions()).toContain('What does my budget cover?')
    expect(questions().length).toBeLessThan(5)

    fireEvent.change(within(help).getByRole('searchbox'), { target: { value: 'spaceship' } })
    expect(help).toHaveTextContent('No answers match "spaceship".')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Help' })).not.toBeInTheDocument()
    expect(helpButton).toHaveFocus()
  })

  it("closes Help with the browser's Back instead of leaving the app", async () => {
    stubWeatherStillLoading()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '? Help' }))
    expect(screen.getByRole('dialog', { name: 'Help' })).toBeInTheDocument()
    // Help adds a step to the history a moment after opening; Back then takes it off.
    await waitFor(() => expect(history.state).toHaveProperty('winterGuideModal'))
    history.back()
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Help' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: '? Help' })).toBeInTheDocument()
  })

  it('opens each Help answer on a page of its own, and goes back to the list as it was', () => {
    stubWeatherStillLoading()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '? Help' }))
    const help = screen.getByRole('dialog', { name: 'Help' })
    fireEvent.change(within(help).getByRole('searchbox'), { target: { value: 'budget' } })
    fireEvent.click(within(help).getByRole('button', { name: 'What does my budget cover?' }))

    // The answer has the window to itself: its question as a heading, no list, no search box.
    const heading = within(help).getByRole('heading', { name: 'What does my budget cover?' })
    expect(heading).toHaveFocus()
    expect(help).toHaveTextContent('the jacket first, then gloves')
    expect(within(help).queryByRole('searchbox')).not.toBeInTheDocument()
    expect(within(help).queryAllByRole('listitem')).toHaveLength(0)

    fireEvent.click(within(help).getByRole('button', { name: '← All help' }))
    expect(within(help).getByRole('searchbox')).toHaveValue('budget')
    expect(within(help).getByRole('button', { name: 'What does my budget cover?' })).toHaveFocus()
  })

  it('opens Help in its own window over the page, which a tap outside closes', () => {
    stubWeatherStillLoading()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '? Help' }))
    const help = screen.getByRole('dialog', { name: 'Help' })
    expect(help).toHaveAttribute('aria-modal', 'true')
    // The page behind doesn't scroll while Help is open.
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.click(help)
    expect(screen.getByRole('dialog', { name: 'Help' })).toBeInTheDocument()
    fireEvent.click(help.parentElement!)
    expect(screen.queryByRole('dialog', { name: 'Help' })).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
  })

  it('saves gear to a wishlist with a total, and "I bought it" moves it into My clothes', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Boots' }))
    fireEvent.click(
      screen.getByRole('button', { name: "Save Sorel Women's Caribou Boots to wishlist" }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Hats' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save L.L.Bean Ragg Wool Hat to wishlist' }))

    // The ♥ button in the header shows how many are saved and opens the wishlist window.
    const heart = screen.getByRole('button', { name: 'Wishlist, 2 saved' })
    expect(heart).toHaveTextContent('♥ 2')
    fireEvent.click(heart)
    const wishlist = screen.getByRole('dialog', { name: 'My wishlist' })
    expect(wishlist).toHaveTextContent('Total: $276.95')

    fireEvent.click(
      within(wishlist).getByRole('button', { name: 'Remove L.L.Bean Ragg Wool Hat from wishlist' }),
    )
    fireEvent.click(within(wishlist).getByRole('button', { name: 'I bought it' }))
    expect(wishlist).toHaveTextContent("Sorel Women's Caribou Boots is now in My clothes.")
    expect(wishlist).toHaveTextContent('Nothing saved yet.')
    expect(screen.getByRole('button', { name: 'Wishlist, 0 saved' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'My wishlist' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    expect(screen.getByRole('region', { name: /My clothes/ })).toHaveTextContent(
      "Sorel Women's Caribou Boots",
    )
  })

  it('starts fresh from the footer, after asking first', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.walkMinutes', '30')
    const confirm = vi.fn(() => false)
    vi.stubGlobal('confirm', confirm)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Start fresh' }))
    expect(confirm).toHaveBeenCalled()
    expect(localStorage.getItem('winterGuide.walkMinutes')).toBe('30')
  })

  it('meets the Part B finish line: answer the questions, get a top 3, compare them', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()

    const answers: [string, string][] = [
      ['Minutes walking outside', '15'],
      ['Total budget: jacket, gloves, hat, boots, scarf ($, optional)', '900'],
    ]
    for (const [label, value] of answers) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
    }
    fireEvent.click(screen.getByRole('radio', { name: "Men's" }))
    fireEvent.click(screen.getByRole('button', { name: 'Suggest a jacket' }))

    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
    expect(screen.getAllByText('Best value')).toHaveLength(1)
    // Each pick says why it fits without opening it.
    const whyLines = screen.getAllByText(/handles your 15°F, 15-minute walk · keeps snow out · /i)
    expect(whyLines).toHaveLength(3)
    whyLines.forEach((line) => expect(line).toBeVisible())

    fireEvent.click(screen.getByRole('button', { name: 'Compare these' }))
    const comparison = screen.getByRole('region', { name: 'Comparison' })
    expect(within(comparison).getAllByRole('columnheader')).toHaveLength(4)
    expect(comparison).toHaveTextContent("Men's Maine Mountain Parka")
  })

  it('starts normally when every saved choice is corrupted, on every screen', () => {
    const savedKeys = [
      'bootBudgetUsd',
      'bootWaterproofOnly',
      'budgetUsd',
      'coldTolerance',
      'comparedBootIds',
      'comparedGloveIds',
      'comparedHatIds',
      'comparedIds',
      'comparedScarfIds',
      'fit',
      'gloveBudgetUsd',
      'gloveWaterproofOnly',
      'hatBudgetUsd',
      'hatWaterproofOnly',
      'place',
      'scarfBudgetUsd',
      'scarfWaterproofOnly',
      'screen',
      'shopFor',
      'sortOrder',
      'suggesterForm',
      'suggesterSubmitted',
      'tempUnit',
      'walkMinutes',
      'wardrobe',
      'warmEnoughF',
      'waterproofOnly',
      'wishlist',
      'yourWinter',
      'outfitFeedback',
      'walkTimes',
    ]
    const junk = ['{{not json', 'null', '"lots"', '[1, "two", null]', '{"id": 5}', '-1e999', '""']
    for (const value of junk) {
      localStorage.clear()
      for (const key of savedKeys) localStorage.setItem(`winterGuide.${key}`, value)
      stubWeatherStillLoading()
      const { unmount } = render(<App />)
      for (const tab of ["Today's outfit", 'My clothes', 'Find winter gear']) {
        fireEvent.click(screen.getByRole('button', { name: tab }))
      }
      expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
      for (const gear of ['Gloves & mittens', 'Boots', 'Hats', 'Scarves', 'Jackets']) {
        fireEvent.click(screen.getByRole('button', { name: gear }))
      }
      expect(screen.queryByRole('alert'), `saved value ${value}`).not.toBeInTheDocument()
      unmount()
    }
    localStorage.clear()
  })

  it('shows clothes saved before a data correction with the corrected warmth', () => {
    const mcmurdo = ownedJacketFromCatalog(
      JACKETS.find((jacket) => jacket.id === 'the-north-face-mcmurdo-parka-men')!,
    )
    localStorage.setItem('winterGuide.wardrobe', JSON.stringify([{ ...mcmurdo, ratedToF: -10 }]))
    stubWeatherStillLoading()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    expect(screen.getByRole('main')).toHaveTextContent('warm to about 10°F · Waterproof')
    localStorage.clear()
  })

  it('calls two equal brand ratings equally warm without calling them estimates', () => {
    stubWeatherStillLoading()
    window.history.replaceState(
      null,
      '',
      '/#compare=canada-goose-expedition-parka-men,canada-goose-expedition-parka-women',
    )
    render(<App />)
    const comparison = screen.getByRole('region', { name: 'Comparison' })
    expect(comparison).toHaveTextContent('Equally warm')
    expect(comparison.querySelector('.comparison-summary')).not.toHaveTextContent('estimates')
  })

  it('keeps your local winter when you look at other gear, another tab, or reload', async () => {
    stubLocation({ latitude: 44.98, longitude: -93.27 })
    stubWinterHistory(-4, 30, 5)
    const { unmount } = render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: '📍 Find my local winter' }))
    expect(await screen.findByText(/now plan for your winter/)).toBeInTheDocument()
    const planningForYou = () =>
      expect(screen.getByText(/^Picks plan for/)).toHaveTextContent('a typical cold day near you')

    fireEvent.click(screen.getByRole('button', { name: 'Gloves & mittens' }))
    fireEvent.click(screen.getByRole('button', { name: 'Jackets' }))
    planningForYou()
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    openFindAJacket()
    planningForYou()
    unmount()
    render(<App />)
    planningForYou()

    fireEvent.click(screen.getByRole('button', { name: 'Back to Champaign' }))
    expect(screen.getByText(/^Picks plan for/)).toHaveTextContent('a cold Champaign day')
    localStorage.clear()
  })

  it('opens normally from an edited comparison link with a broken % code', () => {
    stubWeatherStillLoading()
    window.history.replaceState(null, '', '/#compare=%E0%A4%A')
    render(<App />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Winter Guide' })).toBeInTheDocument()
    window.history.replaceState(null, '', '/')
  })

  it('shows the matching jackets right under the search box, from all 39, whatever the fit', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.fit', '"men"')
    render(<App />)
    openFindAJacket()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search all 39 jackets' }), {
      target: { value: 'Metropolis' },
    })
    const results = screen.getByRole('list', { name: 'Matching jackets' })
    const [result] = within(results).getAllByRole('listitem')
    expect(result).toHaveTextContent("The North Face Women's Metropolis Parka")
    expect(result).toHaveTextContent('about $340')
    expect(result).toHaveTextContent('Water-resistant')
    expect(document.querySelector('.item-search')).toHaveTextContent('1 match.')

    // Its card is hidden while Men's is chosen, so showing it switches to both fits.
    fireEvent.click(within(result).getByRole('button', { name: /Show its card/ }))
    expect(document.getElementById('jacket-the-north-face-metropolis-parka-women')).not.toBeNull()
    localStorage.clear()
  })

  it('saves a jacket to the wishlist straight from the search results', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search all 39 jackets' }), {
      target: { value: 'Metropolis' },
    })
    const results = screen.getByRole('list', { name: 'Matching jackets' })
    const save = within(results).getByRole('button', {
      name: "Save The North Face Women's Metropolis Parka to wishlist",
    })
    fireEvent.click(save)
    expect(save).toHaveTextContent('♥ Saved')
    expect(screen.getByRole('button', { name: 'Wishlist, 1 saved' })).toBeInTheDocument()
    // The results stay open, so you can save another without searching again.
    expect(screen.getByRole('list', { name: 'Matching jackets' })).toBeInTheDocument()
    fireEvent.click(save)
    expect(screen.getByRole('button', { name: 'Wishlist, 0 saved' })).toBeInTheDocument()
    localStorage.clear()
  })

  it('jumps to the jacket search when you press "/", but not while typing', async () => {
    stubWeatherStillLoading()
    render(<App />)
    expect(document.title).toBe("Today's outfit · Winter Guide")
    // Typing "/" in a box (here the walk time) leaves you where you are.
    fireEvent.keyDown(screen.getByLabelText('Walk time'), { key: '/' })
    expect(document.title).toBe("Today's outfit · Winter Guide")

    fireEvent.keyDown(document.body, { key: '/' })
    expect(document.title).toBe('Find winter gear · Winter Guide')
    await waitFor(() =>
      expect(screen.getByRole('searchbox', { name: 'Search all 39 jackets' })).toHaveFocus(),
    )
    localStorage.clear()
  })

  it('on a gear list, "/" goes to that list\'s own search', async () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.click(screen.getByRole('button', { name: 'Boots' }))
    fireEvent.keyDown(document.body, { key: '/' })
    await waitFor(() =>
      expect(screen.getByRole('searchbox', { name: /^Search all \d+ .*boots$/i })).toHaveFocus(),
    )
    localStorage.clear()
  })

  it('has one jacket search, at the top; the list shows it as a chip you can clear (2026-11-26)', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    expect(screen.getAllByRole('searchbox')).toHaveLength(1)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search all 39 jackets' }), {
      target: { value: 'parka' },
    })
    const chip = screen.getByRole('button', { name: /Matching "parka"/ })
    expect(screen.getByText(/jackets matching "parka"/)).toBeInTheDocument()
    fireEvent.click(chip)
    expect(screen.getByRole('searchbox', { name: 'Search all 39 jackets' })).toHaveValue('')
    expect(screen.queryByRole('button', { name: /Matching "parka"/ })).not.toBeInTheDocument()
  })

  it('says plainly when nothing matches', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search all 39 jackets' }), {
      target: { value: 'spaceship' },
    })
    expect(document.querySelector('.item-search')).toHaveTextContent(
      'No jackets match "spaceship". Try a brand like Columbia or a word like parka.',
    )
    expect(screen.queryByRole('list', { name: 'Matching jackets' })).not.toBeInTheDocument()
  })

  it('shows a card the list filters hid, clearing only the filter that hid it (2026-11-26)', async () => {
    stubWeatherStillLoading()
    // Saved from earlier use: waterproof only, and up to $600.
    localStorage.setItem('winterGuide.waterproofOnly', 'true')
    localStorage.setItem('winterGuide.budgetUsd', '600')
    render(<App />)
    openFindAJacket()
    const search = screen.getByRole('searchbox', { name: 'Search all 39 jackets' })
    // The water-resistant Metropolis ($340) is hidden by Waterproof only, not by the budget.
    fireEvent.change(search, { target: { value: 'metropolis' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    await waitFor(() =>
      expect(document.activeElement?.id).toBe('jacket-the-north-face-metropolis-parka-women'),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Waterproof/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Up to \$600/ })).toBeInTheDocument()

    // A waterproof match is on the list, so Enter goes straight to its card.
    fireEvent.change(search, { target: { value: 'arctic parka' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    await waitFor(() =>
      expect(document.activeElement?.id).toBe('jacket-the-north-face-arctic-parka-gtx-women'),
    )
    localStorage.clear()
  })

  describe('searching the gear lists (2026-11-17)', () => {
    afterEach(() => localStorage.clear())

    function openGear(list: string) {
      stubWeatherStillLoading()
      render(<App />)
      openFindAJacket()
      fireEvent.click(screen.getByRole('button', { name: list }))
    }

    it('finds boots by name, shows them under the box, and narrows the list to them', async () => {
      openGear('Boots')
      const search = screen.getByRole('searchbox', { name: 'Search all 9 winter boots' })
      fireEvent.change(search, { target: { value: 'caribou' } })
      const [result] = within(
        screen.getByRole('list', { name: 'Matching winter boots' }),
      ).getAllByRole('listitem')
      expect(result).toHaveTextContent("Sorel Women's Caribou Boots")
      expect(result).toHaveTextContent('$250')
      expect(
        within(screen.getByRole('list', { name: 'Winter boots' })).getAllByRole('listitem'),
      ).toHaveLength(1)

      fireEvent.click(within(result).getByRole('button', { name: /Show its card/ }))
      await waitFor(() => expect(document.activeElement?.id).toBe('gear-sorel-caribou-boots'))
    })

    it('scrolls straight to the card if the page stopped short of it (Safari, 2026-11-26)', async () => {
      openGear('Boots')
      // Pretend the card is still below the screen after the usual scroll, as in Safari.
      const offScreen = vi
        .spyOn(Element.prototype, 'getBoundingClientRect')
        .mockReturnValue({ top: 5000, bottom: 5400, height: 400 } as DOMRect)
      const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
      const search = screen.getByRole('searchbox', { name: 'Search all 9 winter boots' })
      fireEvent.change(search, { target: { value: 'caribou' } })
      fireEvent.click(screen.getByRole('button', { name: /Show its card/ }))
      await waitFor(() => expect(document.activeElement?.id).toBe('gear-sorel-caribou-boots'))
      expect(scrollTo).toHaveBeenCalledWith({ top: expect.any(Number) })
      // The cursor left the search box, so the browser has no reason to scroll back to it.
      expect(search).not.toHaveFocus()
      offScreen.mockRestore()
      scrollTo.mockRestore()
    })

    it('matches the kind too, so "mittens" finds every mitten', () => {
      openGear('Gloves & mittens')
      fireEvent.change(screen.getByRole('searchbox', { name: 'Search all 8 gloves and mittens' }), {
        target: { value: 'mittens' },
      })
      const names = within(screen.getByRole('list', { name: 'Matching gloves and mittens' }))
        .getAllByRole('listitem')
        .map((item) => item.querySelector('.search-result-name')?.textContent)
      expect(names).toHaveLength(4)
      expect(names.every((name) => /Mittens/.test(name ?? ''))).toBe(true)

      // Gear without a rating says so plainly, not "warm to No warmth rating found".
      fireEvent.change(screen.getByRole('searchbox', { name: 'Search all 8 gloves and mittens' }), {
        target: { value: 'burton' },
      })
      const facts = document.querySelector('.search-result-facts')
      expect(facts).toHaveTextContent('$84.95 · no warmth rating found ·')
      expect(facts).not.toHaveTextContent('warm to No')
    })

    it('shows a match the budget hid by choosing Any budget, and says plainly when nothing matches', async () => {
      localStorage.setItem('winterGuide.bootBudgetUsd', '150')
      openGear('Boots')
      const search = screen.getByRole('searchbox', { name: 'Search all 9 winter boots' })
      // The $250 Caribou is over the $150 budget, so showing it switches the budget to Any.
      fireEvent.change(search, { target: { value: 'caribou' } })
      fireEvent.keyDown(search, { key: 'Enter' })
      await waitFor(() => expect(document.activeElement?.id).toBe('gear-sorel-caribou-boots'))
      expect(screen.getByRole('button', { name: 'Any' })).toHaveAttribute('aria-pressed', 'true')

      fireEvent.change(search, { target: { value: 'spaceship' } })
      expect(document.querySelector('.item-search')).toHaveTextContent(
        'No winter boots match "spaceship". Try a brand like Sorel or a word like sneaker.',
      )
    })
  })

  it('shares the wishlist as a link that adds its items to another wishlist, after asking', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.wishlist', JSON.stringify(['llbean-ragg-wool-hat']))
    const link =
      '/#wishlist=sorel-caribou-boots,the-north-face-mcmurdo-parka-men,llbean-ragg-wool-hat'

    // No thanks leaves this wishlist alone.
    window.history.replaceState(null, '', link)
    const { unmount } = render(<App />)
    const ask = screen.getByRole('dialog', { name: 'Add to your wishlist?' })
    // The hat is already saved, so only the other two are offered (2026-11-23).
    expect(ask).toHaveTextContent(
      'This link has 3 items someone saved; 1 is already in your wishlist. Add the other 2 items?',
    )
    fireEvent.click(within(ask).getByRole('button', { name: 'No thanks' }))
    expect(window.location.hash).toBe('')
    expect(JSON.parse(localStorage.getItem('winterGuide.wishlist') ?? '[]')).toEqual([
      'llbean-ragg-wool-hat',
    ])
    unmount()

    // Add puts them in, without repeating the hat that was already saved, and shows them.
    window.history.replaceState(null, '', link)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 items' }))
    expect(window.location.hash).toBe('')
    const wishlist = screen.getByRole('dialog', { name: 'My wishlist' })
    expect(within(wishlist).getAllByRole('listitem')).toHaveLength(3)
    expect(
      within(wishlist).getByRole('button', { name: 'Copy a link to my wishlist' }),
    ).toBeInTheDocument()
    localStorage.clear()
  })

  it('says so when everything on a wishlist link is already saved, e.g. your own link', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.wishlist', JSON.stringify(['llbean-ragg-wool-hat']))
    window.history.replaceState(null, '', '/#wishlist=llbean-ragg-wool-hat')
    render(<App />)
    const note = screen.getByRole('dialog', { name: 'Already in your wishlist' })
    expect(note).toHaveTextContent('The item on this link is already in your wishlist.')
    fireEvent.click(within(note).getByRole('button', { name: 'Open my wishlist' }))
    const wishlist = screen.getByRole('dialog', { name: 'My wishlist' })
    expect(within(wishlist).getAllByRole('listitem')).toHaveLength(1)
    localStorage.clear()
  })

  it('checks your clothes against your local winter too, once you have found it', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.wardrobe', JSON.stringify(starterWardrobe()))
    localStorage.setItem(
      'winterGuide.yourWinter',
      JSON.stringify({
        firstDay: '2025-12-01',
        lastDay: '2026-02-28',
        typicalColdestF: 1,
        snowDays: 34,
        rainDays: 16,
      }),
    )
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    const readiness = screen.getByRole('region', { name: 'Ready for winter?' })
    expect(readiness).toHaveTextContent(/Ready for \d of 7 kinds of winter day, including yours/)
    expect(readiness).toHaveTextContent('A typical cold day where you live')
    expect(readiness).toHaveTextContent('feels like 1°F, snow')
    localStorage.clear()
  })

  it('puts common errors first in Help, findable by the words on the screen', () => {
    stubWeatherStillLoading()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '? Help' }))
    const help = screen.getByRole('dialog', { name: 'Help' })
    const groups = within(help)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(groups).toEqual(["Something's not working?", 'How do I…?'])

    fireEvent.change(within(help).getByRole('searchbox'), {
      target: { value: "couldn't load" },
    })
    const trouble = within(help).getByRole('region', { name: "Something's not working?" })
    expect(trouble).toHaveTextContent('The forecast says "Couldn\'t load the forecast"')
    expect(within(help).queryByRole('region', { name: 'How do I…?' })).not.toBeInTheDocument()
  })

  it('opens the jacket search drop-down while typing and closes it after jumping to a card', () => {
    stubWeatherStillLoading()
    render(<App />)
    openFindAJacket()
    const search = screen.getByRole('searchbox', { name: 'Search all 39 jackets' })
    const box = search.closest('.item-search')!
    fireEvent.change(search, { target: { value: 'Metropolis' } })
    expect(box).toHaveClass('is-active')
    fireEvent.click(within(box as HTMLElement).getByRole('button', { name: /Show its card/ }))
    expect(box).not.toHaveClass('is-active')
  })

  it('links "a warmer jacket" in Ready for winter? to the jacket list', () => {
    stubWeatherStillLoading()
    localStorage.setItem('winterGuide.wardrobe', JSON.stringify(starterWardrobe()))
    localStorage.setItem('winterGuide.shopFor', JSON.stringify('hats'))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'My clothes' }))
    const readiness = screen.getByRole('region', { name: 'Ready for winter?' })
    expect(readiness).toHaveTextContent('Missing: a warmer jacket')
    fireEvent.click(within(readiness).getByRole('button', { name: 'jackets' }))
    expect(document.title).toBe('Find winter gear · Winter Guide')
    expect(screen.getByRole('button', { name: 'Jackets' })).toHaveAttribute('aria-pressed', 'true')
    localStorage.clear()
  })
})
