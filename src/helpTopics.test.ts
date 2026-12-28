import { describe, expect, it } from 'vitest'
import { HELP_TOPICS } from './helpTopics'
import { JACKETS } from './jackets'

describe('Help answers', () => {
  it('never state an out-of-date jacket count (it went stale twice, 2026-11-25)', () => {
    const counts = HELP_TOPICS.flatMap((topic) =>
      [...topic.answer.matchAll(/\b(?:all|covers all)\s+(\d+)(?:\s+jackets)?\b/g)].map((match) =>
        Number(match[1]),
      ),
    )
    expect(counts.length).toBeGreaterThan(0)
    for (const count of counts) expect(count).toBe(JACKETS.length)
  })

  it('use the current tab name', () => {
    for (const topic of HELP_TOPICS) {
      expect(`${topic.question} ${topic.answer}`).not.toMatch(/Find a jacket/)
    }
  })
})
