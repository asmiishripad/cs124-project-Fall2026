import { afterEach, describe, expect, it, vi } from 'vitest'
import { FETCH_TIMEOUT_MS, fetchJson } from './fetchJson'

describe('fetchJson: messages a person can act on', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('says to check the connection when offline, instead of "Load failed"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Load failed')))
    await expect(fetchJson('https://example.test', 'weather service')).rejects.toThrow(
      "The weather service didn't answer. Check that you're online and try again.",
    )
  })

  it('gives up on a request that never answers, instead of loading forever', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, { signal }: RequestInit) =>
          new Promise((_resolve, reject) =>
            signal?.addEventListener('abort', () => reject(new DOMException('Aborted'))),
          ),
      ),
    )
    const result = fetchJson('https://example.test', 'city search')
    const check = expect(result).rejects.toThrow(
      'The city search took too long to answer. Check your connection and try again.',
    )
    await vi.advanceTimersByTimeAsync(FETCH_TIMEOUT_MS)
    await check
  })

  it('names the service and status when it answers with an error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))
    await expect(fetchJson('https://example.test', 'weather history')).rejects.toThrow(
      'The weather history answered with an error (503).',
    )
  })

  it('explains a reply that is not JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.reject(new SyntaxError('bad')) }),
    )
    await expect(fetchJson('https://example.test', 'weather service')).rejects.toThrow(
      'The weather service sent back something unreadable. Try again in a minute.',
    )
  })
})
