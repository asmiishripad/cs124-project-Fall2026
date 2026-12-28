import { describe, expect, it } from 'vitest'
import { JACKETS } from './jackets'
import {
  MAX_NAME_LENGTH,
  clothesFromHash,
  clothesLink,
  isWardrobe,
  ownedAccessory,
  ownedJacketFromCatalog,
  ownedJacketOfMyOwn,
  ownedLayer,
  starterWardrobe,
  withCurrentCatalogData,
  type OwnedItem,
} from './wardrobe'

describe('wardrobe items', () => {
  it("copies warmth and water protection from the app's jacket", () => {
    const parka = JACKETS.find((j) => j.id === 'the-north-face-mcmurdo-parka-men')!
    const owned = ownedJacketFromCatalog(parka)
    expect(owned).toMatchObject({
      kind: 'jacket',
      name: "The North Face Men's McMurdo Parka",
      ratedToF: parka.ratedToF,
      water: 'waterproof',
      catalogId: parka.id,
    })
  })

  it('turns a typed-in jacket into a warmth rating from its level', () => {
    expect(ownedJacketOfMyOwn('  Black puffer ', 'medium', 'none')).toMatchObject({
      name: 'Black puffer',
      ratedToF: 20,
      water: 'none',
      catalogId: null,
    })
    expect(ownedJacketOfMyOwn('Parka', 'parka', 'waterproof')?.ratedToF).toBe(-15)
  })

  it('refuses a typed-in jacket with no name, and shortens very long names', () => {
    expect(ownedJacketOfMyOwn('   ', 'light', 'none')).toBeNull()
    const long = ownedJacketOfMyOwn('x'.repeat(100), 'light', 'none')
    expect(long?.name).toHaveLength(MAX_NAME_LENGTH)
  })

  it('accepts a name of exactly the limit and never cuts an emoji in half', () => {
    expect(ownedJacketOfMyOwn('x'.repeat(MAX_NAME_LENGTH), 'light', 'none')?.name).toHaveLength(
      MAX_NAME_LENGTH,
    )
    const name = ownedJacketOfMyOwn(`${'x'.repeat(MAX_NAME_LENGTH - 1)}🧥🧥`, 'light', 'none')!.name
    expect(name).toBe(`${'x'.repeat(MAX_NAME_LENGTH - 1)}🧥`)
  })

  it('keeps typed names as plain text, even ones that look like code', () => {
    expect(ownedJacketOfMyOwn('<script>alert(1)</script>', 'light', 'none')?.name).toBe(
      '<script>alert(1)</script>',
    )
  })

  it('gives every item its own id, even two of the same thing', () => {
    expect(ownedAccessory('gloves').id).not.toBe(ownedAccessory('gloves').id)
  })
})

describe('isWardrobe', () => {
  it('accepts a real wardrobe, including the starter set', () => {
    expect(isWardrobe([])).toBe(true)
    expect(isWardrobe(starterWardrobe())).toBe(true)
    expect(isWardrobe([ownedLayer('fleece'), ownedAccessory('umbrella')])).toBe(true)
  })

  it('rejects a broken or outdated save instead of crashing later', () => {
    const jacket = ownedJacketOfMyOwn('Puffer', 'medium', 'none')!
    expect(isWardrobe(null)).toBe(false)
    expect(isWardrobe([{ ...jacket, water: 'very wet' }])).toBe(false)
    expect(isWardrobe([{ ...jacket, catalogId: 'a-jacket-we-removed' }])).toBe(false)
    expect(isWardrobe([{ ...jacket, kind: 'spaceship' }])).toBe(false)
    expect(isWardrobe([{ ...ownedLayer('base'), layerType: 'armor' }])).toBe(false)
  })
})

describe('clothes links', () => {
  it('carries clothes through a link and back', () => {
    const items = [...starterWardrobe(), ownedAccessory('umbrella')]
    const link = clothesLink(items, 'http://localhost:5173/')
    expect(link).toMatch(/^http:\/\/localhost:5173\/#clothes=[\w-]+$/)
    expect(clothesFromHash(link.slice(link.indexOf('#')))).toEqual(items)
  })

  it('ignores links that are broken, edited, or not clothes links', () => {
    expect(clothesFromHash('#compare=abc')).toBeNull()
    expect(clothesFromHash('#clothes=not-base64!!')).toBeNull()
    const notClothes = btoa(JSON.stringify([{ kind: 'spaceship' }]))
    expect(clothesFromHash(`#clothes=${notClothes}`)).toBeNull()
  })

  /** A clothes link carrying exactly this data, as an edited or made-up link would. */
  function linkCarrying(data: unknown): string {
    const link = clothesLink(data as OwnedItem[], 'http://localhost/')
    return link.slice(link.indexOf('#'))
  }

  it('rejects items that look right but break the rules for saved clothes', () => {
    const jacket = starterWardrobe().find((item) => item.kind === 'jacket')!
    // A jacket that claims to come from the app's list, but with an id that isn't in it.
    expect(clothesFromHash(linkCarrying([{ ...jacket, catalogId: 'made-up-jacket' }]))).toBeNull()
    // A warmth that isn't a number, an unknown layer, and an empty name.
    expect(clothesFromHash(linkCarrying([{ ...jacket, ratedToF: 'very warm' }]))).toBeNull()
    expect(
      clothesFromHash(linkCarrying([{ ...ownedLayer('fleece'), layerType: 'cape' }])),
    ).toBeNull()
    expect(clothesFromHash(linkCarrying([{ ...ownedAccessory('hat'), name: '' }]))).toBeNull()
  })

  it('rejects the whole link if even one item is bad, rather than keeping part of it', () => {
    const good = starterWardrobe()
    expect(clothesFromHash(linkCarrying([...good, { kind: 'spaceship' }]))).toBeNull()
  })

  it('rejects an empty list and data that is not a list', () => {
    expect(clothesFromHash(linkCarrying([]))).toBeNull()
    expect(clothesFromHash(linkCarrying({ jacket: 'puffer' }))).toBeNull()
  })

  it('rejects edited links whose names are blank or far too long', () => {
    const scarf = ownedAccessory('scarf')
    expect(clothesFromHash(linkCarrying([{ ...scarf, name: '   ' }]))).toBeNull()
    expect(clothesFromHash(linkCarrying([{ ...scarf, name: 'x'.repeat(10_000) }]))).toBeNull()
    const longestCatalogName = JACKETS.map((jacket) => ownedJacketFromCatalog(jacket))
    expect(clothesFromHash(linkCarrying(longestCatalogName))).toEqual(longestCatalogName)
  })

  it('keeps names with accents and symbols intact', () => {
    const items = [{ ...ownedAccessory('scarf'), name: 'Écharpe en laine ♥' }]
    expect(clothesFromHash(linkCarrying(items))).toEqual(items)
  })
})

describe('withCurrentCatalogData', () => {
  it("updates a saved catalog jacket to the app's current warmth, keeping typed-in ones as they are", () => {
    const mcmurdo = ownedJacketFromCatalog(
      JACKETS.find((jacket) => jacket.id === 'the-north-face-mcmurdo-parka-men')!,
    )
    const savedBeforeCorrection = { ...mcmurdo, ratedToF: -10 }
    const typedIn = ownedJacketOfMyOwn('Old coat', 'medium', 'none')!
    const [updated, unchanged] = withCurrentCatalogData([savedBeforeCorrection, typedIn])
    expect(updated).toEqual(mcmurdo)
    expect(updated.kind === 'jacket' && updated.ratedToF).toBe(10)
    expect(unchanged).toBe(typedIn)
  })
})
