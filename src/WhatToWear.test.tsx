import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { starterWardrobe, type OwnedItem } from './wardrobe'
import { stubForecast } from './test-helpers'
import WhatToWear from './WhatToWear'

function renderScreen(
  wardrobe: OwnedItem[] = starterWardrobe(),
  onFindJacket: () => void = vi.fn(),
) {
  render(<WhatToWear wardrobe={wardrobe} onFindJacket={onFindJacket} onShop={vi.fn()} />)
  return screen.getByRole('region', { name: "Today's outfit" })
}

describe("What to wear: today's outfit", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("picks today's outfit from your clothes and the live weather", async () => {
    stubForecast([8, 6, 5, 4, 3, 2], [73, 73, 73, 3, 3, 3])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Feels like 8°F and snowing\./)).toBeInTheDocument()
    expect(outfit).toHaveTextContent('Wear your Winter puffer + Fleece + Hat + Gloves.')
    expect(outfit).toHaveTextContent('Would help today, but not in your clothes yet')
    expect(outfit).toHaveTextContent('waterproof boots')
    expect(outfit).toHaveTextContent('Chosen from your 4 items in My clothes.')
    expect(screen.getByText(/the\s+live forecast/)).toHaveTextContent('Open-Meteo')
    // Champaign is the default place, named above the forecast.
    expect(document.querySelector('.city-row')).toHaveTextContent(
      'Weather for Champaign, Illinois, United States',
    )
  })

  it('shows the outfit before the walk and cold settings, so phones see it first', async () => {
    stubForecast([8, 6, 5, 4, 3, 2])
    const outfit = renderScreen()
    const headline = await within(outfit).findByText(/Feels like 8°F/)
    const settings = within(outfit).getByRole('group', { name: 'Adjust for you' })
    expect(headline.compareDocumentPosition(settings)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('points to the My clothes tab when you have no clothes yet, without mixing the two', () => {
    stubForecast([20, 20, 20, 20, 20, 20])
    const outfit = renderScreen([])
    expect(outfit).toHaveTextContent("You haven't added any clothes yet.")
    expect(outfit).toHaveTextContent('My clothes tab at the top')
    expect(screen.queryByRole('button', { name: /clothes/i })).not.toBeInTheDocument()
  })

  it("uses only Champaign's real weather, and says so on a warm day", async () => {
    stubForecast([62, 64, 66, 68, 70, 70])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/don't need a winter jacket/)).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /Snowy/ })).not.toBeInTheDocument()
  })

  it('dresses you warmer when you get cold easily, and remembers it', async () => {
    stubForecast([38, 38, 38, 38, 38, 38])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Feels like 38°F and dry\./)).toBeInTheDocument()
    expect(outfit).not.toHaveTextContent('Hat')

    fireEvent.click(screen.getByRole('radio', { name: 'I get cold easily' }))
    expect(outfit).toHaveTextContent('Hat')
    expect(outfit).toHaveTextContent('you get cold easily')
    expect(localStorage.getItem('winterGuide.coldTolerance')).toBe('"cold"')
  })

  it('remembers your usual walk time', () => {
    stubForecast([40, 40, 40, 40, 40, 40])
    renderScreen()
    fireEvent.click(screen.getByRole('button', { name: '30 min' }))
    screen.getByRole('button', { name: '30 min' })
    expect(localStorage.getItem('winterGuide.walkMinutes')).toBe('30')
  })

  it('offers to find a warmer jacket when nothing you own is warm enough', async () => {
    stubForecast([-25, -25, -25, -25, -25, -25])
    const onFindJacket = vi.fn()
    renderScreen(starterWardrobe(), onFindJacket)
    fireEvent.click(await screen.findByRole('button', { name: 'Find a warmer jacket' }))
    expect(onFindJacket).toHaveBeenCalled()
  })

  it('plans tomorrow and the day after from their daytime weather', async () => {
    // Today at 8 PM, then tomorrow's daytime snowy and cold, the day after mild and dry.
    const time = [
      '2026-01-20T20:00',
      '2026-01-21T03:00',
      '2026-01-21T09:00',
      '2026-01-21T15:00',
      '2026-01-22T09:00',
      '2026-01-22T15:00',
    ]
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          hourly: {
            time,
            apparent_temperature: [30, -30, 10, 5, 45, 50],
            weather_code: [0, 0, 73, 73, 0, 0],
          },
        }),
      }),
    )
    renderScreen()
    const nextDays = await screen.findByRole('region', { name: 'The next 2 days' })
    const [tomorrow, dayAfter] = within(nextDays).getAllByRole('listitem')
    // The 3 AM -30°F is night, so tomorrow's coldest daytime hour is 5°F.
    expect(tomorrow).toHaveTextContent('Wednesday')
    expect(tomorrow).toHaveTextContent('feels like 5°F at its coldest, snow from 9 AM')
    expect(tomorrow).toHaveTextContent(/Wear your .*puffer/i)
    expect(dayAfter).toHaveTextContent('Thursday')
    expect(dayAfter).toHaveTextContent('feels like 45°F at its coldest, dry')
  })

  it('warns about frostbite on a bitter day, with the National Weather Service as the source', async () => {
    stubForecast([-10, -15, -22, -20, -18, -16])
    const outfit = renderScreen()
    // The coldest of the next hours (-22°F) is past the -19°F threshold.
    const warning = await within(outfit).findByRole('note')
    expect(warning).toHaveTextContent(/Frostbite risk: .* about 30 minutes/)
    expect(within(warning).getByRole('link', { name: /National Weather Service/ })).toHaveAttribute(
      'href',
      'https://www.weather.gov/safety/cold-wind-chill-chart',
    )
  })

  it('gives no frostbite warning on a merely cold day', async () => {
    stubForecast([-5, -8, -10, -12, -9, -6])
    const outfit = renderScreen()
    await within(outfit).findByText(/Feels like/)
    expect(within(outfit).queryByRole('note')).not.toBeInTheDocument()
  })

  it('names a better time to walk when it warms up in the next few hours', async () => {
    stubForecast([10, 12, 15, 19, 18, 16])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Best time to walk: 11 AM\./)).toBeInTheDocument()
    expect(within(outfit).getByText(/9°F warmer than now\./)).toBeInTheDocument()
  })

  it('starts the reason with a capital when the better time is only drier', async () => {
    // Rain (code 61) now and next hour, then dry and a little colder.
    stubForecast([20, 20, 16, 16, 16, 16], [61, 61, 0, 0, 0, 0])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Best time to walk: 10 AM\./)).toBeInTheDocument()
    expect(within(outfit).getByText(/Dry instead of rain, though 4°F colder\./)).toBeInTheDocument()
  })

  it('changes the city for the weather, and goes back to Champaign', async () => {
    const time = [0, 1, 2, 3, 4, 5].map((i) => `2026-01-20T${String(8 + i).padStart(2, '0')}:00`)
    const fetchMock = vi.fn((url: string) => {
      if (url.includes('geocoding-api')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            results: [
              {
                name: 'Chicago',
                admin1: 'Illinois',
                country: 'United States',
                latitude: 41.85,
                longitude: -87.65,
              },
            ],
          }),
        })
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          hourly: {
            time,
            apparent_temperature: time.map(() => 20),
            weather_code: time.map(() => 0),
          },
        }),
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    renderScreen()
    expect(await screen.findByText('Next 5 hours in Champaign')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Change city' }))
    const picker = screen.getByRole('dialog', { name: 'Choose a city' })
    fireEvent.change(within(picker).getByRole('searchbox'), { target: { value: 'Chicago' } })
    fireEvent.click(
      await within(picker).findByRole('button', { name: 'Chicago, Illinois, United States' }),
    )

    expect(await screen.findByText('Next 5 hours in Chicago')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining('latitude=41.85&longitude=-87.65'),
      expect.anything(),
    )
    expect(document.querySelector('.city-row')).toHaveTextContent('Weather for Chicago, Illinois')

    fireEvent.click(screen.getByRole('button', { name: 'Change city' }))
    fireEvent.click(screen.getByRole('button', { name: 'Back to Champaign' }))
    expect(await screen.findByText('Next 5 hours in Champaign')).toBeInTheDocument()
  })

  it('explains a failed forecast and loads it on Try again', async () => {
    const time = [0, 1, 2, 3, 4, 5].map((i) => `2026-01-20T${String(8 + i).padStart(2, '0')}:00`)
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            hourly: {
              time,
              apparent_temperature: time.map(() => 20),
              weather_code: time.map(() => 0),
            },
          }),
        }),
    )
    const outfit = renderScreen()
    expect(
      await screen.findByText(
        /Couldn't load the forecast\. The weather service answered with an error \(503\)\./,
      ),
    ).toBeInTheDocument()
    expect(outfit).toHaveTextContent("Couldn't load today's weather.")

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await within(outfit).findByText(/Feels like 20°F/)).toBeInTheDocument()
  })

  it('says it is checking the weather while the forecast loads', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )
    expect(renderScreen()).toHaveTextContent('Checking the weather in Champaign…')
  })

  it('says no winter jacket is needed on a mild day ahead, instead of "nothing fits"', async () => {
    stubForecast([60, 61])
    const time = ['2026-01-20T20:00', '2026-01-21T12:00', '2026-01-22T12:00']
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          hourly: { time, apparent_temperature: [60, 62, 64], weather_code: [0, 0, 0] },
        }),
      }),
    )
    renderScreen()
    const nextDays = await screen.findByRole('region', { name: 'The next 2 days' })
    expect(nextDays).not.toHaveTextContent('Nothing in your clothes fits')
    expect(nextDays).toHaveTextContent('No winter jacket needed')
  })

  it('notes a walk after dark on the next days too (2026-11-25)', async () => {
    localStorage.setItem('winterGuide.walkTimes', JSON.stringify(['09:50', '17:15']))
    const days = ['2026-01-20', '2026-01-21', '2026-01-22']
    const time = days.flatMap((day) =>
      [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(
        (h) => `${day}T${String(h).padStart(2, '0')}:00`,
      ),
    )
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          hourly: {
            time,
            apparent_temperature: time.map(() => 25),
            weather_code: time.map(() => 0),
          },
          daily: {
            time: days,
            sunrise: ['2026-01-20T07:12', '2026-01-21T07:11', '2026-01-22T07:10'],
            sunset: ['2026-01-20T16:51', '2026-01-21T16:52', '2026-01-22T17:30'],
          },
        }),
      }),
    )
    renderScreen()
    const nextDays = await screen.findByRole('region', { name: 'The next 2 days' })
    const [wednesday, thursday] = within(nextDays).getAllByRole('listitem')
    expect(wednesday).toHaveTextContent(
      'Your 5:15 PM walk is after dark (sunset 4:52 PM): wear something bright or reflective.',
    )
    // Sunset at 5:30 PM that day, so the 5:15 PM walk is in daylight.
    expect(thursday).not.toHaveTextContent('after dark')
    localStorage.clear()
  })

  it('warns about icy sidewalks when freezing rain is in the coming hours', async () => {
    // 8 AM dry, then freezing drizzle at 10 AM.
    stubForecast([30, 30, 29, 29, 28, 28], [0, 0, 56, 56, 0, 0])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Icy sidewalks likely from 10 AM/)).toHaveTextContent(
      'Icy sidewalks likely from 10 AM (freezing rain or drizzle in the forecast): wear boots with grip and leave extra time.',
    )
    // The icy warning covers it, so no second note saying to take an umbrella for the same rain.
    expect(outfit).not.toHaveTextContent('Rain from')
  })

  it('says when the ice starts at your walk time, not "now"', async () => {
    // Freezing drizzle at 11 AM, your 11:15 AM walk; it's 8 AM now.
    stubForecast([30, 30, 29, 28, 28, 28], [0, 0, 0, 56, 0, 0])
    localStorage.setItem('winterGuide.walkTimes', JSON.stringify(['11:15']))
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Icy sidewalks likely/)).toHaveTextContent(
      'Icy sidewalks likely from 11 AM',
    )
    localStorage.clear()
  })

  it('says when rain or snow is coming later, instead of only "dry" for now', async () => {
    // Dry at 8 and 9 AM, rain from 10 AM.
    stubForecast([40, 40, 41, 41, 42, 42], [0, 0, 61, 61, 0, 0])
    const outfit = renderScreen()
    expect(await within(outfit).findByText(/Feels like 40°F and dry/)).toBeInTheDocument()
    expect(outfit).toHaveTextContent(
      'Rain from 10 AM: take an umbrella or a waterproof jacket if you will be out then.',
    )
  })

  it('says nothing about later rain or snow when the next hours stay dry', async () => {
    stubForecast([40, 40, 41, 41, 42, 42])
    const outfit = renderScreen()
    await within(outfit).findByText(/Feels like 40°F and dry/)
    expect(outfit).not.toHaveTextContent(/(Rain|Snow) from/)
  })

  it('gives no icy warning on an ordinary rainy day', async () => {
    stubForecast([40, 40, 41, 41, 42, 42], [61, 61, 61, 61, 61, 61])
    const outfit = renderScreen()
    await within(outfit).findByText(/Feels like/)
    expect(outfit).not.toHaveTextContent('Icy sidewalks')
  })

  describe('How did it feel? (2026-11-18)', () => {
    afterEach(() => localStorage.clear())

    it('learns from your answers and dresses you warmer, saying why', async () => {
      // 33°F: just above hat-and-gloves weather, so a 5°F adjustment adds them.
      stubForecast([33, 33, 33, 33, 33, 33])
      localStorage.setItem(
        'winterGuide.outfitFeedback',
        JSON.stringify([
          { date: '2026-01-17', verdict: 'too-cold' },
          { date: '2026-01-18', verdict: 'too-cold' },
        ]),
      )
      const outfit = renderScreen()
      await within(outfit).findByText(/Feels like 33°F/)
      expect(outfit).not.toHaveTextContent('Wear your Winter puffer + Hat')

      const feel = within(outfit).getByRole('group', { name: 'How did this outfit feel?' })
      fireEvent.click(within(feel).getByRole('button', { name: 'Too cold' }))
      expect(within(feel).getByRole('button', { name: 'Too cold' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(outfit).toHaveTextContent(
        'On chilly days (above 25°F), you said "too cold" 3 times and "too warm" 0 times in your last 3 answers, so outfits for those days now plan for about 5°F colder than the forecast.',
      )
      expect(outfit).toHaveTextContent('Wear your Winter puffer + Hat + Gloves')

      fireEvent.click(within(outfit).getByRole('button', { name: 'Forget my answers' }))
      expect(outfit).not.toHaveTextContent('so outfits now plan for')
      expect(outfit).not.toHaveTextContent('+ Hat')
    })

    it('says when to answer and what answering does, before the first answer', async () => {
      stubForecast([20, 20, 20, 20, 20, 20])
      const outfit = renderScreen()
      await within(outfit).findByText(/Feels like 20°F/)
      expect(
        within(outfit).getByRole('group', { name: 'How did this outfit feel?' }),
      ).toHaveTextContent(
        "Answer once you've been outside; after a few days, outfits adjust to you.",
      )
    })

    it('says how many more answers it needs before adjusting', async () => {
      stubForecast([20, 20, 20, 20, 20, 20])
      const outfit = renderScreen()
      await within(outfit).findByText(/Feels like 20°F/)
      fireEvent.click(within(outfit).getByRole('button', { name: 'Just right' }))
      expect(outfit).toHaveTextContent(
        'Answer on 2 more cold days (5°F to 25°F) and outfits for days like today will adjust',
      )
      // The answer is saved with how cold the outfit was planned for.
      expect(JSON.parse(localStorage.getItem('winterGuide.outfitFeedback') ?? '[]')).toEqual([
        { date: '2026-01-20', verdict: 'just-right', feelsLikeF: 20 },
      ])
    })

    it('learns each kind of day on its own: bitter-day answers leave a chilly day alone', async () => {
      // Three "too cold" answers, all on bitter days (feels like 0°F); today is a chilly 33°F.
      stubForecast([33, 33, 33, 33, 33, 33])
      localStorage.setItem(
        'winterGuide.outfitFeedback',
        JSON.stringify(
          ['2026-01-15', '2026-01-16', '2026-01-17'].map((date) => ({
            date,
            verdict: 'too-cold',
            feelsLikeF: 0,
          })),
        ),
      )
      const outfit = renderScreen()
      await within(outfit).findByText(/Feels like 33°F/)
      expect(outfit).not.toHaveTextContent('+ Hat')
      expect(outfit).toHaveTextContent('Answer on 3 more chilly days (above 25°F)')
    })
  })

  describe('My walk times (2026-11-18)', () => {
    afterEach(() => localStorage.clear())

    it('plans today for the coldest of your walk times still ahead, not the coldest hour', async () => {
      // 8 AM 30°F, 9 AM 28°F, 10 AM 20°F (not a walk), 11 AM 25°F, 12 PM 26°F, 1 PM 27°F.
      stubForecast([30, 28, 20, 25, 26, 27])
      localStorage.setItem('winterGuide.walkTimes', JSON.stringify(['09:50', '11:15']))
      const outfit = renderScreen()
      expect(await within(outfit).findByText(/Your walks today/)).toHaveTextContent(
        'Your walks today: 9:50 AM and 11:15 AM. Coldest feels like 25°F at 11 AM, and dry.',
      )
    })

    it('adds and removes walk times, and says when today’s walks are over', async () => {
      stubForecast([30, 28, 20, 25, 26, 27])
      const outfit = renderScreen()
      await within(outfit).findByText(/Feels like 30°F/)
      const times = screen.getByRole('group', { name: 'When are you outside?' })
      fireEvent.change(within(times).getByLabelText('Walk time'), { target: { value: '07:30' } })
      fireEvent.click(within(times).getByRole('button', { name: 'Add' }))
      expect(within(times).getByRole('button', { name: 'Remove 7:30 AM' })).toBeInTheDocument()
      // 7:30 AM has passed (the forecast starts at 8 AM), so today shows right now.
      expect(outfit).toHaveTextContent('Your walks for today are over, so this is for right now.')

      fireEvent.click(within(times).getByRole('button', { name: 'Remove 7:30 AM' }))
      expect(outfit).not.toHaveTextContent('Your walks')
    })

    it('says what is missing when Add is pressed with an incomplete time (2026-11-26)', async () => {
      stubForecast([30, 28, 20, 25, 26, 27])
      renderScreen()
      const times = await screen.findByRole('group', { name: 'When are you outside?' })
      // Safari's time box stays empty until hour, minutes, and AM/PM are all filled in.
      const add = within(times).getByRole('button', { name: 'Add' })
      expect(add).toBeEnabled()
      fireEvent.click(add)
      expect(within(times).getByRole('alert')).toHaveTextContent(
        'Enter a full time, like 5:15 PM: click AM/PM and choose one too.',
      )
      expect(within(times).queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument()
      // Finishing the time clears the message, and Add works.
      fireEvent.change(within(times).getByLabelText('Walk time'), { target: { value: '17:15' } })
      expect(within(times).queryByRole('alert')).not.toBeInTheDocument()
      fireEvent.click(add)
      expect(within(times).getByRole('button', { name: 'Remove 5:15 PM' })).toBeInTheDocument()
      localStorage.clear()
    })

    it('says when a walk time is already in the list instead of quietly ignoring it', async () => {
      stubForecast([30, 28, 20, 25, 26, 27])
      localStorage.setItem('winterGuide.walkTimes', JSON.stringify(['09:50']))
      renderScreen()
      await screen.findByText(/Your walks today/)
      const times = screen.getByRole('group', { name: 'When are you outside?' })
      fireEvent.change(within(times).getByLabelText('Walk time'), { target: { value: '09:50' } })
      expect(within(times).getByRole('button', { name: 'Add' })).toBeDisabled()
      expect(times).toHaveTextContent('9:50 AM is already in your list.')
    })

    it('refuses broken saved walk times', async () => {
      stubForecast([30, 28, 20, 25, 26, 27])
      localStorage.setItem('winterGuide.walkTimes', JSON.stringify(['25:99', 'noon']))
      const outfit = renderScreen()
      expect(await within(outfit).findByText(/Feels like 30°F/)).toBeInTheDocument()
      expect(outfit).not.toHaveTextContent('Your walks')
    })
  })

  describe('demo weather (2026-11-18)', () => {
    afterEach(() => window.history.replaceState(null, '', '/'))

    it('shows sample weather under a clear banner, and never records how it felt', async () => {
      window.history.replaceState(null, '', '/?demo=icy')
      const fetchSpy = vi.fn()
      vi.stubGlobal('fetch', fetchSpy)
      const outfit = renderScreen()
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Demo weather (an icy morning), for showing the app: not the real forecast.',
      )
      // Icy now and again tomorrow, so the warning shows for today and the next days.
      expect(await within(outfit).findAllByText(/Icy sidewalks likely/)).not.toHaveLength(0)
      expect(fetchSpy).not.toHaveBeenCalled()
      expect(within(outfit).queryByText('How did this outfit feel?')).not.toBeInTheDocument()
    })

    it('is off without the demo link', async () => {
      stubForecast([30, 30, 30, 30, 30, 30])
      renderScreen()
      await screen.findByText(/Feels like 30°F/)
      expect(screen.queryByText(/Demo weather/)).not.toBeInTheDocument()
    })
  })

  it('says when the forecast was loaded, and Refresh loads it again', async () => {
    stubForecast([30, 30, 30, 30, 30, 30])
    renderScreen()
    const strip = await screen.findByText(/Updated \d{1,2}:\d{2} (AM|PM)/)
    expect(strip).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    // The forecast stays up while the new one loads, instead of flashing "Checking…".
    expect(screen.getByText('Updating…')).toBeInTheDocument()
    expect(screen.queryByText('Checking the forecast…')).not.toBeInTheDocument()
    await screen.findByText(/Updated \d{1,2}:\d{2} (AM|PM)/)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('refreshes a forecast over 30 minutes old when you come back to the page', async () => {
    stubForecast([30, 30, 30, 30, 30, 30])
    renderScreen()
    await screen.findByText(/Updated \d{1,2}:\d{2} (AM|PM)/)
    fireEvent(window, new Event('focus'))
    expect(fetch).toHaveBeenCalledTimes(1) // Still fresh: nothing to do.
    const realNow = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 31 * 60 * 1000)
    fireEvent(document, new Event('visibilitychange'))
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
    vi.mocked(Date.now).mockRestore()
  })

  describe('sunset (2026-11-22)', () => {
    afterEach(() => localStorage.clear())

    /** Six hours from 8 AM (or another hour) on Jan 20: sunrise 7:12 AM, sunset 4:51 PM. */
    function stubWithSunset(firstHour = 8) {
      const time = [0, 1, 2, 3, 4, 5].map(
        (i) => `2026-01-20T${String(firstHour + i).padStart(2, '0')}:00`,
      )
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            hourly: {
              time,
              apparent_temperature: time.map(() => 30),
              weather_code: time.map(() => 0),
            },
            daily: {
              time: ['2026-01-20'],
              sunrise: ['2026-01-20T07:12'],
              sunset: ['2026-01-20T16:51'],
            },
          }),
        }),
      )
    }

    it('says when it gets dark today', async () => {
      stubWithSunset()
      const outfit = renderScreen()
      expect(await within(outfit).findByText('It gets dark at 4:51 PM.')).toBeInTheDocument()
    })

    it('warns when one of your walks is after dark', async () => {
      stubWithSunset()
      localStorage.setItem('winterGuide.walkTimes', JSON.stringify(['09:50', '17:15']))
      const outfit = renderScreen()
      expect(
        await within(outfit).findByText(
          'Your 5:15 PM walk is after dark (sunset 4:51 PM): wear something bright or reflective.',
        ),
      ).toBeInTheDocument()
    })

    it("says it's dark now before sunrise, not when it gets dark later (2026-11-23)", async () => {
      stubWithSunset(6)
      const outfit = renderScreen()
      expect(
        await within(outfit).findByText(
          "It's dark until sunrise at 7:12 AM: wear something bright or reflective.",
        ),
      ).toBeInTheDocument()
      expect(within(outfit).queryByText(/It gets dark at/)).not.toBeInTheDocument()
    })
  })
})
