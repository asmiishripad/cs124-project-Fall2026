import { describe, expect, it } from 'vitest'
import { darkWalkNote } from './walkTimes'

describe('darkWalkNote', () => {
  it('names the first walk after sunset or before sunrise', () => {
    expect(darkWalkNote(['09:50', '17:15'], '07:10', '16:51')).toBe(
      'Your 5:15 PM walk is after dark (sunset 4:51 PM)',
    )
    expect(darkWalkNote(['17:15', '06:45'], '07:10', '16:51')).toBe(
      'Your 6:45 AM walk is before sunrise (7:10 AM)',
    )
  })

  it('says nothing when every walk is in daylight, or the times are missing', () => {
    expect(darkWalkNote(['09:50', '16:30'], '07:10', '16:51')).toBeNull()
    expect(darkWalkNote([], '07:10', '16:51')).toBeNull()
    expect(darkWalkNote(['21:00'], undefined, undefined)).toBeNull()
  })
})
