import { useCallback, useRef, useState } from 'react'
import type { ShopCategory } from './AccessoryList'
import ChoiceChips from './ChoiceChips'
import CityPicker from './CityPicker'
import FeltCheck from './FeltCheck'
import ForecastStrip from './ForecastStrip'
import { coldestHour, formatHour, upcomingDays, type HourlyForecast } from './forecast'
import type { FeedbackEntry, FeltVerdict } from './feedback'
import Icon from './Icon'
import NextDays from './NextDays'
import {
  COLD_TOLERANCE_CHOICES,
  chooseOutfit,
  outfitSummary,
  type ColdTolerance,
  type OutfitConditions,
} from './outfit'
import { CHAMPAIGN, isPlace, type Place } from './place'
import ShopForMissing from './ShopForMissing'
import { formatTemp, useTempUnit } from './temperature'
import { useForecast, type ForecastState } from './useForecast'
import { useOutfitSettings } from './useOutfitSettings'
import { usePersistentState } from './usePersistentState'
import WalkTimesSetting from './WalkTimesSetting'
import { listWalkTimes, walkHour } from './walkTimes'
import type { OwnedItem } from './wardrobe'
import {
  BestWalkTimeNote,
  FrostbiteWarning,
  IcyWarning,
  LaterWeatherNote,
  SunsetNote,
} from './WeatherNotes'
import { countOf } from './plural'

const WALK_CHOICES = [5, 10, 15, 20, 30]

function conditionsNow(forecast: ForecastState, walkMinutes: number): OutfitConditions | null {
  if (forecast.status !== 'ready') return null
  const now = forecast.hours[0]
  const coldest = coldestHour(forecast.hours)
  return {
    feelsLikeF: Math.round(now.feelsLikeF),
    walkMinutes,
    precipitation: now.precipitation,
    later:
      coldest === now
        ? undefined
        : { feelsLikeF: Math.round(coldest.feelsLikeF), whenLabel: formatHour(coldest.time) },
  }
}

/** Your walk times still ahead today, with their forecast hours; empty when they're over. */
function walksAheadToday(allHours: HourlyForecast[], walkTimes: string[]) {
  const today = allHours[0]?.time.slice(0, 10)
  const hourOf = (hour: HourlyForecast) => Number(hour.time.slice(11, 13))
  const hours = allHours.filter(
    (hour) =>
      hour.time.slice(0, 10) === today && walkTimes.some((time) => walkHour(time) === hourOf(hour)),
  )
  const times = walkTimes.filter((time) => hours.some((hour) => hourOf(hour) === walkHour(time)))
  return { hours, times }
}

/** The day to dress for across your walks: the coldest of them, and the wettest weather. */
function conditionsForWalks(walkHours: HourlyForecast[], walkMinutes: number): OutfitConditions {
  const wettest =
    walkHours.find((hour) => hour.precipitation === 'snow') ??
    walkHours.find((hour) => hour.precipitation === 'rain')
  return {
    feelsLikeF: Math.round(coldestHour(walkHours).feelsLikeF),
    walkMinutes,
    precipitation: wettest?.precipitation ?? 'none',
  }
}

function weatherWords(conditions: OutfitConditions): string {
  if (conditions.precipitation === 'snow') return 'and snowing'
  if (conditions.precipitation === 'rain') return 'and raining'
  return 'and dry'
}

