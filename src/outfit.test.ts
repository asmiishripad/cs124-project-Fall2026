import { describe, expect, it } from 'vitest'
import { chooseOutfit, outfitSummary, type OutfitConditions } from './outfit'
import { ownedAccessory, ownedJacketOfMyOwn, ownedLayer, type OwnedItem } from './wardrobe'

const puffer = ownedJacketOfMyOwn('Puffer', 'medium', 'water-resistant')! // warm to 20°F
const parka = ownedJacketOfMyOwn('Parka', 'parka', 'waterproof')! // warm to -15°F
const shell = ownedJacketOfMyOwn('Rain shell', 'light', 'waterproof')! // warm to 40°F
const fleece = ownedLayer('fleece') // +10°F
const base = ownedLayer('base') // +5°F
const hat = ownedAccessory('hat')
const gloves = ownedAccessory('gloves')
const mittens = ownedAccessory('mittens')
const scarf = ownedAccessory('scarf')
const boots = ownedAccessory('waterproof-boots')
const umbrella = ownedAccessory('umbrella')

const fullWardrobe: OwnedItem[] = [
  puffer,
  parka,
  shell,
  fleece,
  base,
  hat,
  gloves,
  mittens,
  scarf,
  boots,
  umbrella,
]

function dry(feelsLikeF: number, walkMinutes = 15): OutfitConditions {
  return { feelsLikeF, walkMinutes, precipitation: 'none' }
}

function names(wardrobe: OwnedItem[], conditions: OutfitConditions) {
  return chooseOutfit(wardrobe, conditions).picks.map((pick) => pick.item.name)
}

