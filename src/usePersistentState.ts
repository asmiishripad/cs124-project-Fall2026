import { useEffect, useState } from 'react'

/**
 * Like useState, but remembered in this browser between visits. A saved value
 * that fails `isValid` (e.g. from an older version of the app) is ignored.
 */
export function usePersistentState<T>(
  key: string,
  initialValue: T,
  isValid: (value: unknown) => value is T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved)
        if (isValid(parsed)) return parsed
      }
    } catch {
      // Storage is blocked (e.g. private browsing) or the saved value is corrupt: start fresh.
    }
    return initialValue
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage is blocked: the app still works, it just won't remember this choice.
    }
  }, [key, value])

  return [value, setValue] as const
}

/** Whether this browser lets the app save between visits (private browsing may not). */
export function canSaveOnThisDevice(): boolean {
  try {
    localStorage.setItem('winterGuide.canSave', '1')
    localStorage.removeItem('winterGuide.canSave')
    return true
  } catch {
    return false
  }
}

/** Every key the app saves in the browser starts with this. */
const SAVED_KEY_PREFIX = 'winterGuide.'

/** Forgets everything this app saved in this browser (clothes, choices, answers). */
export function clearSavedChoices() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(SAVED_KEY_PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Storage is blocked; there's nothing saved to clear.
  }
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

export function isNumberBetween(min: number, max: number) {
  return (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}
