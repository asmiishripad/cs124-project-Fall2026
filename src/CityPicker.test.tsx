import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CityPicker from './CityPicker'
import { stubLocation } from './test-helpers'
import { CHAMPAIGN } from './place'

function renderPicker(onChoose = vi.fn()) {
  render(<CityPicker current={CHAMPAIGN} onChoose={onChoose} onClose={vi.fn()} />)
  return onChoose
}

function search(name: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search for a city' }), {
    target: { value: name },
  })
}

describe('CityPicker', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('says so when no city matches the search', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }))
    renderPicker()
    search('Zzxq')
    expect(await screen.findByText('No cities match "Zzxq".')).toBeInTheDocument()
  })

  it('explains a failed search instead of showing nothing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))
    renderPicker()
    search('Chicago')
    expect(await screen.findByText("Couldn't search for cities. Try again.")).toBeInTheDocument()
  })

  it('uses your location, rounded to about a kilometre', async () => {
    stubLocation({ latitude: 40.116412, longitude: -88.243367 })
    const onChoose = renderPicker()
    fireEvent.click(screen.getByRole('button', { name: '📍 Use my location' }))
    await waitFor(() => expect(onChoose).toHaveBeenCalled())
    expect(onChoose).toHaveBeenCalledWith({
      name: 'your location',
      label: 'Your location',
      latitude: 40.12,
      longitude: -88.24,
    })
  })

  it('suggests searching instead when location is declined', async () => {
    stubLocation('declined')
    const onChoose = renderPicker()
    fireEvent.click(screen.getByRole('button', { name: '📍 Use my location' }))
    expect(
      await screen.findByText(/Location is turned off or was declined\. Search for your city/),
    ).toBeInTheDocument()
    expect(onChoose).not.toHaveBeenCalled()
  })

  it("doesn't offer Back to Champaign when Champaign is already chosen", () => {
    renderPicker()
    expect(screen.queryByRole('button', { name: 'Back to Champaign' })).not.toBeInTheDocument()
  })
})
