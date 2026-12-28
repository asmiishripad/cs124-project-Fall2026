import type { ChipOption } from './ChoiceChips'
import { isFitChoice, type FitChoice } from './compareJackets'
import type { Style } from './jackets'
import type { Conditions } from './suggestJacket'
import type { WinterDay } from './winterClimate'

export interface FormErrors {
  walk?: string
  budget?: string
}

/**
 * A jacket is bought for the whole winter, so picks plan for a typical cold
 * Champaign day rather than today's weather (Today's outfit covers today).
 */
export const COLD_CHAMPAIGN_DAY = { feelsLikeF: 15, precipitation: 'snow' } as const

/**
 * Plain digits with an optional decimal part, such as "15" or "12.5". JavaScript's
 * Number() alone would also read "1e3" as 1000 and "0x10" as 16, which no one means.
 */
const PLAIN_NUMBER = /^\d+(\.\d+)?$/

function parseNumberInRange(text: string, min: number, max: number): number | null {
  const trimmed = text.trim()
  if (!PLAIN_NUMBER.test(trimmed)) return null
  const value = Number(trimmed)
  if (value < min || value > max) return null
  return value
}

/** A budget may also be written the way prices are, as "$600" or "1,200". */
function parseBudget(text: string): number | null {
  const withoutDollar = text.trim().replace(/^\$\s*/, '')
  const withoutCommas = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(withoutDollar)
    ? withoutDollar.replaceAll(',', '')
    : withoutDollar
  return parseNumberInRange(withoutCommas, 0, 5000)
}

export type StyleChoice = Style | 'any'

export const STYLE_CHOICES: ChipOption<StyleChoice>[] = [
  { value: 'any', label: 'Any style' },
  { value: 'sporty', label: 'Sporty' },
  { value: 'casual', label: 'Casual' },
  { value: 'dressy', label: 'Dressy' },
]

/** What the user typed and picked, kept as entered so it can be remembered between visits. */
export interface SuggesterForm {
  walkText: string
  budgetText: string
  fit: FitChoice
  runsCold: boolean
  style: StyleChoice
}

export const EMPTY_FORM: SuggesterForm = {
  walkText: '',
  budgetText: '',
  fit: 'both',
  runsCold: false,
  style: 'any',
}

export function isSuggesterForm(value: unknown): value is SuggesterForm {
  if (typeof value !== 'object' || value === null) return false
  const form = value as Record<string, unknown>
  return (
    typeof form.walkText === 'string' &&
    typeof form.budgetText === 'string' &&
    isFitChoice(form.fit) &&
    typeof form.runsCold === 'boolean' &&
    STYLE_CHOICES.some((choice) => choice.value === form.style)
  )
}

export function isSubmittedForm(value: unknown): value is SuggesterForm | null {
  return value === null || isSuggesterForm(value)
}

export interface Request {
  conditions: Conditions
  style: StyleChoice
  fit: FitChoice
}

/** Checks the form and turns it into a request, or explains what to fix. */
export function readForm(
  form: SuggesterForm,
  winterDay: WinterDay = COLD_CHAMPAIGN_DAY,
): { request: Request | null; errors: FormErrors } {
  const walkMinutes = parseNumberInRange(form.walkText, 0, 120)
  const budgetUsd = form.budgetText.trim() === '' ? null : parseBudget(form.budgetText)

  const errors: FormErrors = {}
  if (walkMinutes === null) errors.walk = 'Enter a walk time from 0 to 120 minutes.'
  if (form.budgetText.trim() !== '' && budgetUsd === null) {
    errors.budget = 'Enter a budget from $0 to $5,000, or leave it blank.'
  }
  if (walkMinutes === null || Object.keys(errors).length > 0) {
    return { request: null, errors }
  }
  return {
    request: {
      conditions: {
        ...winterDay,
        walkMinutes,
        budgetUsd,
        runsCold: form.runsCold,
      },
      style: form.style,
      fit: form.fit,
    },
    errors,
  }
}
