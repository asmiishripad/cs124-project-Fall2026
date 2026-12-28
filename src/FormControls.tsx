export function NumberField({
  id,
  label,
  placeholder,
  value,
  error,
  onChange,
  prefix,
  unit,
  hint,
}: {
  id: string
  label: string
  placeholder: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
  /** Shown inside the box before the number, e.g. "$". */
  prefix?: string
  /** Shown inside the box after the number, e.g. "min". */
  unit?: string
  /** A short explanation under the box, read out with it by screen readers. */
  hint?: string
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-with-unit">
        {prefix && <span className="input-affix">{prefix}</span>}
        <input
          id={id}
          // Text, not type="number": a number box hands the app an empty value for "$600" or
          // "1,000", so Safari silently dropped a typed budget (2026-11-26). The keypad stays.
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error !== undefined}
          aria-describedby={describedBy || undefined}
        />
        {unit && <span className="input-affix">{unit}</span>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}

/** One-tap answers for a number field; the typed value stays editable. */
export function QuickPicks({
  label,
  picks,
  current,
  onPick,
}: {
  label: string
  picks: { value: string; label: string }[]
  current: string
  onPick: (value: string) => void
}) {
  return (
    <div className="quick-picks" role="group" aria-label={label}>
      {picks.map((pick) => (
        <button
          key={pick.label}
          type="button"
          className="fit-button"
          aria-pressed={current.trim() === pick.value}
          onClick={() => onPick(pick.value)}
        >
          {pick.label}
        </button>
      ))}
    </div>
  )
}
