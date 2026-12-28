import { describe, expect, it } from 'vitest'
import {
  dayKind,
  isOutfitFeedback,
  personalMarginF,
  recordFeedback,
  type FeedbackEntry,
} from './feedback'

const answers = (...verdicts: FeedbackEntry['verdict'][]): FeedbackEntry[] =>
  verdicts.map((verdict, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, verdict }))

describe('personalMarginF', () => {
  it('waits for 3 answers before adjusting anything', () => {
    expect(personalMarginF(answers('too-cold', 'too-cold'))).toBe(0)
  })

  it('plans 5°F colder for each net two "too cold" answers, the other way for "too warm"', () => {
    expect(personalMarginF(answers('too-cold', 'too-cold', 'just-right'))).toBe(5)
    expect(personalMarginF(answers('too-cold', 'too-cold', 'too-cold', 'too-cold'))).toBe(10)
    expect(personalMarginF(answers('too-warm', 'too-warm', 'too-warm'))).toBe(-5)
    expect(personalMarginF(answers('too-cold', 'too-warm', 'just-right'))).toBe(0)
  })

  it('never goes past 10°F either way, and uses only the last 10 answers', () => {
    expect(personalMarginF(answers(...Array(10).fill('too-cold')))).toBe(10)
    const old = answers(...Array(10).fill('too-warm'))
    const recent = answers(...Array(10).fill('just-right')).map((entry, i) => ({
      ...entry,
      date: `2026-02-${String(i + 1).padStart(2, '0')}`,
    }))
    expect(personalMarginF([...old, ...recent])).toBe(0)
  })
})

describe('each kind of day learns on its own (2026-11-25)', () => {
  const at = (feelsLikeF: number, ...verdicts: FeedbackEntry['verdict'][]): FeedbackEntry[] =>
    answers(...verdicts).map((entry) => ({ ...entry, feelsLikeF }))

  it('sorts days into chilly, cold, and bitter', () => {
    expect([30, 25, 5, 4].map(dayKind)).toEqual(['chilly', 'cold', 'cold', 'bitter'])
  })

  it('uses only answers from the same kind of day', () => {
    const bitterAnswers = at(0, 'too-cold', 'too-cold', 'too-cold', 'too-cold')
    expect(personalMarginF(bitterAnswers, -5)).toBe(10)
    expect(personalMarginF(bitterAnswers, 35)).toBe(0)
    expect(personalMarginF(bitterAnswers, 15)).toBe(0)
  })

  it('counts older answers saved without a temperature for every kind of day', () => {
    const older = answers('too-cold', 'too-cold', 'too-cold')
    expect(personalMarginF(older, 35)).toBe(5)
    expect(personalMarginF(older, -5)).toBe(5)
  })

  it('saves the temperature with the answer, and refuses a broken one', () => {
    expect(recordFeedback([], '2026-01-05', 'too-cold', 12)).toEqual([
      { date: '2026-01-05', verdict: 'too-cold', feelsLikeF: 12 },
    ])
    expect(isOutfitFeedback([{ date: '2026-01-01', verdict: 'too-cold', feelsLikeF: 12 }])).toBe(
      true,
    )
    expect(
      isOutfitFeedback([{ date: '2026-01-01', verdict: 'too-cold', feelsLikeF: 'cold' }]),
    ).toBe(false)
  })
})

describe('recordFeedback', () => {
  it('keeps one answer per day, replacing an earlier one from the same day', () => {
    const once = recordFeedback([], '2026-01-05', 'too-cold')
    const changed = recordFeedback(once, '2026-01-05', 'just-right')
    expect(changed).toEqual([{ date: '2026-01-05', verdict: 'just-right' }])
    expect(recordFeedback(changed, '2026-01-06', 'too-warm')).toHaveLength(2)
  })

  it('refuses broken saved answers', () => {
    expect(isOutfitFeedback(answers('too-cold'))).toBe(true)
    expect(isOutfitFeedback([{ date: 'yesterday', verdict: 'too-cold' }])).toBe(false)
    expect(isOutfitFeedback([{ date: '2026-01-01', verdict: 'freezing' }])).toBe(false)
    expect(isOutfitFeedback('too cold')).toBe(false)
  })
})