describe('chooseOutfit', () => {
  it('at 40°F, picks the lightest jacket that is warm enough and nothing else', () => {
    expect(names(fullWardrobe, dry(40))).toEqual(['Puffer'])
  })

  it('at 15°F, picks the parka, hat, mittens, and scarf', () => {
    expect(names(fullWardrobe, dry(15))).toEqual([
      'Parka',
      'Hat',
      'Mittens',
      'Scarf or neck gaiter',
    ])
  })

  it('at -5°F on a 20-minute walk, still finds the parka warm enough', () => {
    const outfit = chooseOutfit(fullWardrobe, dry(-5, 20))
    expect(outfit.picks[0].item.name).toBe('Parka')
    expect(outfit.tooCold).toBe(false)
  })

  it('adds layers under the jacket when no jacket is warm enough alone', () => {
    expect(names([parka, fleece, base], dry(-20, 20))).toEqual([
      'Parka',
      'Fleece',
      'Thermal base layer',
    ])
  })

  it('says so when even every layer is not warm enough', () => {
    const outfit = chooseOutfit([puffer, fleece, base], dry(-20, 20))
    expect(outfit.tooCold).toBe(true)
    expect(outfit.notes.join(' ')).toMatch(/too cold/)
  })

  it('in rain, prefers a waterproof jacket and adds waterproof boots and the umbrella', () => {
    const rain: OutfitConditions = { feelsLikeF: 45, walkMinutes: 10, precipitation: 'rain' }
    expect(names(fullWardrobe, rain)).toEqual(['Rain shell', 'Waterproof boots', 'Umbrella'])
  })

  it('in rain with no waterproof jacket, warns and brings the umbrella', () => {
    const rain: OutfitConditions = { feelsLikeF: 45, walkMinutes: 10, precipitation: 'rain' }
    const outfit = chooseOutfit([puffer, umbrella], rain)
    expect(outfit.picks.map((pick) => pick.item.name)).toEqual(['Puffer', 'Umbrella'])
    expect(outfit.notes).toContain('None of your jackets keep out rain well.')
    expect(outfit.missing).toContain('waterproof boots')
  })

  it('with an empty wardrobe, lists what would help instead of suggesting nothing', () => {
    const outfit = chooseOutfit([], dry(10))
    expect(outfit.picks).toEqual([])
    expect(outfit.missing).toEqual(['a jacket', 'a hat', 'gloves', 'a scarf or neck gaiter'])
    expect(outfit.tooCold).toBe(true)
  })

  it('says when the only jacket you own is much warmer than you need', () => {
    const outfit = chooseOutfit([parka], dry(50))
    expect(outfit.picks[0].item.name).toBe('Parka')
    expect(outfit.notes.join(' ')).toMatch(/warmer than you need/)
    expect(chooseOutfit(fullWardrobe, dry(50)).notes.join(' ')).not.toMatch(/warmer than you need/)
  })

  it('in rain brings the umbrella you own, even with a waterproof jacket', () => {
    const rain: OutfitConditions = { feelsLikeF: 38, walkMinutes: 15, precipitation: 'rain' }
    const outfit = chooseOutfit([shell, fleece, umbrella], rain)
    expect(outfit.picks.map((pick) => pick.item.name)).toEqual(['Rain shell', 'Fleece', 'Umbrella'])
    expect(
      chooseOutfit([shell, umbrella], dry(38)).picks.map((pick) => pick.item.name),
    ).not.toContain('Umbrella')
  })

  it('in rain with no waterproof jacket or umbrella, says what would help', () => {
    const rain: OutfitConditions = { feelsLikeF: 45, walkMinutes: 10, precipitation: 'rain' }
    expect(chooseOutfit([puffer], rain).missing).toContain('a rain jacket or umbrella')
    expect(chooseOutfit([shell], rain).missing).not.toContain('a rain jacket or umbrella')
  })

  it('on a mild day, says no winter jacket is needed', () => {
    const outfit = chooseOutfit(fullWardrobe, dry(60))
    expect(outfit.picks).toEqual([])
    expect(outfit.notes[0]).toMatch(/don't need a winter jacket/)
  })

  it('warns when it will be much colder later today', () => {
    const outfit = chooseOutfit(fullWardrobe, {
      ...dry(40),
      later: { feelsLikeF: 20, whenLabel: '6 PM' },
    })
    expect(outfit.notes.join(' ')).toMatch(
      /It will feel like 20°F by 6 PM\. Take your hat and gloves/,
    )
  })

  it('sums up the outfit in one line', () => {
    expect(outfitSummary(chooseOutfit(fullWardrobe, dry(15)))).toBe(
      'Parka + Hat + Mittens + Scarf or neck gaiter',
    )
  })

  it('dresses someone who gets cold easily warmer, and someone who runs warm lighter', () => {
    const jacketFor = (coldTolerance: 'warm' | 'average' | 'cold') =>
      chooseOutfit(fullWardrobe, { ...dry(25), coldTolerance }).picks[0]
    expect(jacketFor('average').item.name).toBe('Puffer')
    expect(jacketFor('cold').item.name).toBe('Parka')
    expect(jacketFor('cold').reason).toMatch(/you get cold easily/)
    expect(names(fullWardrobe, { ...dry(5), coldTolerance: 'warm' })[0]).toBe('Parka')
    expect(names(fullWardrobe, { ...dry(30), coldTolerance: 'warm' })).toEqual(['Puffer'])
  })

  it('writes its reasons in °C when asked, without changing what it picks', () => {
    const inF = chooseOutfit([puffer, fleece], dry(10))
    const inC = chooseOutfit([puffer, fleece], { ...dry(10), unit: 'C' })
    expect(inC.picks.map((pick) => pick.item.name)).toEqual(inF.picks.map((p) => p.item.name))
    expect(inC.picks[0].reason).toBe('Warm to about -7°C; it feels like -12°C on a 15-minute walk.')
    expect(inC.picks[1].reason).toBe('Adds about 6°C of warmth under your jacket.')
  })

  it('adds hat and gloves sooner for someone who gets cold easily', () => {
    expect(names(fullWardrobe, { ...dry(38), coldTolerance: 'cold' })).toContain('Hat')
    expect(names(fullWardrobe, dry(38))).not.toContain('Hat')
  })

  describe('exact edges of each rule', () => {
    const notes = (feelsLikeF: number) => chooseOutfit(fullWardrobe, dry(feelsLikeF)).notes
    const has = (feelsLikeF: number, name: string, extra: Partial<OutfitConditions> = {}) =>
      names(fullWardrobe, { ...dry(feelsLikeF), ...extra }).includes(name)

    it('needs no winter jacket from exactly 55°F, but does just below', () => {
      expect(notes(55).join(' ')).toMatch(/don't need a winter jacket/)
      expect(notes(54.9).join(' ')).not.toMatch(/don't need a winter jacket/)
    })

    it('adds a hat and gloves from exactly 32°F, not at 33°F', () => {
      expect(has(32, 'Hat') && has(32, 'Gloves')).toBe(true)
      expect(has(33, 'Hat') || has(33, 'Gloves')).toBe(false)
    })

    it('switches to mittens and a scarf at exactly 15°F, not at 16°F', () => {
      expect(has(15, 'Mittens') && has(15, scarf.name)).toBe(true)
      expect(has(16, 'Gloves')).toBe(true)
      expect(has(16, 'Mittens') || has(16, scarf.name)).toBe(false)
    })

    it('moves every edge 10°F warmer for someone who gets cold easily', () => {
      expect(has(25, scarf.name, { coldTolerance: 'cold' })).toBe(true)
      expect(has(26, scarf.name, { coldTolerance: 'cold' })).toBe(false)
      expect(has(42, 'Hat', { coldTolerance: 'cold' })).toBe(true)
    })
  })

  describe('fixed in the full review (2026-11-10)', () => {
    it("doesn't blame a jacket for the umbrella on a mild rainy day, when no jacket is picked", () => {
      const rainy60 = { feelsLikeF: 60, walkMinutes: 15, precipitation: 'rain' } as const
      const withUmbrella = chooseOutfit(fullWardrobe, rainy60)
      const umbrellaPick = withUmbrella.picks.find((pick) => pick.item === umbrella)
      expect(umbrellaPick?.reason).not.toMatch(/jacket/)
      expect(chooseOutfit([hat], rainy60).missing).toContain('a rain jacket or umbrella')
    })

    it('says to bring the hat and gloves later for someone who gets cold easily, as the rules do now', () => {
      // 40°F later feels like 30°F to someone who gets cold easily: hat-and-gloves weather.
      const outfit = chooseOutfit([puffer], {
        ...dry(50),
        coldTolerance: 'cold',
        later: { feelsLikeF: 40, whenLabel: '5 PM' },
      })
      expect(outfit.notes.join(' ')).toMatch(/Take your hat and gloves/)
    })
  })
})
