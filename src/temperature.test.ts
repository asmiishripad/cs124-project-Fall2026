import { describe, expect, it } from 'vitest'
import { convertTempsInText, formatTemp, formatTempChange, tempValue } from './temperature'

describe('temperatures in °F or °C', () => {
  it('converts a temperature, rounding to whole degrees', () => {
    expect(formatTemp(15, 'F')).toBe('15°F')
    expect(formatTemp(15, 'C')).toBe('-9°C')
    expect(formatTemp(32, 'C')).toBe('0°C')
    expect(formatTemp(-40, 'C')).toBe('-40°C')
  })

  it('never shows "-0"', () => {
    expect(tempValue(31.5, 'C')).toBe(0)
    expect(formatTemp(31.5, 'C')).toBe('0°C')
  })

  it('converts a difference without the 32° offset', () => {
    expect(formatTempChange(10, 'F')).toBe('10°F')
    expect(formatTempChange(10, 'C')).toBe('6°C')
  })

  it('converts temperatures written in a note', () => {
    expect(convertTempsInText('Aritzia claims -40°F', 'C')).toBe('Aritzia claims -40°C')
    expect(convertTempsInText('Rated to 5°F, not 20°F', 'C')).toBe('Rated to -15°C, not -7°C')
    expect(convertTempsInText('Aritzia claims -40°F', 'F')).toBe('Aritzia claims -40°F')
  })
})
