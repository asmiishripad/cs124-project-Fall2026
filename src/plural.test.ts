import { describe, expect, it } from 'vitest'
import { countOf } from './plural'

describe('countOf', () => {
  it('uses the singular only for exactly one', () => {
    expect(countOf(1, 'item')).toBe('1 item')
    expect(countOf(0, 'item')).toBe('0 items')
    expect(countOf(3, 'jacket')).toBe('3 jackets')
  })

  it('takes an irregular plural', () => {
    expect(countOf(2, 'gaiter or scarf', 'gaiters or scarves')).toBe('2 gaiters or scarves')
  })
})
