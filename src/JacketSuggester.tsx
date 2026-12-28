import { useRef, useState, type FormEvent } from 'react'
import ChoiceChips, { type ChipOption } from './ChoiceChips'
import { FIT_CHOICES, type FitChoice } from './compareJackets'
import { NumberField, QuickPicks } from './FormControls'
import Icon from './Icon'
import { JACKETS, formatUsd } from './jackets'
import { isColdTolerance, type ColdTolerance } from './outfit'
import SuggestionResults from './SuggestionResults'
import YourWinter from './YourWinter'
import {
  COLD_CHAMPAIGN_DAY,
  EMPTY_FORM,
  STYLE_CHOICES,
  isSubmittedForm,
  isSuggesterForm,
  readForm,
  type FormErrors,
  type SuggesterForm,
} from './suggesterForm'
import { isNumberBetween, usePersistentState } from './usePersistentState'
import { formatTemp, useTempUnit } from './temperature'
import { isSavedWinter, winterDayFrom, type WinterClimate } from './winterClimate'

/** Matches the CSS breakpoint below which the results sit under the form. */
const SINGLE_COLUMN_QUERY = '(max-width: 59.99rem)'

const WALK_PICKS = [5, 10, 15, 20, 30].map((minutes) => ({
  value: String(minutes),
  label: `${minutes} min`,
}))

const BUDGET_PICKS = [
  // Totals for the jacket and kit; the least that covers both is about $510.
  ...[600, 800, 1000, 1200].map((dollars) => ({
    value: String(dollars),
    label: formatUsd(dollars),
  })),
  { value: '', label: 'Any' },
]

const FIT_CHIPS: ChipOption<FitChoice>[] = FIT_CHOICES.map((choice) => ({
  value: choice.value,
  label: choice.value === 'both' ? 'Either' : choice.label,
}))

