import { createContext, useContext } from 'react'

/**
 * Temperatures are stored and compared in °F everywhere in the app; this only
 * changes how they're shown, so switching units never changes a suggestion.
 */
export type TempUnit = 'F' | 'C'

export function isTempUnit(value: unknown): value is TempUnit {
  return value === 'F' || value === 'C'
}

/** A temperature as a whole number in the chosen unit, e.g. 15°F → -9 in °C. */
export function tempValue(fahrenheit: number, unit: TempUnit): number {
  const value = unit === 'F' ? fahrenheit : ((fahrenheit - 32) * 5) / 9
  // Math.round(-0.4) is -0, which would show as "-0".
  return Math.round(value) || 0
}

/** "15°F" or "-9°C". */
export function formatTemp(fahrenheit: number, unit: TempUnit = 'F'): string {
  return `${tempValue(fahrenheit, unit)}°${unit}`
}

/** A difference, not a temperature: 10°F warmer is about 6°C warmer, not -12°C. */
export function formatTempChange(fahrenheitDegrees: number, unit: TempUnit = 'F'): string {
  const value = unit === 'F' ? fahrenheitDegrees : (fahrenheitDegrees * 5) / 9
  return `${Math.round(value)}°${unit}`
}

/** Converts each "-40°F" in a written note, such as a brand's claim, to the chosen unit. */
export function convertTempsInText(text: string, unit: TempUnit): string {
  if (unit === 'F') return text
  return text.replace(/(-?\d+)°F/g, (_, degrees: string) => formatTemp(Number(degrees), unit))
}

/** The unit chosen with the °F / °C switch in the header. */
export const TempUnitContext = createContext<TempUnit>('F')

export function useTempUnit(): TempUnit {
  return useContext(TempUnitContext)
}
