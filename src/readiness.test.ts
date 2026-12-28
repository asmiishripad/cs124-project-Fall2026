import { describe, expect, it } from 'vitest'
import { wardrobeReadiness } from './readiness'
import { ownedAccessory, ownedJacketOfMyOwn, ownedLayer, type OwnedItem } from './wardrobe'

/** Asmii's clothes as entered on 2026-10-29. */
const fullWardrobe: OwnedItem[] = [
  ownedJacketOfMyOwn('Rain shell', 'light', 'waterproof')!,
  ownedJacketOfMyOwn('Winter puffer', 'medium', 'water-resistant')!,
  ownedJacketOfMyOwn('Heavy puffer', 'heavy', 'water-resistant')!,
  ownedJacketOfMyOwn('Long parka', 'parka', 'water-resistant')!,
  ownedLayer('base'),
  ownedLayer('fleece'),
  ownedAccessory('hat'),
  ownedAccessory('gloves'),
  ownedAccessory('mittens'),
  ownedAccessory('scarf'),
  ownedAccessory('waterproof-boots'),
  ownedAccessory('umbrella'),
]

function verdicts(wardrobe: OwnedItem[]) {
  return Object.fromEntries(
    wardrobeReadiness(wardrobe, 15, 'average').map((day) => [day.id, day.readiness]),
  )
}

describe('wardrobeReadiness', () => {
  it('finds a full winter wardrobe ready for every example day', () => {
    expect(Object.values(verdicts(fullWardrobe))).toEqual(Array(6).fill('ready'))
  })

  it('says what is missing for snow and rain without waterproof boots', () => {
    const noBoots = fullWardrobe.filter(
      (item) => !(item.kind === 'accessory' && item.accessoryType === 'waterproof-boots'),
    )
    const days = wardrobeReadiness(noBoots, 15, 'average')
    const snowy = days.find((day) => day.id === 'snowy')!
    expect(snowy.readiness).toBe('almost')
    expect(snowy.missing).toContain('waterproof boots')
    expect(verdicts(noBoots).cold).toBe('ready')
  })

  it('is not warm enough for bitter cold with only a light jacket', () => {
    const light = [ownedJacketOfMyOwn('Light jacket', 'light', 'water-resistant')!]
    expect(verdicts(light).bitter).toBe('not-warm-enough')
    expect(verdicts([]).mild).toBe('not-warm-enough')
  })

  it('also checks a typical cold day where you live, when you have one', () => {
    const days = wardrobeReadiness(fullWardrobe, 15, 'average', () => 0, {
      feelsLikeF: -25,
      precipitation: 'snow',
    })
    expect(days).toHaveLength(7)
    expect(days[0]).toMatchObject({
      label: 'A typical cold day where you live',
      feelsLikeF: -25,
      precipitation: 'snow',
    })
    // The long parka (-15°F) plus fleece and base layer (+15°F) just covers -25°F on a
    // 15-minute walk (-30°F needed), so these clothes are ready for it.
    expect(days[0].readiness).toBe('ready')
    expect(wardrobeReadiness(fullWardrobe, 15, 'average', () => 0, null)).toHaveLength(6)
  })

  it('says a warmer jacket is missing when even the warmest outfit falls short', () => {
    const light: OwnedItem[] = [
      ownedJacketOfMyOwn('Winter puffer', 'medium', 'water-resistant')!,
      ownedLayer('fleece'),
      ownedAccessory('hat'),
      ownedAccessory('gloves'),
    ]
    const bitter = wardrobeReadiness(light, 15, 'average').find((day) => day.id === 'bitter')!
    expect(bitter.readiness).toBe('not-warm-enough')
    // Not just "a scarf": the jacket is what falls short.
    expect(bitter.missing[0]).toBe('a warmer jacket')
    expect(bitter.missing).toContain('a scarf or neck gaiter')
  })
})
