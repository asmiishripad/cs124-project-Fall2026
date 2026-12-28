/** Long enough for a slow phone connection; short enough that nobody stares at "Checking…". */
export const FETCH_TIMEOUT_MS = 15_000

/**
 * Fetches JSON from one of the weather services, with messages a person can act on. Without
 * this, being offline showed the browser's own words ("Load failed" in Safari), and a request
 * that never answered left "Checking the forecast…" up forever (found 2026-11-23).
 *
 * `service` names it in messages: "weather service", "city search", or "weather history".
 */
export async function fetchJson(url: string, service: string): Promise<unknown> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    let response: Response
    try {
      response = await fetch(url, { signal: controller.signal })
    } catch {
      throw new Error(
        controller.signal.aborted
          ? `The ${service} took too long to answer. Check your connection and try again.`
          : `The ${service} didn't answer. Check that you're online and try again.`,
      )
    }
    if (!response.ok) {
      throw new Error(`The ${service} answered with an error (${response.status}).`)
    }
    try {
      return (await response.json()) as unknown
    } catch {
      throw new Error(`The ${service} sent back something unreadable. Try again in a minute.`)
    }
  } finally {
    window.clearTimeout(timer)
  }
}
