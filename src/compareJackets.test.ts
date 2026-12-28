import { describe, expect, it } from 'vitest'
import {
  comparisonHighlights,
  comparisonLink,
  idsFromShareHash,
  jacketsForFit,
  jacketsMatchingSearch,
  jacketsWarmEnoughFor,
  jacketsWithinBudget,
} from './compareJackets'
import { JACKETS, checkedMonths, formatUsd, priceAge, warmthBand } from './jackets'

function jacket(id: string) {
  const found = JACKETS.find((j) => j.id === id)
  if (!found) throw new Error(`No jacket with id ${id}`)
  return found
}

describe('jacketsWithinBudget', () => {
  it('hides every jacket over the budget and lists the rest cheapest first', () => {
    const shown = jacketsWithinBudget(JACKETS, 200)
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((j) => j.priceUsd <= 200)).toBe(true)
    const prices = shown.map((j) => j.priceUsd)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
    expect(shown.length).toBe(JACKETS.filter((j) => j.priceUsd <= 200).length)
  })

  it('returns nothing when the budget is below every price', () => {
    expect(jacketsWithinBudget(JACKETS, 10)).toEqual([])
  })
})

describe('jacketsForFit', () => {
  it("shows only the chosen fit, or every jacket for 'both'", () => {
    expect(jacketsForFit(JACKETS, 'both')).toHaveLength(JACKETS.length)
    const womens = jacketsForFit(JACKETS, 'women')
    expect(womens.length).toBeGreaterThan(0)
    expect(womens.every((j) => j.fit === 'women')).toBe(true)
    expect(womens.length + jacketsForFit(JACKETS, 'men').length).toBe(JACKETS.length)
  })
})

describe('jacketsMatchingSearch', () => {
  it('matches every word of the search in any order, ignoring case', () => {
    const found = jacketsMatchingSearch(JACKETS, 'PARKA north')
    expect(found.length).toBeGreaterThan(0)
    found.forEach((j) => {
      expect(j.brand).toBe('The North Face')
      expect(j.model.toLowerCase()).toContain('parka')
    })
  })

  it('can search by fit, and matches everything when empty', () => {
    expect(jacketsMatchingSearch(JACKETS, "women's").every((j) => j.fit === 'women')).toBe(true)
    expect(jacketsMatchingSearch(JACKETS, '   ')).toHaveLength(JACKETS.length)
  })
})

describe('jacketsMatchingSearch, forgiving spelling (2026-11-17)', () => {
  const names = (search: string) => jacketsMatchingSearch(JACKETS, search).map((j) => j.id)

  it('finds a jacket from any capitalisation or the start of a word', () => {
    expect(names('Metropolis')).toEqual(['the-north-face-metropolis-parka-women'])
    expect(names('metro')).toEqual(['the-north-face-metropolis-parka-women'])
    expect(names('  METROPOLIS  ')).toEqual(['the-north-face-metropolis-parka-women'])
  })

  it('ignores apostrophes and hyphens, but "mens" never finds women\'s jackets', () => {
    const mens = jacketsMatchingSearch(JACKETS, 'mens parka')
    expect(mens.length).toBeGreaterThan(0)
    expect(mens.every((j) => j.fit === 'men')).toBe(true)
    expect(jacketsMatchingSearch(JACKETS, "men's parka")).toEqual(mens)
    expect(names('tres 3 in 1')).toEqual(names('Tres 3-in-1'))
    expect(names('ll bean baxter')).toEqual(['l-l-bean-baxter-state-parka-men'])
  })
})

describe('jacketsWarmEnoughFor', () => {
  it('keeps only jackets rated at or below the temperature, or all for null', () => {
    const warm = jacketsWarmEnoughFor(JACKETS, 10)
    expect(warm.length).toBeGreaterThan(0)
    expect(warm.every((j) => j.ratedToF <= 10)).toBe(true)
    expect(jacketsWarmEnoughFor(JACKETS, null)).toHaveLength(JACKETS.length)
  })
})

