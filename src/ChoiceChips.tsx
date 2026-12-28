export interface ChipOption<T extends string> {
  value: T
  label: string
}

/**
 * A set of tappable chips that work like radio buttons: one choice at a time,
 * reachable with the keyboard, and announced as a group to screen readers.
 */
function ChoiceChips<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string
  name: string
  options: ChipOption<T>[]
  /** Null when nothing is chosen yet. */
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="chips-field">
      <legend>{legend}</legend>
      <div className="chips">
        {options.map((option) => (
          <label key={option.value} className="chip">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default ChoiceChips
