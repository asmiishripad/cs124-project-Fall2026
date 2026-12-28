import { describe, expect, it } from 'vitest'
import { chooseKit, fitKitToBudget, kitCostUsd } from './kit'

const coldSnowyDay = { feelsLikeF: 15, precipitation: 'snow' } as const

function idsOf(kit: ReturnType<typeof chooseKit>) {
  return kit.map((pick) => pick.item?.id ?? null)
}

describe('chooseKit', () => {
  it('prefers a real rating, and picks waterproof boots and a water-resistant hat in snow', () => {
    const kit = chooseKit(coldSnowyDay, 'both')
    expect(idsOf(kit)).toEqual([
      'black-diamond-guide-gloves', // the only gloves rated for 15°F
      'llbean-puffer-bomber-hat', // the only hat that keeps snow out
      'kamik-momentum-l-2-boots-w', // the cheapest waterproof boot rated for 15°F ($109.95)
      'llbean-performance-neck-gaiter', // 15°F is cold enough for a scarf; the cheapest
    ])
    expect(kit[0].reason).toBe('Warm to 0°F, enough for 15°F.')
  })

  it("follows the fit choice: men's boots for men", () => {
    expect(chooseKit(coldSnowyDay, 'men')[2].item?.id).toBe('kamik-nation-plus-boots-m')
  })

  it("falls back to the store's label when nothing rated is warm enough, and says so", () => {
    // Nothing is rated for -50°F, so the labels decide.
    const kit = chooseKit({ feelsLikeF: -50, precipitation: 'none' }, 'both')
    expect(kit[0].item?.id).toBe('burton-gore-tex-mittens')
    expect(kit[0].reason).toBe('No warmth rating found; picked by the store\'s "Warmer" label.')
  })

  it("to fit a budget, takes a cheaper item with the store's warm label over a rated one", () => {
    const kit = chooseKit(coldSnowyDay, 'men', { toFitBudget: true })
    expect(idsOf(kit)).toEqual([
      'burton-gore-tex-mittens', // $84.95, "Warmer", instead of the rated $199.95 gloves
      'llbean-puffer-bomber-hat',
      'kamik-nation-plus-boots-m', // rated -40°F and $129.99, already cheaper than any label
      'llbean-performance-neck-gaiter',
    ])
    expect(kit[0].reason).toBe(
      'No warmth rating found; picked by the store\'s "Warmer" label, to fit your budget.',
    )
  })

  it('picks warm-enough mittens over gloves for someone who gets cold easily, and says why', () => {
    const kit = chooseKit({ ...coldSnowyDay, runsCold: true }, 'men')
    // Without the tick, men get the rated Black Diamond gloves.
    expect(chooseKit(coldSnowyDay, 'men')[0].item?.kind).toBe('gloves')
    expect(kit[0].item?.id).toBe('burton-gore-tex-mittens')
    expect(kit[0].reason).toMatch(/^Mittens, because you get cold easily\. /)
  })

  it('fills what the jacket leaves, fitting as much of the kit as it can, and marks the rest', () => {
    // $250 left: the rated $199.95 gloves alone would crowd out the hat, so the $84.95
    // mittens, the $54.95 hat, and the $26.95 gaiter go in; the $129.99 boots don't fit.
    const kit = fitKitToBudget(coldSnowyDay, 'men', 250)
    expect(idsOf(kit)).toEqual([
      'burton-gore-tex-mittens',
      'llbean-puffer-bomber-hat',
      'kamik-nation-plus-boots-m',
      'llbean-performance-neck-gaiter',
    ])
    expect(kit.map((pick) => pick.overBudget ?? false)).toEqual([false, false, true, false])
    expect(kit[2].reason).not.toMatch(/to fit your budget/)
    // With plenty left, the rated gear stays and everything fits.
    const roomy = fitKitToBudget(coldSnowyDay, 'men', 1000)
    expect(roomy[0].item?.id).toBe('black-diamond-guide-gloves')
    expect(roomy.some((pick) => pick.overBudget)).toBe(false)
  })

  it('adds a scarf only on days the outfit rules would, sooner for someone who runs cold', () => {
    expect(chooseKit({ feelsLikeF: 20, precipitation: 'none' }, 'both')).toHaveLength(3)
    expect(
      chooseKit({ feelsLikeF: 20, precipitation: 'none', runsCold: true }, 'both'),
    ).toHaveLength(4)
  })

  it('never spends more than the jacket leaves, for any budget', () => {
    for (const fit of ['women', 'men', 'both'] as const) {
      for (let leftUsd = 0; leftUsd <= 600; leftUsd += 15) {
        const kit = fitKitToBudget(coldSnowyDay, fit, leftUsd)
        const spent = kitCostUsd(kit.filter((pick) => !pick.overBudget))
        expect(spent).toBeLessThanOrEqual(leftUsd + 0.001)
        // Anything marked as not fitting really is more than what was left for it.
        for (const pick of kit.filter((p) => p.overBudget)) {
          expect(pick.item!.priceUsd).toBeGreaterThan(leftUsd - spent)
        }
      }
    }
  })

  it('marks everything as not fitting when the jacket uses the whole budget', () => {
    const kit = fitKitToBudget(coldSnowyDay, 'men', 0)
    expect(kit.every((pick) => pick.overBudget)).toBe(true)
  })

  it('keeps the rated gear when the budget is roomy, so cheaper gear is only a fallback', () => {
    const roomy = fitKitToBudget(coldSnowyDay, 'men', 10_000)
    expect(idsOf(roomy)).toEqual(idsOf(chooseKit(coldSnowyDay, 'men')))
  })

  it('picks the cheapest hat on a dry day', () => {
    expect(chooseKit({ feelsLikeF: 20, precipitation: 'none' }, 'both')[1].item?.id).toBe(
      'carhartt-a18-watch-cap-beanie', // $19.99
    )
  })

  it('adds up the kit, in either unit', () => {
    const kit = chooseKit(coldSnowyDay, 'both')
    expect(kitCostUsd(kit)).toBeCloseTo(199.95 + 54.95 + 109.95 + 26.95)
    expect(chooseKit({ ...coldSnowyDay, unit: 'C' }, 'both')[0].reason).toBe(
      'Warm to -18°C, enough for -9°C.',
    )
  })

  it('fits an item that costs exactly what is left, but not one cent more', () => {
    const fullKit = chooseKit(coldSnowyDay, 'men')
    const exactUsd = kitCostUsd(fullKit)
    expect(fitKitToBudget(coldSnowyDay, 'men', exactUsd).some((pick) => pick.overBudget)).toBe(
      false,
    )
    const oneCentShort = Math.round((exactUsd - 0.01) * 100) / 100
    const kit = fitKitToBudget(coldSnowyDay, 'men', oneCentShort)
    expect(kitCostUsd(kit.filter((pick) => !pick.overBudget))).toBeLessThanOrEqual(oneCentShort)
  })
})
