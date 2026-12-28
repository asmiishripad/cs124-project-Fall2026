import { describe, expect, it } from 'vitest'
import type { Jacket, WaterProtection } from './jackets'
import {
  cheapestFitIgnoringBudget,
  rankJackets,
  suggestJacket,
  type Conditions,
} from './suggestJacket'

function sampleJacket(
  model: string,
  priceUsd: number,
  ratedToF: number,
  water: WaterProtection,
): Jacket {
  return {
    id: model,
    brand: 'Sample',
    fit: 'men',
    model,
    priceUsd,
    ratedToF,
    warmthSource: 'brand',
    insulation: 'down',
    fillPower: null,
    water,
    length: 'hip',
    styles: ['casual'],
    sourceUrl: 'https://example.com',
    checkedOn: '2026-10-14',
  }
}

/** Made-up jackets, so these tests check the logic rather than the real data. */
const SAMPLE_JACKETS: Jacket[] = [
  sampleJacket('Rain Shell', 60, 35, 'waterproof'),
  sampleJacket('Light Puffer', 85, 20, 'none'),
  sampleJacket('Midweight Parka', 140, -10, 'waterproof'),
  sampleJacket('Down Puffer', 190, -15, 'none'),
  sampleJacket('Expedition Parka', 320, -30, 'waterproof'),
]

const mildDryDay: Conditions = {
  feelsLikeF: 40,
  walkMinutes: 5,
  budgetUsd: null,
  precipitation: 'none',
}

describe('suggestJacket', () => {
  it('meets the Milestone 1 finish line: 5°F, 20-minute walk, $150, snow', () => {
    const suggestion = suggestJacket(SAMPLE_JACKETS, {
      feelsLikeF: 5,
      walkMinutes: 20,
      budgetUsd: 150,
      precipitation: 'snow',
    })
    expect(suggestion.kind).toBe('match')
    if (suggestion.kind !== 'match') return
    expect(suggestion.jacket.water).toBe('waterproof')
    expect(suggestion.jacket.priceUsd).toBeLessThanOrEqual(150)
    expect(suggestion.jacket.ratedToF).toBeLessThanOrEqual(5)
    expect(suggestion.reason).toContain('5°F')
  })

  it('picks a light jacket on a mild day and a warm one on a cold day', () => {
    const mild = suggestJacket(SAMPLE_JACKETS, mildDryDay)
    const cold = suggestJacket(SAMPLE_JACKETS, { ...mildDryDay, feelsLikeF: -5 })
    expect(mild.kind === 'match' && mild.jacket.model).toBe('Rain Shell')
    expect(cold.kind === 'match' && cold.jacket.ratedToF).toBeLessThanOrEqual(-5)
  })

  it('needs a warmer jacket for a longer walk', () => {
    const shortWalk = suggestJacket(SAMPLE_JACKETS, { ...mildDryDay, feelsLikeF: 25 })
    const longWalk = suggestJacket(SAMPLE_JACKETS, {
      ...mildDryDay,
      feelsLikeF: 25,
      walkMinutes: 30,
    })
    expect(shortWalk.kind === 'match' && shortWalk.jacket.model).toBe('Light Puffer')
    expect(longWalk.kind === 'match' && longWalk.jacket.ratedToF).toBeLessThanOrEqual(15)
  })

  it('needs even more warmth for a walk over half an hour', () => {
    const crisp = { ...mildDryDay, feelsLikeF: 30 }
    const halfHour = suggestJacket(SAMPLE_JACKETS, { ...crisp, walkMinutes: 30 })
    const longWalk = suggestJacket(SAMPLE_JACKETS, { ...crisp, walkMinutes: 45 })
    expect(halfHour.kind === 'match' && halfHour.jacket.model).toBe('Light Puffer')
    expect(longWalk.kind === 'match' && longWalk.jacket.ratedToF).toBeLessThanOrEqual(15)
    expect(longWalk.kind === 'match' && longWalk.jacket.model).not.toBe('Light Puffer')
  })

  it('only picks waterproof jackets in rain or snow', () => {
    const suggestion = suggestJacket(SAMPLE_JACKETS, {
      ...mildDryDay,
      feelsLikeF: -5,
      precipitation: 'snow',
    })
    expect(suggestion.kind).toBe('match')
    expect(suggestion.kind === 'match' && suggestion.jacket.water).toBe('waterproof')
  })

  it('never suggests a jacket over budget as a match', () => {
    const suggestion = suggestJacket(SAMPLE_JACKETS, {
      ...mildDryDay,
      feelsLikeF: -20,
      budgetUsd: 200,
    })
    expect(suggestion.kind).not.toBe('match')
  })

  it('says clearly when nothing fits and names the closest option', () => {
    const suggestion = suggestJacket(SAMPLE_JACKETS, {
      feelsLikeF: 5,
      walkMinutes: 20,
      budgetUsd: 100,
      precipitation: 'snow',
    })
    expect(suggestion.kind).toBe('closest')
    if (suggestion.kind !== 'closest') return
    expect(suggestion.jacket.priceUsd).toBeLessThanOrEqual(100)
    expect(suggestion.reason).toMatch(/^Nothing under \$100 handles 5°F in the snow\./)
    expect(suggestion.reason).toContain(suggestion.jacket.model)
  })

  it('points to the cheapest jacket that would work when nothing is in budget', () => {
    const suggestion = suggestJacket(SAMPLE_JACKETS, {
      feelsLikeF: 5,
      walkMinutes: 20,
      budgetUsd: 50,
      precipitation: 'snow',
    })
    expect(suggestion.kind).toBe('closest')
    expect(suggestion.kind === 'closest' && suggestion.jacket.model).toBe('Midweight Parka')
  })

  it('accepts water-resistant jackets in snow but not in rain', () => {
    const jackets = [sampleJacket('Resistant Puffer', 100, 0, 'water-resistant')]
    const cold = { ...mildDryDay, feelsLikeF: 10 }
    expect(suggestJacket(jackets, { ...cold, precipitation: 'snow' }).kind).toBe('match')
    expect(suggestJacket(jackets, { ...cold, precipitation: 'rain' }).kind).toBe('closest')
  })

  it('handles an empty list of jackets', () => {
    expect(suggestJacket([], mildDryDay).kind).toBe('empty')
  })
})