function TodaysOutfit({
  wardrobe,
  forecast,
  placeName,
  walkMinutes,
  walkTimes,
  coldTolerance,
  marginFor,
  feedback,
  onFelt,
  onForgetFeedback,
  onFindJacket,
  onShop,
}: {
  wardrobe: OwnedItem[]
  forecast: ForecastState
  /** Where the weather is for, e.g. "Champaign". */
  placeName: string
  walkMinutes: number
  /** When you're usually outside, e.g. ["09:50", "17:15"]; empty to plan for right now. */
  walkTimes: string[]
  coldTolerance: ColdTolerance
  /** Learned from "How did it feel?" answers, for a day this cold. */
  marginFor: (feelsLikeF: number) => number
  feedback: FeedbackEntry[]
  onFelt: (date: string, verdict: FeltVerdict, feelsLikeF: number) => void
  onForgetFeedback: () => void
  onFindJacket: () => void
  /** Opens Find winter gear on gloves, boots, or hats. */
  onShop: (category: ShopCategory) => void
}) {
  const unit = useTempUnit()
  if (forecast.status === 'loading') {
    return <p className="sample-note">Checking the weather in {placeName}…</p>
  }
  if (forecast.status === 'error') {
    return (
      <p className="sample-note">Couldn't load today's weather. Use Try again on the forecast.</p>
    )
  }

  // With walk times, plan for the coldest of those still ahead today (Asmii, 2026-11-18).
  const walks = walksAheadToday(forecast.allHours, walkTimes)
  const planForWalks = walks.hours.length > 0
  const conditions = planForWalks
    ? conditionsForWalks(walks.hours, walkMinutes)
    : conditionsNow(forecast, walkMinutes)
  if (conditions === null) return null
  const coldestWalk = planForWalks ? coldestHour(walks.hours) : null
  // Only answers from days like today count, so a bitter morning doesn't overdress a mild one.
  const personalMarginF = marginFor(conditions.feelsLikeF)
  const outfit = chooseOutfit(wardrobe, { ...conditions, coldTolerance, personalMarginF, unit })
  // The forecast's own date, so "today" is the place's today, not the computer's.
  const today = forecast.hours[0].time.slice(0, 10)

  return (
    <div className="outfit" aria-live="polite">
      {walkTimes.length > 0 && !planForWalks && (
        <p className="sample-note">Your walks for today are over, so this is for right now.</p>
      )}
      <p className="outfit-headline">
        {coldestWalk ? (
          <>
            Your walks today: {listWalkTimes(walks.times)}. Coldest feels like{' '}
            {formatTemp(conditions.feelsLikeF, unit)} at {formatHour(coldestWalk.time)},{' '}
            {weatherWords(conditions)}.
          </>
        ) : (
          <>
            Feels like {formatTemp(conditions.feelsLikeF, unit)} {weatherWords(conditions)}.
          </>
        )}
        {outfit.picks.length > 0 && (
          <>
            {' '}
            Wear your <strong>{outfitSummary(outfit)}</strong>.
          </>
        )}
      </p>
      {/* Today: warn for the coldest it gets in the next few hours, now or later. */}
      <FrostbiteWarning
        feelsLikeF={Math.min(conditions.feelsLikeF, conditions.later?.feelsLikeF ?? Infinity)}
      />
      <IcyWarning
        hours={planForWalks ? walks.hours : forecast.hours}
        nowTime={forecast.hours[0].time}
      />
      {/* With walk times you've already chosen when to go, so no "best time to walk". */}
      {!planForWalks && <BestWalkTimeNote hours={forecast.hours} />}
      {/* With walk times, the outfit already plans for rain or snow at those times. */}
      {!planForWalks && <LaterWeatherNote hours={forecast.hours} />}
      <SunsetNote
        sunrise={forecast.sunrises[forecast.hours[0].time.slice(0, 10)]}
        sunset={forecast.sunsets[forecast.hours[0].time.slice(0, 10)]}
        nowTime={forecast.hours[0].time}
        walkTimes={walkTimes}
      />
      {outfit.picks.length > 0 && (
        <ul className="outfit-picks">
          {outfit.picks.map((pick) => (
            <li key={pick.item.id}>
              <span className="owned-name">{pick.item.name}</span>
              <span className="owned-detail">{pick.reason}</span>
            </li>
          ))}
        </ul>
      )}
      {outfit.notes.map((note) => (
        <p key={note} className="later-note">
          <Icon name="clock" />
          <span>{note}</span>
        </p>
      ))}
      {outfit.missing.length > 0 && (
        <p className="sample-note">
          Would help today, but not in your clothes yet: {outfit.missing.join(', ')}.
        </p>
      )}
      <ShopForMissing missing={outfit.missing} onShop={onShop} />
      {outfit.tooCold && (
        <button type="button" className="retry-button" onClick={onFindJacket}>
          Find a warmer jacket
        </button>
      )}
      <p className="sample-note">
        Chosen from your {countOf(wardrobe.length, 'item')} in My clothes.
      </p>
      {/* Demo weather is pretend, so it must never be recorded as how an outfit felt. */}
      {outfit.picks.length > 0 && !forecast.demo && (
        <FeltCheck
          today={today}
          feelsLikeF={conditions.feelsLikeF}
          feedback={feedback}
          personalMarginF={personalMarginF}
          onFelt={(date, verdict) => onFelt(date, verdict, conditions.feelsLikeF)}
          onForget={onForgetFeedback}
        />
      )}
    </div>
  )
}

