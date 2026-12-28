import { describe, expect, it } from 'vitest'
import { EMPTY_FORM, isSuggesterForm, readForm } from './suggesterForm'

const filledIn = { ...EMPTY_FORM, walkText: '15' }

describe('readForm', () => {
  it('plans for a cold Champaign day, with a blank budget meaning any price', () => {
    const { request, errors } = readForm({ ...filledIn, runsCold: true })
    expect(errors).toEqual({})
    expect(request?.conditions).toEqual({
      feelsLikeF: 15,
      walkMinutes: 15,
      budgetUsd: null,
      precipitation: 'snow',
      runsCold: true,
    })
  })

  it('explains each missing or out-of-range answer instead of guessing', () => {
    expect(readForm(EMPTY_FORM).errors).toEqual({
      walk: 'Enter a walk time from 0 to 120 minutes.',
    })
    expect(readForm({ ...filledIn, walkText: '-5' }).errors.walk).toBeDefined()
    expect(readForm({ ...filledIn, budgetText: 'lots' }).errors.budget).toBeDefined()
    expect(readForm({ ...filledIn, budgetText: 'lots' }).request).toBeNull()
  })

  const walk = (walkText: string) => readForm({ ...filledIn, walkText })
  const budget = (budgetText: string) => readForm({ ...filledIn, budgetText })

  it('accepts the exact limits and rejects one past them', () => {
    expect(walk('0').request?.conditions.walkMinutes).toBe(0)
    expect(walk('120').request?.conditions.walkMinutes).toBe(120)
    expect(walk('121').errors.walk).toBeDefined()
    expect(walk('-1').errors.walk).toBeDefined()
    expect(budget('0').request?.conditions.budgetUsd).toBe(0)
    expect(budget('5000').request?.conditions.budgetUsd).toBe(5000)
    expect(budget('5001').errors.budget).toBeDefined()
  })

  it('rejects programming notation and other things a person would not mean as a number', () => {
    for (const text of ['1e3', '0x10', '0b11', 'Infinity', 'NaN', '12abc', '1 2', '🧥', '--5']) {
      expect(walk(text).errors.walk, `walk "${text}"`).toBeDefined()
      expect(budget(text).errors.budget, `budget "${text}"`).toBeDefined()
    }
  })

  it('rejects a huge pasted number instead of rounding it', () => {
    expect(walk('9'.repeat(400)).errors.walk).toBeDefined()
    expect(budget('9'.repeat(30)).errors.budget).toBeDefined()
  })

  it('accepts decimals, and a budget written with a $ or commas', () => {
    expect(walk('12.5').request?.conditions.walkMinutes).toBe(12.5)
    expect(budget('99.99').request?.conditions.budgetUsd).toBe(99.99)
    expect(budget('$600').request?.conditions.budgetUsd).toBe(600)
    expect(budget('1,200').request?.conditions.budgetUsd).toBe(1200)
  })

  it('accepts spaces around numbers', () => {
    expect(readForm({ ...filledIn, walkText: ' 5 ' }).request?.conditions.walkMinutes).toBe(5)
  })
})

describe('isSuggesterForm', () => {
  it('accepts a saved form and rejects one from a broken save', () => {
    expect(isSuggesterForm(filledIn)).toBe(true)
    expect(isSuggesterForm({ ...filledIn, runsCold: 'yes' })).toBe(false)
    expect(isSuggesterForm(null)).toBe(false)
  })
})
