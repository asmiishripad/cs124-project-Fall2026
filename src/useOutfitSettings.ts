import {
  isOutfitFeedback,
  personalMarginF,
  recordFeedback,
  type FeedbackEntry,
  type FeltVerdict,
} from './feedback'
import { isColdTolerance, type ColdTolerance } from './outfit'
import { addWalkTime, isWalkTimes } from './walkTimes'
import { isNumberBetween, usePersistentState } from './usePersistentState'

/** A typical walk across campus, until you pick your own. */
const DEFAULT_WALK_MINUTES = 15

/**
 * Your usual walk, how you handle cold, and your "How did it feel?" answers, saved on Today's
 * outfit and used wherever an outfit is chosen (Today's outfit, the next days, and the winter
 * readiness check).
 */
export function useOutfitSettings() {
  const [walkMinutes, setWalkMinutes] = usePersistentState(
    'winterGuide.walkMinutes',
    DEFAULT_WALK_MINUTES,
    isNumberBetween(1, 120),
  )
  const [coldTolerance, setColdTolerance] = usePersistentState<ColdTolerance>(
    'winterGuide.coldTolerance',
    'average',
    isColdTolerance,
  )
  const [feedback, setFeedback] = usePersistentState<FeedbackEntry[]>(
    'winterGuide.outfitFeedback',
    [],
    isOutfitFeedback,
  )
  const [walkTimes, setWalkTimes] = usePersistentState<string[]>(
    'winterGuide.walkTimes',
    [],
    isWalkTimes,
  )
  return {
    walkTimes,
    addWalk: (time: string) => setWalkTimes(addWalkTime(walkTimes, time)),
    removeWalk: (time: string) => setWalkTimes(walkTimes.filter((walk) => walk !== time)),
    walkMinutes,
    setWalkMinutes,
    coldTolerance,
    setColdTolerance,
    feedback,
    /**
     * Saves how today's outfit felt, with how cold it was planned for; a second answer on the
     * same day replaces the first.
     */
    recordFelt: (date: string, verdict: FeltVerdict, feelsLikeF: number) =>
      setFeedback(recordFeedback(feedback, date, verdict, feelsLikeF)),
    forgetFeedback: () => setFeedback([]),
    /** What your answers add for a day this cold (each kind of day learns on its own). */
    marginFor: (feelsLikeF: number) => personalMarginF(feedback, feelsLikeF),
  }
}
