import { afterEach, describe, expect, it, vi } from 'vitest'
import { CHAMPAIGN, isPlace, parsePlaces, placeFromCoordinates, searchPlaces } from './place'

describe('places', () => {
  it('reads cities from an Open-Meteo search, skipping malformed ones', () => {
    const places = parsePlaces({
      results: [
        {
          name: 'Chicago',
          admin1: 'Illinois',
          country: 'United States',
          latitude: 41.85,
          longitude: -87.65,
        },
        { name: 'Nowhere', latitude: 'not a number', longitude: 0 },
      ],
    })
    expect(places).toEqual([
      {
        name: 'Chicago',
        label: 'Chicago, Illinois, United States',
        latitude: 41.85,
        longitude: -87.65,
      },
    ])
    expect(parsePlaces({})).toEqual([])
  })

  it('skips cities with missing coordinates instead of placing them at 0, 0', () => {
    const results = [
      null,
      'Chicago',
      { name: 'Null Island', latitude: null, longitude: null },
      { name: 'Text Town', latitude: '41.8', longitude: '-87.6' },
      { name: 'Way Off', latitude: 400, longitude: 0 },
      { latitude: 41.85, longitude: -87.65 },
    ]
    expect(parsePlaces({ results })).toEqual([])
  })

  it('rounds your location to about a kilometre before using it', () => {
    expect(placeFromCoordinates(40.116412, -88.243367)).toEqual({
      name: 'your location',
      label: 'Your location',
      latitude: 40.12,
      longitude: -88.24,
    })
    expect(placeFromCoordinates(200, 0)).toBeNull()
  })

  it('only accepts saved places with real coordinates', () => {
    expect(isPlace(CHAMPAIGN)).toBe(true)
    expect(isPlace({ ...CHAMPAIGN, latitude: 95 })).toBe(false)
    expect(isPlace({ ...CHAMPAIGN, name: '' })).toBe(false)
  })

  describe('city search', () => {
    afterEach(() => vi.unstubAllGlobals())

    function stubSearch() {
      const fetchSpy = vi.fn<(url: string) => Promise<Response>>(
        async () => new Response(JSON.stringify({ results: [] })),
      )
      vi.stubGlobal('fetch', fetchSpy)
      return fetchSpy
    }

    it('waits for 2 letters, ignoring spaces, before searching', async () => {
      const fetchSpy = stubSearch()
      expect(await searchPlaces('  C  ')).toEqual([])
      expect(fetchSpy).not.toHaveBeenCalled()
      await searchPlaces('Ch')
      expect(fetchSpy).toHaveBeenCalledOnce()
    })

    it('sends odd characters safely and shortens a huge paste', async () => {
      const fetchSpy = stubSearch()
      await searchPlaces('São Paulo & <b>')
      expect(String(fetchSpy.mock.calls[0][0])).toContain('name=S%C3%A3o%20Paulo%20%26%20%3Cb%3E&')
      await searchPlaces('a'.repeat(50_000))
      expect(String(fetchSpy.mock.calls[1][0]).length).toBeLessThan(300)
    })

    it('treats a reply with no results list as no matches', async () => {
      vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error: true })))
      expect(await searchPlaces('Chicago')).toEqual([])
    })
  })
})