describe('rankJackets', () => {
  const snowyWalk: Conditions = {
    feelsLikeF: 5,
    walkMinutes: 20,
    budgetUsd: 500,
    precipitation: 'snow',
  }

  it('returns up to three jackets that fit, best value first', () => {
    const picks = rankJackets(SAMPLE_JACKETS, { ...snowyWalk, precipitation: 'none' }, 'any')
    expect(picks.map((pick) => pick.jacket.model)).toEqual([
      'Midweight Parka',
      'Down Puffer',
      'Expedition Parka',
    ])
    expect(picks[0].isBestValue).toBe(true)
    expect(picks[0].reason).toContain('most warmth for the money')
  })

  it("doesn't call one pick the warmest when close estimates can't be told apart", () => {
    const estimate = (model: string, priceUsd: number, ratedToF: number): Jacket => ({
      ...sampleJacket(model, priceUsd, ratedToF, 'waterproof'),
      warmthSource: 'estimate',
    })
    const cold: Conditions = {
      feelsLikeF: 30,
      walkMinutes: 10,
      budgetUsd: null,
      precipitation: 'none',
    }
    // 0°F, 5°F, and 8°F estimates: within ±10°F of each other, so no single warmest.
    const close = rankJackets(
      [estimate('A', 300, 0), estimate('B', 200, 5), estimate('C', 250, 8)],
      cold,
      'any',
    )
    expect(close.some((pick) => pick.whyItFits.startsWith('Warmest of these'))).toBe(false)
    // 0°F against 20°F and 25°F: a real difference, so the warmest is named.
    const apart = rankJackets(
      [estimate('A', 300, 0), estimate('B', 200, 20), estimate('C', 250, 25)],
      cold,
      'any',
    )
    expect(apart.find((pick) => pick.jacket.id === 'A')?.whyItFits).toMatch(/^Warmest of these/)
  })

  it('says in a few words why each pick fits your weather, walk, and budget', () => {
    const picks = rankJackets(SAMPLE_JACKETS, snowyWalk, 'any')
    for (const pick of picks) {
      const spare = (snowyWalk.budgetUsd ?? 0) - pick.jacket.priceUsd
      expect(pick.whyItFits).toMatch(/handles your 5°F, 20-minute walk · keeps snow out · /i)
      expect(pick.whyItFits).toMatch(spare > 0 ? /left for the kit$/ : /uses your whole budget$/)
    }
    // What sets each apart comes first, so the three lines aren't all the same.
    const cheapest = picks.reduce((a, b) => (b.jacket.priceUsd < a.jacket.priceUsd ? b : a))
    expect(cheapest.whyItFits).toMatch(/^Cheapest of these · /)
    expect(new Set(picks.map((pick) => pick.whyItFits)).size).toBe(picks.length)
  })

  it('needs a warmer jacket for someone who runs cold', () => {
    const conditions: Conditions = { ...snowyWalk, feelsLikeF: 30, precipitation: 'none' }
    const usual = rankJackets(SAMPLE_JACKETS, conditions, 'any').map((p) => p.jacket.model)
    const runsCold = rankJackets(SAMPLE_JACKETS, { ...conditions, runsCold: true }, 'any')
    expect(usual).toContain('Light Puffer')
    expect(runsCold.map((p) => p.jacket.model)).not.toContain('Light Puffer')
    expect(runsCold[0].reason).toContain('you get cold easily')
  })

  it('puts jackets in the chosen style first', () => {
    const sporty: Jacket = {
      ...sampleJacket('Sporty Parka', 400, -20, 'waterproof'),
      styles: ['sporty'],
    }
    const picks = rankJackets([...SAMPLE_JACKETS, sporty], snowyWalk, 'sporty')
    expect(picks[0].jacket.model).toBe('Sporty Parka')
    expect(picks[0].matchesStyle).toBe(true)
  })

  it('lists the same jacket only once when both fits match', () => {
    const mens = SAMPLE_JACKETS[2]
    const womens: Jacket = { ...mens, id: `${mens.id}-women`, fit: 'women' }
    const picks = rankJackets([mens, womens], snowyWalk, 'any')
    expect(picks).toHaveLength(1)
  })

  it('returns nothing when no jacket fits', () => {
    expect(rankJackets(SAMPLE_JACKETS, { ...snowyWalk, budgetUsd: 50 }, 'any')).toEqual([])
  })
})

describe('cheapestFitIgnoringBudget', () => {
  const snowyWalk: Conditions = {
    feelsLikeF: 5,
    walkMinutes: 20,
    budgetUsd: 50,
    precipitation: 'snow',
  }

  it('finds the cheapest jacket that would fit with a bigger budget', () => {
    expect(cheapestFitIgnoringBudget(SAMPLE_JACKETS, snowyWalk)?.model).toBe('Midweight Parka')
  })

  it('returns null when nothing fits at any price', () => {
    expect(cheapestFitIgnoringBudget(SAMPLE_JACKETS, { ...snowyWalk, feelsLikeF: -40 })).toBeNull()
  })
})