describe('comparisonHighlights', () => {
  it('marks the warmest and the cheapest of the compared jackets', () => {
    const compared = [
      jacket('uniqlo-seamless-down-parka-men'),
      jacket('the-north-face-mcmurdo-parka-men'),
    ]
    expect(comparisonHighlights(compared)).toEqual({
      warmestIds: ['the-north-face-mcmurdo-parka-men'],
      cheapestIds: ['uniqlo-seamless-down-parka-men'],
      bestValueIds: ['uniqlo-seamless-down-parka-men'],
    })
  })

  it('calls jackets within 10°F tied for warmest when an estimate is involved', () => {
    const base = JACKETS[0]
    const withWarmth = (id: string, ratedToF: number, warmthSource: 'brand' | 'estimate') => ({
      ...base,
      id,
      ratedToF,
      warmthSource,
    })
    // 5°F apart and estimated: the data can't tell them apart.
    expect(
      comparisonHighlights([withWarmth('a', 0, 'estimate'), withWarmth('b', 5, 'estimate')])
        .warmestIds,
    ).toEqual(['a', 'b'])
    // 15°F apart: a real difference, so one winner.
    expect(
      comparisonHighlights([withWarmth('a', 0, 'estimate'), withWarmth('b', 15, 'estimate')])
        .warmestIds,
    ).toEqual(['a'])
    // Both brand ratings: trust the numbers, so one winner even when close.
    expect(
      comparisonHighlights([withWarmth('a', 0, 'brand'), withWarmth('b', 5, 'brand')]).warmestIds,
    ).toEqual(['a'])
  })

  it('has nothing to highlight when no jackets are compared', () => {
    expect(comparisonHighlights([])).toEqual({ warmestIds: [], cheapestIds: [], bestValueIds: [] })
  })
})

describe('checkedMonths', () => {
  it('names the months the data was checked, from the items themselves', () => {
    expect(checkedMonths(['2026-10-14', '2026-10-29'])).toBe('October 2026')
    expect(checkedMonths(['2026-11-08', '2026-10-29'])).toBe('October and November 2026')
    expect(checkedMonths(['2026-12-01', '2027-01-05'])).toBe('December 2026 and January 2027')
  })
})

describe('formatUsd', () => {
  it('adds a comma to prices in the thousands', () => {
    expect(formatUsd(60)).toBe('$60')
    expect(formatUsd(1950)).toBe('$1,950')
    // Totals of prices with cents can end in a zero, e.g. $54.90.
    expect(formatUsd(54.9)).toBe('$54.90')
    expect(formatUsd(434.85)).toBe('$434.85')
  })
})

describe('warmthBand', () => {
  it('groups jackets by the weather they are made for', () => {
    const rated = (ratedToF: number) => ({ ...JACKETS[0], ratedToF })
    expect(warmthBand(rated(40))).toBe('mild')
    expect(warmthBand(rated(25))).toBe('mild')
    expect(warmthBand(rated(10))).toBe('cold')
    expect(warmthBand(rated(0))).toBe('very-cold')
    expect(warmthBand(rated(-10))).toBe('extreme')
  })
})

