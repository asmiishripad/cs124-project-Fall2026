import { isRealNumber } from './forecast'

/**
 * "How did it feel?" (Asmii, 2026-11-18): after wearing an outfit you answer too cold, just
 * right, or too warm, and outfits adjust to you over time, from your own answers only. Since
 * 2026-11-25 each kind of day learns on its own: someone fine at 30°F can still freeze at 0°F.
 */
export type FeltVerdict = 'too-cold' | 'just-right' | 'too-warm'

export interface FeedbackEntry {
  /** The forecast's local date, "2026-01-20"; one answer per day. */
  date: string
  verdict: FeltVerdict
  /**
   * What the outfit was planned for (feels-like °F), so the answer counts for that kind of
   * day. Missing on answers saved before 2026-11-25, which count for every kind of day.
   */
  feelsLikeF?: number
}

/** Chilly, cold, and bitter days learn from their own answers (Asmii, 2026-11-25). */
export type DayKind = 'chilly' | 'cold' | 'bitter'
/** Above this it's a chilly day (lighter jackets, maybe a hat). */
export const CHILLY_ABOVE_F = 25
/** Below this it's a bitter day (the warmest parkas, frostbite risk on long walks). */
export const BITTER_BELOW_F = 5

export function dayKind(feelsLikeF: number): DayKind {
  if (feelsLikeF > CHILLY_ABOVE_F) return 'chilly'
  if (feelsLikeF >= BITTER_BELOW_F) return 'cold'
  return 'bitter'
}

/** The answers that count for a day this cold: its own kind, plus older answers with no temperature. */
function answersFor(entries: FeedbackEntry[], feelsLikeF: number | undefined): FeedbackEntry[] {
  if (feelsLikeF === undefined) return entries
  const kind = dayKind(feelsLikeF)
  return entries.filter(
    (entry) => entry.feelsLikeF === undefined || dayKind(entry.feelsLikeF) === kind,
  )
}

export const FELT_CHOICES: { value: FeltVerdict; label: string }[] = [
  { value: 'too-cold', label: 'Too cold' },
  { value: 'just-right', label: 'Just right' },
  { value: 'too-warm', label: 'Too warm' },
]

/** Only recent answers count, so the app follows how you feel now. */
const RECENT_ANSWERS = 10
/** Fewer answers than this, and one odd morning could swing every outfit. */
export const ANSWERS_BEFORE_ADJUSTING = 3
const STEP_F = 5
const MOST_F = 10

function recent(entries: FeedbackEntry[]): FeedbackEntry[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date)).slice(-RECENT_ANSWERS)
}

/** Counts of each answer among the recent ones, for a day this cold (or all days). */
export function feedbackCounts(entries: FeedbackEntry[], feelsLikeF?: number) {
  const answers = recent(answersFor(entries, feelsLikeF))
  const count = (verdict: FeltVerdict) =>
    answers.filter((entry) => entry.verdict === verdict).length
  return { answers: answers.length, tooCold: count('too-cold'), tooWarm: count('too-warm') }
}

/**
 * Extra °F of warmth to dress for on a day this cold: 5°F for each net two "too cold" answers
 * on that kind of day (negative for "too warm"), at most 10°F either way, and nothing until
 * there are 3 such answers.
 */
export function personalMarginF(entries: FeedbackEntry[], feelsLikeF?: number): number {
  const { answers, tooCold, tooWarm } = feedbackCounts(entries, feelsLikeF)
  if (answers < ANSWERS_BEFORE_ADJUSTING) return 0
  const margin = STEP_F * Math.trunc((tooCold - tooWarm) / 2)
  return Math.max(-MOST_F, Math.min(MOST_F, margin)) || 0
}

/** The answers with today's set (or changed), one per day. */
export function recordFeedback(
  entries: FeedbackEntry[],
  date: string,
  verdict: FeltVerdict,
  feelsLikeF?: number,
): FeedbackEntry[] {
  const entry: FeedbackEntry =
    feelsLikeF === undefined ? { date, verdict } : { date, verdict, feelsLikeF }
  return [...entries.filter((saved) => saved.date !== date), entry]
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Checks saved answers, so a broken or edited save can't skew every outfit. */
export function isOutfitFeedback(value: unknown): value is FeedbackEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry: unknown) =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as FeedbackEntry).date === 'string' &&
        DATE.test((entry as FeedbackEntry).date) &&
        FELT_CHOICES.some((choice) => choice.value === (entry as FeedbackEntry).verdict) &&
        ((entry as FeedbackEntry).feelsLikeF === undefined ||
          isRealNumber((entry as FeedbackEntry).feelsLikeF)),
    )
  )
}
