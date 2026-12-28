import { describe, expect, it } from 'vitest'
import { frostbiteWarning } from './frostbite'

describe('frostbiteWarning', () => {
  it('warns from the National Weather Service threshold of -19°F, and not above it', () => {
    expect(frostbiteWarning(-18)).toBeNull()
    expect(frostbiteWarning(-19)).toMatch(/exposed skin can freeze in about 30 minutes/)
    expect(frostbiteWarning(-40)).toMatch(/faster when it's colder/)
  })

  it('writes the threshold in the chosen unit', () => {
    expect(frostbiteWarning(-25, 'C')).toMatch(/at a wind chill of -28°C/)
  })
})
