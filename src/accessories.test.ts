import { describe, expect, it } from 'vitest'
import { ACCESSORIES, accessoryName, accessoryWarmthLabel, type Accessory } from './accessories'

function byId(id: string): Accessory {
  const accessory = ACCESSORIES.find((item) => item.id === id)
  if (!accessory) throw new Error(`No accessory ${id}`)
  return accessory
}

describe('accessory data', () => {
  it('has unique ids and plausible numbers', () => {
    expect(new Set(ACCESSORIES.map((item) => item.id)).size).toBe(ACCESSORIES.length)
    for (const item of ACCESSORIES) {
      expect(item.priceUsd).toBeGreaterThan(0)
      expect(item.priceUsd).toBeLessThan(500)
      if (item.ratedToF !== null) {
        expect(item.ratedToF).toBeGreaterThanOrEqual(-60)
        expect(item.ratedToF).toBeLessThanOrEqual(50)
      }
      expect(item.sourceUrl).toMatch(/^https:\/\//)
      expect(item.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('never shows a warmth number without saying where it came from', () => {
    for (const item of ACCESSORIES) {
      if (item.ratedToF === null) expect(item.warmthSource).toBeNull()
      else expect(item.warmthSource).not.toBeNull()
      if (item.warmthSource === 'estimate') expect(item.warmthEvidenceUrl).toMatch(/^https:\/\//)
    }
  })
})

describe('accessoryWarmthLabel', () => {
  it('says no rating was found instead of guessing', () => {
    expect(accessoryWarmthLabel(byId('burton-gore-tex-mittens'))).toBe('No warmth rating found')
  })

  it('labels estimates and shows brand ratings plainly, in either unit', () => {
    expect(accessoryWarmthLabel(byId('llbean-ultrawarm-mittens-w'))).toBe(
      'about 32°F (estimated from reviews)',
    )
    expect(accessoryWarmthLabel(byId('black-diamond-guide-gloves'))).toBe('0°F')
    expect(accessoryWarmthLabel(byId('black-diamond-guide-gloves'), 'C')).toBe('-18°C')
  })

  it("leaves the fit out of the name when the listing doesn't state it", () => {
    expect(accessoryName(byId('burton-gore-tex-mittens'))).toBe('Burton GORE-TEX Mittens')
    expect(accessoryName(byId('llbean-ultrawarm-mittens-w'))).toBe(
      "L.L.Bean Women's Ultrawarm Mittens",
    )
  })
})