function JacketSuggester({
  fit,
  onFitChange,
  onCompare,
}: {
  /** Shared with the jacket list below, so choosing Women's or Men's once applies to both. */
  fit: FitChoice
  onFitChange: (fit: FitChoice) => void
  onCompare: (jacketIds: string[]) => void
}) {
  const [form, setForm] = usePersistentState(
    'winterGuide.suggesterForm',
    EMPTY_FORM,
    isSuggesterForm,
  )
  const [submittedForm, setSubmittedForm] = usePersistentState<SuggesterForm | null>(
    'winterGuide.suggesterSubmitted',
    null,
    isSubmittedForm,
  )
  const [errors, setErrors] = useState<FormErrors>({})
  // Your own winter, once checked; picks plan for Champaign until then, or when it's too mild.
  // Saved like your other choices, so switching lists or tabs doesn't quietly lose it. Only the
  // winter's summary is saved, never your location.
  const [yourWinter, setYourWinter] = usePersistentState<WinterClimate | null>(
    'winterGuide.yourWinter',
    null,
    isSavedWinter,
  )
  const yourWinterDay = yourWinter === null ? null : winterDayFrom(yourWinter)
  const dayLabel = yourWinterDay ? 'a typical cold day near you' : 'a cold Champaign day'
  const winterDay = yourWinterDay ?? COLD_CHAMPAIGN_DAY
  const weatherWords =
    winterDay.precipitation === 'none' ? 'and dry' : `with ${winterDay.precipitation}`
  const unit = useTempUnit()
  const outputRef = useRef<HTMLDivElement>(null)

  // Shared with Today's outfit, so the answers you set there fill in here too.
  const [usualWalk] = usePersistentState('winterGuide.walkMinutes', 15, isNumberBetween(1, 120))
  const [coldTolerance] = usePersistentState<ColdTolerance>(
    'winterGuide.coldTolerance',
    'average',
    isColdTolerance,
  )
  // Start over means "empty", so stop filling in until the next visit.
  const [autoFillOff, setAutoFillOff] = useState(false)

  // Until a walk time is typed in, it comes from your usual walk and how you
  // handle cold, so the top 3 shows straight away.
  const autoFilled: SuggesterForm | null =
    autoFillOff || form.walkText.trim() !== ''
      ? null
      : {
          ...form,
          walkText: String(usualWalk),
          runsCold: form.runsCold || coldTolerance === 'cold',
        }
  const shownForm = autoFilled ?? form
  const answers: SuggesterForm = { ...shownForm, fit }
  const shownSubmitted = submittedForm ?? (autoFilled === null ? null : answers)
  const update = (changes: Partial<SuggesterForm>) => setForm({ ...shownForm, ...changes })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { request, errors: newErrors } = readForm(answers, winterDay)
    setErrors(newErrors)
    setSubmittedForm(request === null ? null : answers)
    // On narrow screens the picks are below the long form, so bring them into view.
    if (request !== null && window.matchMedia(SINGLE_COLUMN_QUERY).matches) {
      requestAnimationFrame(() => outputRef.current?.scrollIntoView({ block: 'start' }))
    }
  }

  function startOver() {
    setForm(EMPTY_FORM)
    setSubmittedForm(null)
    setErrors({})
    setAutoFillOff(true)
  }

  const answersChanged =
    shownSubmitted !== null && JSON.stringify(answers) !== JSON.stringify(shownSubmitted)

  return (
    <section className="suggester">
      <div className="suggester-input">
        <p className="page-intro">
          Picks plan for {dayLabel}: feels like {formatTemp(winterDay.feelsLikeF, unit)}{' '}
          {weatherWords}, so the jacket lasts the whole winter.
          {autoFilled !== null && (
            <>
              {' '}
              Your walk and how you handle cold come from Today's outfit.{' '}
              <button
                type="button"
                className="link-button jump-to-picks"
                onClick={() => outputRef.current?.scrollIntoView({ block: 'start' })}
              >
                See your top 3 ↓
              </button>
            </>
          )}
        </p>
        <YourWinter climate={yourWinter} onClimateChange={setYourWinter} />
        <form className="suggest-form" onSubmit={handleSubmit} noValidate>
          <section className="form-section section-snow" aria-labelledby="walk-heading">
            <h3 id="walk-heading" className="form-section-title">
              <Icon name="clock" /> Your walk
            </h3>
            <NumberField
              id="walk"
              label="Minutes walking outside"
              placeholder="e.g. 20"
              unit="min"
              value={shownForm.walkText}
              error={errors.walk}
              onChange={(walkText) => update({ walkText })}
            />
            <QuickPicks
              label="Common walk times"
              picks={WALK_PICKS}
              current={shownForm.walkText}
              onPick={(walkText) => update({ walkText })}
            />
          </section>

          <section className="form-section section-berry" aria-labelledby="jacket-heading">
            <h3 id="jacket-heading" className="form-section-title">
              <Icon name="tag" /> Your jacket
            </h3>
            <NumberField
              id="budget"
              label="Total budget: jacket, gloves, hat, boots, scarf ($, optional)"
              hint="One budget for everything: the jacket comes first, then gloves, a hat, boots, and a scarf if they fit."
              placeholder="Any price"
              prefix="$"
              value={shownForm.budgetText}
              error={errors.budget}
              onChange={(budgetText) => update({ budgetText })}
            />
            <QuickPicks
              label="Common budgets"
              picks={BUDGET_PICKS}
              current={shownForm.budgetText}
              onPick={(budgetText) => update({ budgetText })}
            />
            <ChoiceChips
              legend="Fit"
              name="fit"
              options={FIT_CHIPS}
              value={fit}
              onChange={onFitChange}
            />
            <ChoiceChips
              legend="Style"
              name="style"
              options={STYLE_CHOICES}
              value={shownForm.style}
              onChange={(style) => update({ style })}
            />
            <label className="toggle-chip">
              <input
                type="checkbox"
                checked={shownForm.runsCold}
                onChange={(event) => update({ runsCold: event.target.checked })}
              />
              I get cold easily
            </label>
          </section>

          <div className="form-actions">
            <button type="submit" className="suggest-button">
              Suggest a jacket
            </button>
            <button type="button" className="bar-button" onClick={startOver}>
              Start over
            </button>
          </div>
        </form>
      </div>

      <div className="suggester-output" ref={outputRef}>
        {answersChanged && (
          <p className="stale-note" role="status">
            You changed your answers. Press <strong>Suggest a jacket</strong> to update these picks.
          </p>
        )}

        <SuggestionResults
          request={shownSubmitted === null ? null : readForm(shownSubmitted, winterDay).request}
          winterDay={winterDay}
          dayLabel={dayLabel}
          onCompare={onCompare}
        />

        <p className="sample-note">
          Suggestions come from the {JACKETS.length} real jackets listed below. Most warmth ratings
          are our estimates, and prices are approximate.
        </p>
      </div>
    </section>
  )
}

export default JacketSuggester