/** The first screen: today's weather and, from the clothes you own, what to wear. */
function WhatToWear({
  wardrobe,
  onFindJacket,
  onShop,
}: {
  wardrobe: OwnedItem[]
  onFindJacket: () => void
  /** Opens Find winter gear on gloves, boots, or hats. */
  onShop: (category: ShopCategory) => void
}) {
  // Read once here and passed down, so an answer updates today and the next days together.
  const {
    walkTimes,
    addWalk,
    removeWalk,
    walkMinutes,
    setWalkMinutes,
    coldTolerance,
    setColdTolerance,
    feedback,
    recordFelt,
    forgetFeedback,
    marginFor,
  } = useOutfitSettings()
  const [place, setPlace] = usePersistentState<Place>('winterGuide.place', CHAMPAIGN, isPlace)
  const [pickingCity, setPickingCity] = useState(false)
  const cityButtonRef = useRef<HTMLButtonElement>(null)
  const closeCityPicker = useCallback(() => {
    setPickingCity(false)
    cityButtonRef.current?.focus()
  }, [])
  const { forecast, retry } = useForecast(place)

  return (
    <section className="what-to-wear">
      <p className="page-intro">
        Your outfit for each day, picked from the clothes in <strong>My clothes</strong> and the
        live forecast (feels-like temperature, rain, and snow, from Open-Meteo).
      </p>
      {forecast.status === 'ready' && forecast.demo && (
        <p className="demo-banner" role="alert">
          <strong>
            Demo weather ({forecast.demo.label}), for showing the app: not the real forecast.
          </strong>{' '}
          <a href={window.location.pathname}>Show the real forecast</a>
        </p>
      )}
      <p className="city-row">
        <span>
          📍 Weather for <strong>{place.label}</strong>
        </span>
        <button
          ref={cityButtonRef}
          type="button"
          className="link-button"
          aria-haspopup="dialog"
          onClick={() => setPickingCity(true)}
        >
          Change city
        </button>
      </p>
      {pickingCity && <CityPicker current={place} onChoose={setPlace} onClose={closeCityPicker} />}
      <div className="what-to-wear-today">
        <ForecastStrip forecast={forecast} onRetry={retry} placeName={place.name} />
        <section className="panel outfit-panel" aria-labelledby="outfit-heading">
          <h2 id="outfit-heading">Today's outfit</h2>
          {/* Without clothes there's no outfit yet, so say that before any settings. */}
          {wardrobe.length === 0 && (
            <p className="outfit-empty">
              You haven't added any clothes yet. Add what you own in the <strong>My clothes</strong>{' '}
              tab at the top, and your outfit will appear here.
            </p>
          )}
          {wardrobe.length > 0 && (
            <TodaysOutfit
              wardrobe={wardrobe}
              forecast={forecast}
              placeName={place.name}
              walkMinutes={walkMinutes}
              walkTimes={walkTimes}
              coldTolerance={coldTolerance}
              marginFor={marginFor}
              feedback={feedback}
              onFelt={recordFelt}
              onForgetFeedback={forgetFeedback}
              onFindJacket={onFindJacket}
              onShop={onShop}
            />
          )}
          {wardrobe.length > 0 && forecast.status === 'ready' && (
            <NextDays
              wardrobe={wardrobe}
              days={
                walkTimes.length > 0
                  ? upcomingDays(forecast.allHours, 2, walkTimes.map(walkHour))
                  : forecast.days
              }
              walkTimes={walkTimes}
              walkMinutes={walkMinutes}
              coldTolerance={coldTolerance}
              marginFor={marginFor}
              sunrises={forecast.sunrises}
              sunsets={forecast.sunsets}
            />
          )}
          {/* The answer comes first; these only adjust it, so they sit below. */}
          <div className="outfit-settings" role="group" aria-labelledby="outfit-settings-heading">
            <h3 id="outfit-settings-heading">Adjust for you</h3>
            <div className="walk-choice" role="group" aria-label="My usual walk">
              <span className="fit-choice-label">My usual walk</span>
              <div className="quick-picks">
                {WALK_CHOICES.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    className="fit-button"
                    aria-pressed={walkMinutes === minutes}
                    onClick={() => setWalkMinutes(minutes)}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            </div>
            <WalkTimesSetting walkTimes={walkTimes} onAdd={addWalk} onRemove={removeWalk} />
            <ChoiceChips
              legend="How do you handle cold?"
              name="cold-tolerance"
              options={COLD_TOLERANCE_CHOICES}
              value={coldTolerance}
              onChange={setColdTolerance}
            />
          </div>
        </section>
      </div>
    </section>
  )
}

export default WhatToWear
