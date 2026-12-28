import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FitChoice } from './compareJackets'
import JacketBrowser from './JacketBrowser'
import { JACKETS } from './jackets'

/** The browser with the fit, ticked jackets, and search kept in state, as App does. */
function Browser() {
  const [fit, setFit] = useState<FitChoice>('both')
  const [comparedIds, setComparedIds] = useState<string[]>([])
  const [search, setSearch] = useState('')
  return (
    <>
      {/* Stands in for the search box at the top of Find winter gear, which App renders. */}
      <input
        type="search"
        aria-label="Search jackets"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <JacketBrowser
        fit={fit}
        onFitChange={setFit}
        comparedIds={comparedIds}
        onComparedIdsChange={setComparedIds}
        search={search}
        onSearchChange={setSearch}
      />
    </>
  )
}

function setBudget(dollars: number) {
  fireEvent.change(screen.getByLabelText(/Budget:/), { target: { value: String(dollars) } })
}

/** The fit, warmth, budget, and waterproof filters sit behind the Filters button. */
function openFilters() {
  fireEvent.click(screen.getByRole('button', { name: /Filters/ }))
}

function tickCompare(name: string) {
  fireEvent.click(screen.getByRole('checkbox', { name: `Compare ${name}` }))
}

describe('JacketBrowser', () => {
  it('shows every jacket until a budget is set, then hides the ones over it', () => {
    render(<Browser />)
    expect(screen.getAllByRole('listitem')).toHaveLength(JACKETS.length)

    setBudget(200)
    const underBudget = JACKETS.filter((jacket) => jacket.priceUsd <= 200)
    expect(screen.getAllByRole('listitem')).toHaveLength(underBudget.length)
    expect(
      screen.getByText(`${underBudget.length} of ${JACKETS.length} jackets at or under $200`),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('checkbox', { name: "Compare The North Face Men's McMurdo Parka" }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: "Compare Uniqlo Men's Seamless Down Parka" }),
    ).toBeInTheDocument()
  })

  it('meets the finish line: $200 budget, two jackets side by side', () => {
    render(<Browser />)
    setBudget(200)
    tickCompare("Uniqlo Men's Seamless Down Parka")
    tickCompare("Amazon Essentials Men's Heavyweight Hooded Puffer")

    const comparison = screen.getByRole('region', { name: 'Comparison' })
    expect(within(comparison).getAllByRole('columnheader')).toHaveLength(3)
    expect(comparison).toHaveTextContent(
      "Warmest: Uniqlo Men's Seamless Down Parka. " +
        "Cheapest: Amazon Essentials Men's Heavyweight Hooded Puffer.",
    )
    expect(within(comparison).getAllByText('Water-resistant')).toHaveLength(2)
    expect(
      within(comparison).getByRole('rowheader', { name: 'Warmth per $100' }),
    ).toBeInTheDocument()
    expect(within(comparison).getByText('Best value')).toBeInTheDocument()
    expect(within(comparison).getByRole('rowheader', { name: 'Style' })).toBeInTheDocument()
  })

  it('sets the budget with one tap on a quick budget button', () => {
    render(<Browser />)
    openFilters()
    fireEvent.click(screen.getByRole('button', { name: '$200' }))

    expect(screen.getByLabelText(/Budget:/)).toHaveValue('200')
    expect(screen.getByRole('button', { name: '$200' })).toHaveAttribute('aria-pressed', 'true')
    const underBudget = JACKETS.filter((jacket) => jacket.priceUsd <= 200)
    expect(screen.getAllByRole('listitem')).toHaveLength(underBudget.length)
  })

  it('says so plainly when one jacket is both the warmest and the cheapest', () => {
    render(<Browser />)
    tickCompare("Uniqlo Men's Seamless Down Parka")
    tickCompare("Patagonia Men's Down Sweater")

    expect(screen.getByRole('region', { name: 'Comparison' })).toHaveTextContent(
      "Uniqlo Men's Seamless Down Parka is both the warmest and the cheapest.",
    )
  })

  it("shows only women's jackets when Women's is chosen", () => {
    render(<Browser />)
    openFilters()
    fireEvent.click(screen.getByRole('button', { name: "Women's" }))
    const womens = JACKETS.filter((jacket) => jacket.fit === 'women')

    expect(screen.getAllByRole('listitem')).toHaveLength(womens.length)
    expect(screen.getByText(`${womens.length} of ${womens.length} jackets`)).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: "Compare The North Face Women's Arctic Parka GTX" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('checkbox', { name: "Compare The North Face Men's McMurdo Parka" }),
    ).not.toBeInTheDocument()
  })

  it('labels a ticked jacket as being compared', () => {
    render(<Browser />)
    tickCompare("Patagonia Men's Down Sweater")
    const card = screen
      .getByRole('checkbox', { name: "Compare Patagonia Men's Down Sweater" })
      .closest('li')
    expect(card).toHaveTextContent('Comparing ✓')
  })

  it('guides you when fewer than two jackets are ticked', () => {
    render(<Browser />)
    expect(screen.getByText(/on 2 or 3 jackets below/)).toBeInTheDocument()

    tickCompare("Patagonia Men's Down Sweater")
    expect(screen.getByText(/Tick one more jacket to compare with/)).toBeInTheDocument()
  })

  it('explains the limit instead of adding a fourth jacket', () => {
    render(<Browser />)
    tickCompare("Patagonia Men's Down Sweater")
    tickCompare("The North Face Men's McMurdo Parka")
    tickCompare("L.L.Bean Men's Maine Mountain Parka")
    tickCompare("Canada Goose Men's Expedition Parka")

    expect(screen.getByRole('alert')).toHaveTextContent('You can compare up to 3 jackets.')
    expect(
      screen.getByRole('checkbox', { name: "Compare Canada Goose Men's Expedition Parka" }),
    ).not.toBeChecked()
  })

  it('suggests raising the budget when nothing fits', () => {
    render(<Browser />)
    setBudget(50)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.getByText(/try\s+raising your budget/)).toBeInTheDocument()
  })

  it('keeps a bar on screen while comparing, with a way to clear', () => {
    render(<Browser />)
    expect(screen.queryByRole('region', { name: 'Comparing' })).not.toBeInTheDocument()

    tickCompare("Patagonia Men's Down Sweater")
    tickCompare("The North Face Men's McMurdo Parka")
    const bar = screen.getByRole('region', { name: 'Comparing' })
    expect(bar).toHaveTextContent('Comparing 2 jackets')
    expect(within(bar).getByRole('button', { name: 'View' })).toBeInTheDocument()

    fireEvent.click(within(bar).getByRole('button', { name: 'Clear' }))
    expect(screen.queryByRole('region', { name: 'Comparing' })).not.toBeInTheDocument()
    expect(screen.getByText(/on 2 or 3 jackets below/)).toBeInTheDocument()
  })

  it('sorts warmest first when asked', () => {
    render(<Browser />)
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'warmest' } })
    const warmest = JACKETS.reduce((best, jacket) =>
      jacket.ratedToF < best.ratedToF ? jacket : best,
    )
    const firstCard = screen.getAllByRole('listitem')[0]
    expect(firstCard).toHaveTextContent(warmest.model)
  })

  it('shows only waterproof jackets when Waterproof only is ticked', () => {
    render(<Browser />)
    openFilters()
    fireEvent.click(screen.getByLabelText('Waterproof only'))
    const waterproof = JACKETS.filter((jacket) => jacket.water === 'waterproof')

    expect(screen.getAllByRole('listitem')).toHaveLength(waterproof.length)
    screen.getAllByRole('listitem').forEach((card) => expect(card).toHaveTextContent('Waterproof'))

    fireEvent.click(screen.getByRole('button', { name: '$100' }))
    expect(screen.getByText(/unticking Waterproof only/)).toBeInTheDocument()
  })

  it('labels every card with the weather it is made for', () => {
    render(<Browser />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search jackets' }), {
      target: { value: 'canada goose men' },
    })
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Extreme cold')
  })

  it('shows style and value on every card, matching the comparison', () => {
    render(<Browser />)
    const firstCard = screen.getAllByRole('listitem')[0]
    expect(within(firstCard).getByText('Style')).toBeInTheDocument()
    expect(within(firstCard).getByText('Warmth per $100')).toBeInTheDocument()
  })

  it('narrows the list as you search, and explains when nothing matches', () => {
    render(<Browser />)
    const searchBox = screen.getByRole('searchbox', { name: 'Search jackets' })
    fireEvent.change(searchBox, { target: { value: 'patagonia' } })
    const cards = screen.getAllByRole('listitem')
    expect(cards.length).toBe(JACKETS.filter((j) => j.brand === 'Patagonia').length)
    cards.forEach((card) => expect(card).toHaveTextContent('Patagonia'))

    fireEvent.change(searchBox, { target: { value: 'canada goose women' } })
    expect(screen.getByText(/1 of 1 jacket matching/)).toBeInTheDocument()
    expect(screen.getByText('about $1,895')).toBeInTheDocument()

    fireEvent.change(searchBox, { target: { value: 'zzz' } })
    expect(screen.getByText(/No jackets match "zzz"/)).toBeInTheDocument()

    // The empty message offers a way back, not just advice.
    const resetButtons = screen.getAllByRole('button', { name: 'Reset filters' })
    fireEvent.click(resetButtons[resetButtons.length - 1])
    expect(screen.getAllByRole('listitem')).toHaveLength(JACKETS.length)
  })

  it('resets every filter with one button, shown only while filters are on', () => {
    render(<Browser />)
    expect(screen.queryByRole('button', { name: 'Reset filters' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search jackets' }), {
      target: { value: 'parka' },
    })
    openFilters()
    fireEvent.click(screen.getByRole('button', { name: "Women's" }))
    fireEvent.click(screen.getByRole('button', { name: '$300' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }))

    expect(screen.getAllByRole('listitem')).toHaveLength(JACKETS.length)
    expect(screen.getByRole('searchbox', { name: 'Search jackets' })).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Reset filters' })).not.toBeInTheDocument()
  })

  it("shows our estimate for Aritzia and explains the brand's untested claim", () => {
    render(<Browser />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search jackets' }), {
      target: { value: 'aritzia' },
    })
    const card = screen.getAllByRole('listitem')[0]
    expect(card).toHaveTextContent('about -15°F')
    expect(card).toHaveTextContent('Aritzia claims -40°F')
  })

  it('has headings screen reader users can jump between', () => {
    render(<Browser />)
    expect(screen.getByRole('heading', { level: 2, name: 'Filters' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Jackets' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(JACKETS.length)
  })

  it('shows only jackets warm enough for the chosen temperature', () => {
    render(<Browser />)
    openFilters()
    fireEvent.click(screen.getByRole('button', { name: '0°F' }))
    const warmEnough = JACKETS.filter((jacket) => jacket.ratedToF <= 0)

    expect(screen.getAllByRole('listitem')).toHaveLength(warmEnough.length)
    expect(screen.getByText(/warm enough for 0°F/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(JACKETS.length)
  })

  it('explains how warmth is estimated', () => {
    render(<Browser />)
    openFilters()
    fireEvent.click(screen.getByText('How we estimate warmth'))
    expect(screen.getByText(/give or take 10°F/)).toBeVisible()
  })

  // The fit is kept by App, which shares it with the suggester; App's tests check it.
  it('remembers the budget, sort, and filter after a reload', () => {
    const { unmount } = render(<Browser />)
    openFilters()
    fireEvent.click(screen.getByRole('button', { name: '$500' }))
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'value' } })
    fireEvent.click(screen.getByLabelText('Waterproof only'))
    unmount()

    render(<Browser />)
    openFilters()
    expect(screen.getByLabelText(/Budget:/)).toHaveValue('500')
    expect(screen.getByLabelText('Sort by')).toHaveValue('value')
    expect(screen.getByLabelText('Waterproof only')).toBeChecked()
  })

  it('keeps filters tucked away, shows each one in use as a chip, and updates the count live', () => {
    render(<Browser />)
    expect(screen.queryByRole('button', { name: '$300' })).not.toBeInTheDocument()

    openFilters()
    fireEvent.click(screen.getByRole('button', { name: '$300' }))
    const underBudget = JACKETS.filter((jacket) => jacket.priceUsd <= 300)
    expect(screen.getByRole('button', { name: /Filters/ })).toHaveTextContent('1')
    expect(
      screen.getByRole('button', { name: `Show ${underBudget.length} jackets` }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: `Show ${underBudget.length} jackets` }))
    expect(screen.queryByRole('button', { name: '$300' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(underBudget.length)

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter: Up to $300' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(JACKETS.length)
    expect(screen.queryByRole('group', { name: 'Filters in use' })).not.toBeInTheDocument()
  })

  it('ignores a saved value it does not understand', () => {
    localStorage.setItem('winterGuide.budgetUsd', '"lots"')
    render(<Browser />)
    expect(screen.getByLabelText(/Budget:/)).toHaveValue('2000')
  })

  describe('Copy link', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    function compareTwo() {
      render(<Browser />)
      tickCompare("Patagonia Men's Down Sweater")
      tickCompare("The North Face Men's McMurdo Parka")
    }

    it('copies a link to this comparison and says so', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
      compareTwo()
      fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

      expect(await screen.findByRole('button', { name: 'Link copied ✓' })).toBeInTheDocument()
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining(
          '#compare=patagonia-down-sweater-men,the-north-face-mcmurdo-parka-men',
        ),
      )
    })

    it('shows the link to copy by hand when the clipboard is blocked', async () => {
      const writeText = vi.fn().mockRejectedValue(new Error('Not allowed'))
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
      compareTwo()
      fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))

      const field = await screen.findByLabelText<HTMLInputElement>('Copy this link:')
      expect(field.value).toContain('#compare=')
    })
  })

  it('says on every card whether its warmth is the brand rating or our estimate', () => {
    render(<Browser />)
    const tags = [...document.querySelectorAll('.jacket-card .tag')].map((tag) => tag.textContent)
    expect(tags.length).toBeGreaterThan(30)
    expect(tags).toContain('brand rating')
    expect(tags).toContain('our estimate, ±10°F')
    expect(tags.every((tag) => tag === 'brand rating' || tag === 'our estimate, ±10°F')).toBe(true)
  })

  describe('price age (2026-11-16)', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('shows when each price was checked, and flags prices over a month old', () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-11-25T12:00:00'))
      render(<Browser />)
      const card = (name: RegExp) =>
        screen.getAllByRole('listitem').find((item) => name.test(item.textContent ?? ''))!
      // Rechecked on Nov 25, so current.
      expect(card(/Metropolis Parka/)).toHaveTextContent('checked Nov 25')
      expect(card(/Metropolis Parka/)).not.toHaveTextContent('may have changed')
      // Couldn't be confirmed on Nov 16 or Nov 25, so still dated Oct 14: over a month old.
      expect(card(/Women's Heavyweight Hooded Puffer/)).toHaveTextContent(
        'checked Oct 14 · may have changed',
      )
      expect(screen.getByText(/Each card says when its price was checked/)).toHaveTextContent(
        'checked in October and November 2026',
      )
    })
  })
})
