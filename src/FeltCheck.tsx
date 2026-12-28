import {
  ANSWERS_BEFORE_ADJUSTING,
  BITTER_BELOW_F,
  FELT_CHOICES,
  CHILLY_ABOVE_F,
  dayKind,
  feedbackCounts,
  type DayKind,
  type FeedbackEntry,
  type FeltVerdict,
} from './feedback'
import { formatTemp, formatTempChange, useTempUnit, type TempUnit } from './temperature'
import { countOf } from './plural'

/** "cold days (5°F to 25°F)", so you can see which answers today's outfit learns from. */
function kindOfDays(kind: DayKind, unit: TempUnit, count = 2): string {
  const days = count === 1 ? 'day' : 'days'
  if (kind === 'chilly') return `chilly ${days} (above ${formatTemp(CHILLY_ABOVE_F, unit)})`
  if (kind === 'bitter') return `bitter ${days} (below ${formatTemp(BITTER_BELOW_F, unit)})`
  return `cold ${days} (${formatTemp(BITTER_BELOW_F, unit)} to ${formatTemp(CHILLY_ABOVE_F, unit)})`
}

/**
 * "How did this outfit feel?" (Asmii, 2026-11-18): one answer a day, and after a few the app
 * dresses you warmer or cooler, saying why, from your own answers only. Each kind of day
 * (chilly, cold, bitter) learns from its own answers (2026-11-25).
 */
function FeltCheck({
  today,
  feelsLikeF,
  feedback,
  personalMarginF,
  onFelt,
  onForget,
}: {
  today: string
  /** What today's outfit is planned for, which decides the kind of day. */
  feelsLikeF: number
  feedback: FeedbackEntry[]
  /** What today's kind of day has learned. */
  personalMarginF: number
  onFelt: (date: string, verdict: FeltVerdict) => void
  onForget: () => void
}) {
  const unit = useTempUnit()
  const todays = feedback.find((entry) => entry.date === today)?.verdict
  const todaysKind = dayKind(feelsLikeF)
  const kind = kindOfDays(todaysKind, unit)
  const { answers, tooCold, tooWarm } = feedbackCounts(feedback, feelsLikeF)
  // Before any answers, say when to answer and why: found in a first-time walkthrough (Nov 22).
  let note: string | null =
    "Answer once you've been outside; after a few days, outfits adjust to you."
  if (feedback.length > 0 && answers < ANSWERS_BEFORE_ADJUSTING) {
    const more = ANSWERS_BEFORE_ADJUSTING - answers
    note = `Answer on ${more} more ${kindOfDays(todaysKind, unit, more)} and outfits for days like today will adjust if you're often too cold or too warm.`
  } else if (answers >= ANSWERS_BEFORE_ADJUSTING) {
    const said = `On ${kind}, you said "too cold" ${countOf(tooCold, 'time')} and "too warm" ${countOf(tooWarm, 'time')} in your last ${answers} answers`
    note =
      personalMarginF === 0
        ? `${said}, so outfits for those days aren't adjusted.`
        : `${said}, so outfits for those days now plan for about ${formatTempChange(Math.abs(personalMarginF), unit)} ${personalMarginF > 0 ? 'colder' : 'warmer'} than the forecast.`
  }
  return (
    <div className="felt-check" role="group" aria-labelledby="felt-heading">
      <p id="felt-heading" className="fit-choice-label">
        How did this outfit feel?
      </p>
      <div className="quick-picks">
        {FELT_CHOICES.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className="fit-button"
            aria-pressed={todays === choice.value}
            onClick={() => onFelt(today, choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>
      {note && (
        <p className="sample-note" role="status">
          {note}{' '}
          {feedback.length > 0 && (
            <button type="button" className="link-button" onClick={onForget}>
              Forget my answers
            </button>
          )}
        </p>
      )}
    </div>
  )
}

export default FeltCheck
