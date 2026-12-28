import { coldestHour, formatHour } from './forecast'
import Icon from './Icon'
import type { ForecastState } from './useForecast'
import { formatTemp, tempValue, useTempUnit } from './temperature'

interface ForecastStripProps {
  forecast: ForecastState
  onRetry: () => void
  /** Where the weather is for, e.g. "Champaign". */
  placeName: string
}

function ForecastStrip({ forecast, onRetry, placeName }: ForecastStripProps) {
  const unit = useTempUnit()
  if (forecast.status === 'loading') {
    return (
      <section className="forecast" aria-live="polite">
        <h2 className="forecast-title">Next 5 hours in {placeName}</h2>
        <p className="forecast-message">Checking the forecast…</p>
      </section>
    )
  }

  if (forecast.status === 'error') {
    return (
      <section className="forecast" aria-live="polite">
        <h2 className="forecast-title">Next 5 hours in {placeName}</h2>
        <p className="forecast-message">
          Couldn't load the forecast. {forecast.message} Find winter gear still works without it.
        </p>
        <button type="button" className="retry-button" onClick={onRetry}>
          Try again
        </button>
      </section>
    )
  }

  const coldest = coldestHour(forecast.hours)
  const coldestWhen = coldest === forecast.hours[0] ? 'now' : `at ${formatHour(coldest.time)}`
  return (
    <section className="forecast" aria-live="polite">
      <h2 className="forecast-title">Next 5 hours in {placeName}</h2>
      <ol className="forecast-hours">
        {forecast.hours.map((hour, index) => (
          <li
            key={hour.time}
            className={hour === coldest ? 'forecast-hour coldest' : 'forecast-hour'}
          >
            <span className="forecast-time">{index === 0 ? 'Now' : formatHour(hour.time)}</span>
            <span className="forecast-temp">{tempValue(hour.feelsLikeF, unit)}°</span>
            {hour.precipitation !== 'none' && (
              <span className="forecast-precip">
                <Icon name={hour.precipitation} />
                <span className="visually-hidden">{hour.precipitation}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="forecast-message">
        Feels-like temperatures. Coldest: {formatTemp(coldest.feelsLikeF, unit)} {coldestWhen}.
      </p>
      {/* When it arrived, so a page left open since morning shows its age (2026-11-22). */}
      {forecast.refreshing ? (
        <p className="forecast-updated">Updating…</p>
      ) : (
        forecast.loadedAt !== undefined && (
          <p className="forecast-updated">
            Updated{' '}
            {new Date(forecast.loadedAt).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            })}
            {' · '}
            <button type="button" className="link-button" onClick={onRetry}>
              Refresh
            </button>
          </p>
        )
      )}
    </section>
  )
}

export default ForecastStrip
