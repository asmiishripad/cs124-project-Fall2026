import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FitChoice } from './compareJackets'
import JacketSuggester from './JacketSuggester'
import { stubLocation, stubWinterHistory } from './test-helpers'

/** The suggester with the fit kept in state, as App does. */
function Suggester({ onCompare = vi.fn() }: { onCompare?: (jacketIds: string[]) => void }) {
  const [fit, setFit] = useState<FitChoice>('both')
  return <JacketSuggester fit={fit} onFitChange={setFit} onCompare={onCompare} />
}

/** The jacket rows only, not the kit listed under them. */
function topPicks() {
  const [pickList] = within(screen.getByRole('region', { name: 'Top picks' })).getAllByRole('list')
  return within(pickList).getAllByRole('listitem')
}

function fillIn(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function choose(chipLabel: string) {
  fireEvent.click(screen.getByRole('radio', { name: chipLabel }))
}

function suggest(walk: string, budget: string) {
  fillIn('Minutes walking outside', walk)
  fillIn('Total budget: jacket, gloves, hat, boots, scarf ($, optional)', budget)
  fireEvent.click(screen.getByRole('button', { name: 'Suggest a jacket' }))
}

describe('JacketSuggester', () => {
  it("ranks the real men's jackets for a cold Champaign day, with reasons", () => {
    const onCompare = vi.fn()
    render(<Suggester onCompare={onCompare} />)
    choose("Men's")
    suggest('20', '1000')

    // After the McMurdo's estimate was corrected to 10°F (2026-11-10), only two men's parkas
    // under $1,000 were warm enough; Lands' End's Expedition parka, rated by the brand to -3°F,
    // makes it a full top 3 again (2026-11-25).
    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
    const picks = topPicks()
    expect(picks).toHaveLength(3)
    expect(picks[2]).toHaveTextContent("Lands' End Men's Expedition Waterproof Down Parka")
    expect(picks[0]).toHaveTextContent('Top pick')
    picks.forEach((pick, index) => {
      expect(pick).toHaveTextContent("Men's")
      // Each row opens to show the full reason and where the specs came from.
      fireEvent.click(within(pick).getByText(String(index + 1)))
      const source = within(pick).getByRole('link', { name: /^Where we checked this/ })
      expect(source).toHaveAccessibleName(/^Where we checked this\s?\(opens in a new tab\)$/)
    })
    // The #1 pick, the Maine Mountain Parka since its price fell to $400 (Nov 25), says how its
    // waterproof shell handles the snow.
    expect(picks[0]).toHaveTextContent("L.L.Bean Men's Maine Mountain Parka")
    expect(picks[0]).toHaveTextContent(/for the snow/)

    fireEvent.click(screen.getByRole('button', { name: 'Compare these' }))
    expect(onCompare).toHaveBeenCalledTimes(1)
    expect(onCompare.mock.calls[0][0]).toHaveLength(3)
  })

  it("doesn't ask about today's weather, since a jacket is for the whole winter", () => {
    render(<Suggester />)
    expect(screen.queryByLabelText(/Feels-like temperature/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Use Champaign now/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Picks plan for a cold Champaign day: feels like 15°F/)).toBeVisible()
  })

  it('asks for a warmer jacket for someone who runs cold', () => {
    render(<Suggester />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'I get cold easily' }))
    suggest('20', '')

    expect(topPicks()[0]).toHaveTextContent('you get cold easily')
  })

  it("only suggests women's jackets when the fit is Women's", () => {
    render(<Suggester />)
    choose("Women's")
    suggest('20', '1000')

    topPicks().forEach((pick) => expect(pick).toHaveTextContent("Women's"))
  })

  it("says where each top pick's warmth comes from, right beside the number (2026-11-25)", () => {
    render(<Suggester />)
    suggest('15', '600')
    const featherFree = topPicks().find((pick) => /FeatherFree/.test(pick.textContent ?? ''))
    const pikeLake = topPicks().find((pick) => /Pike Lake/.test(pick.textContent ?? ''))
    expect(featherFree).toHaveTextContent('-5°F (brand rating) · Water-resistant')
    expect(pikeLake).toHaveTextContent('about 5°F (our estimate, ±10°F) · Water-resistant')
  })

  it('completes the kit under the top 3, with the total including the #1 jacket', () => {
    render(<Suggester />)
    choose("Women's")
    suggest('20', '1000')

    const kit = screen.getByRole('region', { name: 'Complete the kit' })
    // The men's Black Diamond gloves are left out, so the store's label decides, and the row
    // says "Mittens" because the pick is mittens.
    expect(kit).not.toHaveTextContent('Black Diamond')
    expect(kit).toHaveTextContent('MittensBurton GORE-TEX Mittens')
    expect(kit).toHaveTextContent('picked by the store\'s "Warmer" label')
    expect(kit).toHaveTextContent("Kamik Women's Momentum L 2 Boots")
    expect(kit).toHaveTextContent('Puffer Bomber Hat')
    expect(kit).toHaveTextContent(/With the #1 jacket .*: \$[\d,.]+, within your \$1,000 budget/)
  })

  it("buys the jacket first, then adds what fits and marks what the budget can't cover", () => {
    render(<Suggester />)
    choose("Men's")
    fireEvent.click(screen.getByRole('checkbox', { name: 'I get cold easily' }))
    suggest('15', '600')

    // Before this rule, $600 gave "No exact match"; now the jacket comes first.
    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
    topPicks().forEach((pick) => expect(pick).toHaveTextContent(/left for the kit/))
    const kit = screen.getByRole('region', { name: 'Complete the kit' })
    expect(kit).toHaveTextContent('Burton GORE-TEX Mittens')
    // The #1 Maine Mountain Parka ($400) leaves $200: the mittens, hat, and $26.95 gaiter fit,
    // which leaves $33.15, so the $129.99 boots are what doesn't fit.
    expect(kit).toHaveTextContent("Kamik Men's Nation Plus Boots")
    expect(kit).toHaveTextContent('Performance Neck Gaiter')
    expect(kit).toHaveTextContent(
      "Suggested for this weather, but it doesn't fit your budget: $33.15 left.",
    )
    expect(kit).not.toHaveTextContent('to fit your budget')
    expect(kit).toHaveTextContent("within your $600 budget (not counting what doesn't fit)")
  })

  it('says how warm a jacket needs to be when the closest one falls short', () => {
    render(<Suggester />)
    choose("Men's")
    fireEvent.click(screen.getByRole('checkbox', { name: 'I get cold easily' }))
    suggest('15', '150')

    // On a 15°F day, someone who runs cold needs a jacket rated well below 15°F.
    expect(screen.getByText(/; you need one warm to about /)).toHaveTextContent(
      /with extra margin because you get cold easily/,
    )
    // The kit still shows, so you can see what the gloves, hat, and boots would be.
    expect(screen.getByRole('region', { name: "The kit you'd need" })).toBeInTheDocument()
  })

  it('shows the lowest budget for a jacket that fits when none does', () => {
    render(<Suggester />)
    choose("Men's")
    suggest('20', '200')

    expect(screen.getByText('No exact match')).toBeInTheDocument()
    expect(document.querySelector('.budget-hint')).toHaveTextContent(
      /Raise your budget to about \$330 to get a jacket that fits: L\.L\.Bean Men's Baxter State Parka\./,
    )
  })

  it('shows a clear message, and the budget a match would need, when nothing fits', () => {
    render(<Suggester />)
    suggest('20', '100')

    expect(screen.getByText('No exact match')).toBeInTheDocument()
    expect(screen.getByText(/Raise your budget to about/)).toBeInTheDocument()
  })

  it('explains missing input instead of suggesting', () => {
    render(<Suggester />)
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    fireEvent.click(screen.getByRole('button', { name: 'Suggest a jacket' }))

    expect(screen.getByText('Enter a walk time from 0 to 120 minutes.')).toBeInTheDocument()
    expect(screen.queryByText('Top pick')).not.toBeInTheDocument()
  })

  it('remembers the answers and results after switching away and back', () => {
    const { unmount } = render(<Suggester />)
    suggest('20', '1000')
    unmount()

    render(<Suggester />)
    expect(
      screen.getByLabelText('Total budget: jacket, gloves, hat, boots, scarf ($, optional)'),
    ).toHaveValue('1000')
    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
  })

  it('warns when the answers changed since the picks were made', () => {
    render(<Suggester />)
    suggest('20', '1000')
    expect(screen.queryByText(/You changed your answers/)).not.toBeInTheDocument()

    fillIn('Total budget: jacket, gloves, hat, boots, scarf ($, optional)', '300')
    expect(screen.getByText(/You changed your answers/)).toHaveAttribute('role', 'status')
  })

  it('says the budget covers the jacket first, then gloves, a hat, and boots', () => {
    render(<Suggester />)
    expect(
      screen.getByLabelText('Total budget: jacket, gloves, hat, boots, scarf ($, optional)'),
    ).toHaveAccessibleDescription(/the jacket comes first, then gloves, a hat, boots, and a scarf/)
  })

  it('reads a budget typed the way prices are written, like "$1,000" (2026-11-26)', () => {
    render(<Suggester />)
    // A number box gave the app an empty value for this, so the budget was silently dropped.
    suggest('15', '$1,000')
    expect(screen.getByRole('region', { name: 'Complete the kit' })).toHaveTextContent(
      'within your $1,000 budget',
    )
  })

  it('fills in walk time and budget with one tap', () => {
    render(<Suggester />)
    fireEvent.click(screen.getByRole('button', { name: '30 min' }))
    fireEvent.click(screen.getByRole('button', { name: '$800' }))
    expect(screen.getByLabelText('Minutes walking outside')).toHaveValue('30')
    expect(
      screen.getByLabelText('Total budget: jacket, gloves, hat, boots, scarf ($, optional)'),
    ).toHaveValue('800')
    expect(screen.getByRole('button', { name: '30 min' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Any' }))
    expect(
      screen.getByLabelText('Total budget: jacket, gloves, hat, boots, scarf ($, optional)'),
    ).toHaveValue('')
  })

  it('shows how it works, and general winter picks after Start over', () => {
    const onCompare = vi.fn()
    render(<Suggester onCompare={onCompare} />)

    // Your usual answers fill themselves in; after Start over, general picks show instead.
    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument()
    expect(
      screen.getByLabelText('Total budget: jacket, gloves, hat, boots, scarf ($, optional)'),
    ).toHaveValue('')
    expect(screen.queryByRole('region', { name: 'Top picks' })).not.toBeInTheDocument()
    const general = screen.getByRole('region', { name: 'Good picks for winter' })
    expect(general).toHaveTextContent('For a 15-minute walk on a cold Champaign day')
    expect(within(general).getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(general).not.toHaveTextContent('Top pick')

    fireEvent.click(within(general).getByRole('button', { name: 'Compare these' }))
    expect(onCompare).toHaveBeenCalledTimes(1)
  })

  it("fills in your usual walk and cold tolerance from Today's outfit", () => {
    localStorage.setItem('winterGuide.walkMinutes', '20')
    localStorage.setItem('winterGuide.coldTolerance', '"cold"')
    render(<Suggester />)

    expect(screen.getByRole('heading', { name: 'Your top 3' })).toBeInTheDocument()
    expect(screen.getByLabelText('Minutes walking outside')).toHaveValue('20')
    expect(screen.getByRole('checkbox', { name: 'I get cold easily' })).toBeChecked()
    expect(screen.getByText(/come from Today's outfit/)).toBeInTheDocument()
  })

  it('leaves a walk time you already typed alone', () => {
    localStorage.setItem(
      'winterGuide.suggesterForm',
      JSON.stringify({
        walkText: '10',
        budgetText: '',
        fit: 'both',
        runsCold: false,
        style: 'any',
      }),
    )
    render(<Suggester />)
    expect(screen.getByLabelText('Minutes walking outside')).toHaveValue('10')
    expect(screen.queryByText(/come from Today's outfit/)).not.toBeInTheDocument()
  })

  it("doesn't say to raise a budget that was left blank", () => {
    render(<Suggester />)
    choose("Men's")
    fireEvent.click(screen.getByRole('checkbox', { name: 'I get cold easily' }))
    // A 45-minute walk for someone who gets cold easily needs -10°F: only 2 men's parkas.
    suggest('45', '')
    expect(screen.getByRole('heading', { name: 'Only 2 jackets fit' })).toBeInTheDocument()
    expect(screen.queryByText(/Raise your budget/)).not.toBeInTheDocument()
    expect(screen.getByText(/No other jackets in the app are warm enough/)).toBeInTheDocument()
  })

  describe('your winter (Asmii, 2026-11-12)', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    const intro = () => screen.getByText(/^Picks plan for/)
    const pickNames = () => topPicks().map((pick) => pick.textContent)
    const checkMyWinter = () =>
      fireEvent.click(screen.getByRole('button', { name: '📍 Find my local winter' }))

    it('plans picks for your own winter, and Back to Champaign brings back the same picks', async () => {
      render(<Suggester />)
      expect(intro()).toHaveTextContent(
        'Picks plan for a cold Champaign day: feels like 15°F with snow',
      )
      const champaignPicks = pickNames()

      stubLocation({ latitude: 44.98, longitude: -93.27 })
      stubWinterHistory(-4, 30, 5)
      checkMyWinter()
      expect(await screen.findByText(/now plan for your winter/)).toBeInTheDocument()
      expect(intro()).toHaveTextContent(
        'Picks plan for a typical cold day near you: feels like -4°F with snow',
      )
      expect(pickNames()).not.toEqual(champaignPicks)
      // A 15-minute walk adds 5°F, so every pick must be warm to -9°F.
      for (const pick of topPicks()) expect(pick).toHaveTextContent(/handles your -4°F/i)

      fireEvent.click(screen.getByRole('button', { name: 'Back to Champaign' }))
      expect(intro()).toHaveTextContent('a cold Champaign day: feels like 15°F with snow')
      expect(pickNames()).toEqual(champaignPicks)
    })

    it('plans for rain where rain clearly wins, so picks keep rain out', async () => {
      render(<Suggester />)
      stubLocation({ latitude: 47.61, longitude: -122.33 })
      stubWinterHistory(35, 6, 55)
      checkMyWinter()
      expect(await screen.findByText(/feels like 35°F with rain/)).toBeInTheDocument()
      for (const pick of topPicks()) expect(pick).toHaveTextContent(/keeps rain out/)
    })

    it('keeps Champaign picks where a winter jacket is not needed, and says why', async () => {
      render(<Suggester />)
      stubLocation({ latitude: 0, longitude: -30 })
      stubWinterHistory(82, 0, 80)
      checkMyWinter()
      expect(await screen.findByText(/a winter jacket isn't needed/)).toBeInTheDocument()
      expect(intro()).toHaveTextContent('a cold Champaign day: feels like 15°F with snow')
    })

    it('explains a declined location, and keeps planning for Champaign', async () => {
      render(<Suggester />)
      stubLocation('declined')
      checkMyWinter()
      expect(await screen.findByText('Location is turned off or was declined.')).toBeInTheDocument()
      expect(intro()).toHaveTextContent('a cold Champaign day')
    })

    it('says no reliable data was found instead of guessing', async () => {
      render(<Suggester />)
      stubLocation({ latitude: 40, longitude: -88 })
      stubWinterHistory(10, 5, 5, 20)
      checkMyWinter()
      expect(
        await screen.findByText('No reliable winter data was found for this place.'),
      ).toBeInTheDocument()
      expect(intro()).toHaveTextContent('a cold Champaign day')
    })
  })
})
