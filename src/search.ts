/** Lowercase words, with apostrophes dropped and other punctuation as spaces. */
function searchWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '')
}

/**
 * Whether every typed word starts a word of the name, ignoring case, apostrophes, and hyphens,
 * so "Metropolis", "metro", "mens parka", and "3-in-1" all work. Matching the start of words
 * keeps "mens" from finding "womens". The brand also counts run together, so "llbean" and
 * "ll bean" find L.L.Bean. An empty search matches everything; only symbols, nothing.
 */
export function matchesSearch(name: string, brand: string, search: string): boolean {
  const typed = searchWords(search)
  if (typed.length === 0) return search.trim() === ''
  const nameWords = [...searchWords(name), searchWords(brand).join('')]
  return typed.every((word) => nameWords.some((nameWord) => nameWord.startsWith(word)))
}

/** The id of a gear list's search box ("gear-search-boots"), so "/" can find it. */
export function gearSearchId(category: string): string {
  return `gear-search-${category}`
}