describe('JACKETS data', () => {
  it('has unique ids, both fits, and checked prices across all three budget ranges', () => {
    expect(JACKETS.some((j) => j.fit === 'men')).toBe(true)
    expect(JACKETS.some((j) => j.fit === 'women')).toBe(true)
    expect(new Set(JACKETS.map((j) => j.id)).size).toBe(JACKETS.length)
    expect(JACKETS.some((j) => j.priceUsd < 100)).toBe(true)
    expect(JACKETS.some((j) => j.priceUsd >= 100 && j.priceUsd <= 250)).toBe(true)
    expect(JACKETS.some((j) => j.priceUsd > 250)).toBe(true)
    expect(JACKETS.every((j) => j.sourceUrl.startsWith('https://'))).toBe(true)
  })

  it('has plausible numbers for every jacket, so a typo shows up here', () => {
    for (const j of JACKETS) {
      const label = `${j.brand} ${j.model} (${j.fit})`
      expect(j.priceUsd, label).toBeGreaterThan(0)
      expect(j.priceUsd, label).toBeLessThan(5000)
      expect(j.ratedToF, label).toBeGreaterThanOrEqual(-60)
      expect(j.ratedToF, label).toBeLessThanOrEqual(50)
      if (j.fillPower !== null) {
        expect(j.insulation, label).toBe('down')
        expect(j.fillPower, label).toBeGreaterThanOrEqual(400)
        expect(j.fillPower, label).toBeLessThanOrEqual(1000)
      }
      expect(j.styles.length, label).toBeGreaterThan(0)
      expect(j.checkedOn, label).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('covers the choices Champaign shoppers need: waterproof on a budget, and long coats', () => {
    const waterproofUnder400 = JACKETS.filter((j) => j.water === 'waterproof' && j.priceUsd < 400)
    expect(waterproofUnder400.some((j) => j.fit === 'men')).toBe(true)
    expect(waterproofUnder400.some((j) => j.fit === 'women')).toBe(true)
    expect(JACKETS.some((j) => j.length === 'knee')).toBe(true)
  })
})

describe('shared comparison links', () => {
  const ids = [JACKETS[0].id, JACKETS[5].id]

  it('round-trips the compared jackets through a link', () => {
    const link = comparisonLink(ids, 'http://localhost:5173/')
    expect(link).toBe(`http://localhost:5173/#compare=${ids.join(',')}`)
    expect(idsFromShareHash(new URL(link).hash)).toEqual(ids)
  })

  it('ignores unknown or repeated jackets and other links', () => {
    expect(idsFromShareHash(`#compare=${ids[0]},nope,${ids[0]}`)).toEqual([ids[0]])
    expect(idsFromShareHash('#compare=nope')).toBeNull()
    expect(idsFromShareHash('#somewhere-else')).toBeNull()
    expect(idsFromShareHash('')).toBeNull()
  })

  it('ignores a broken % code in an edited link instead of crashing', () => {
    expect(() => idsFromShareHash('#compare=%')).not.toThrow()
    expect(idsFromShareHash('#compare=%')).toBeNull()
    expect(idsFromShareHash(`#compare=%E0%A4%A,${ids[0]}`)).toEqual([ids[0]])
  })

  it('opens at most three jackets', () => {
    const many = JACKETS.slice(0, 5).map((j) => j.id)
    expect(idsFromShareHash(`#compare=${many.join(',')}`)).toHaveLength(3)
  })

  it('counts under 10°F apart as tied, but a full 10°F estimate step as warmer', () => {
    const withWarmth = (id: string, ratedToF: number) => ({
      ...JACKETS[0],
      id,
      ratedToF,
      warmthSource: 'estimate' as const,
    })
    expect(comparisonHighlights([withWarmth('a', 0), withWarmth('b', 9)]).warmestIds).toEqual([
      'a',
      'b',
    ])
    expect(comparisonHighlights([withWarmth('a', 0), withWarmth('b', 10)]).warmestIds).toEqual([
      'a',
    ])
  })

  it('searches typed symbols as plain text instead of crashing', () => {
    expect(jacketsMatchingSearch(JACKETS, '(*[')).toEqual([])
    expect(jacketsMatchingSearch(JACKETS, '   ')).toHaveLength(JACKETS.length)
  })
})

describe('priceAge', () => {
  const today = new Date('2026-11-16T09:00:00')

  it('says when a price was checked', () => {
    expect(priceAge('2026-11-16', today)).toEqual({ label: 'checked Nov 16', stale: false })
  })

  it('says a price may have changed once it is more than 30 days old', () => {
    expect(priceAge('2026-10-17', today).stale).toBe(false) // 30 days
    expect(priceAge('2026-10-14', today)).toEqual({ label: 'checked Oct 14', stale: true })
  })
})
