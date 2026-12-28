import { useState } from 'react'
import { MAX_WALK_TIMES, formatWalkTime, isWalkTime } from './walkTimes'

/** "When are you outside?": up to four walk times, e.g. between classes. */
function WalkTimesSetting({
  walkTimes,
  onAdd,
  onRemove,
}: {
  walkTimes: string[]
  onAdd: (time: string) => void
  onRemove: (time: string) => void
}) {
  const [draft, setDraft] = useState('')
  // Safari's time box only has a value once hour, minutes, and AM/PM are all filled in, so a
  // missing AM/PM used to leave Add greyed out with no reason given (Asmii, 2026-11-26).
  const [incomplete, setIncomplete] = useState(false)
  const full = walkTimes.length >= MAX_WALK_TIMES
  const alreadyAdded = walkTimes.includes(draft)
  return (
    <div className="walk-times" role="group" aria-labelledby="walk-times-heading">
      <span id="walk-times-heading" className="fit-choice-label">
        When are you outside?
      </span>
      {walkTimes.length === 0 ? (
        <p className="sample-note">
          Optional. Add the times you walk, like between classes, and outfits plan for those.
        </p>
      ) : (
        <div className="quick-picks">
          {walkTimes.map((time) => (
            <button
              key={time}
              type="button"
              className="fit-button"
              aria-label={`Remove ${formatWalkTime(time)}`}
              onClick={() => onRemove(time)}
            >
              {formatWalkTime(time)} ×
            </button>
          ))}
        </div>
      )}
      <form
        className="walk-time-add"
        // The app checks the time itself, so Safari's own "Invalid value" bubble (shown when
        // AM/PM is still blank) doesn't block the clearer message below (2026-11-26).
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (alreadyAdded) return
          if (!isWalkTime(draft)) {
            setIncomplete(true)
            return
          }
          onAdd(draft)
          setDraft('')
        }}
      >
        <label>
          <span className="visually-hidden">Walk time</span>
          <input
            type="time"
            value={draft}
            disabled={full}
            aria-describedby={incomplete ? 'walk-time-incomplete' : undefined}
            onChange={(event) => {
              setDraft(event.target.value)
              setIncomplete(false)
            }}
          />
        </label>
        <button type="submit" className="retry-button" disabled={full || alreadyAdded}>
          Add
        </button>
      </form>
      {full && <p className="sample-note">That's {MAX_WALK_TIMES}, the most it keeps.</p>}
      {incomplete && !full && (
        <p id="walk-time-incomplete" className="sample-note" role="alert">
          Enter a full time, like 5:15 PM: click AM/PM and choose one too.
        </p>
      )}
      {alreadyAdded && (
        <p className="sample-note" role="status">
          {formatWalkTime(draft)} is already in your list.
        </p>
      )}
    </div>
  )
}

export default WalkTimesSetting
