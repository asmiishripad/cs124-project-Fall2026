import { jacketsMatchingSearch } from './compareJackets'
import ItemSearch from './ItemSearch'
import {
  JACKETS,
  formatUsd,
  jacketCardId,
  jacketName,
  warmthLabel,
  waterLabel,
  type Jacket,
} from './jackets'
import { useTempUnit } from './temperature'

/** The jacket search box's id, so "/" can find it. */
export const JACKET_SEARCH_ID = 'jacket-search-top'

/**
 * Search every jacket from the very top of Find winter gear (Asmii, 2026-11-17), whatever the
 * list's choices; showing a card they hide clears just those choices (2026-11-26). Pressing "/"
 * on the jacket list, Today's outfit, or My clothes jumps here (2026-11-25).
 */
function JacketSearch({
  search,
  onSearchChange,
  onReveal,
}: {
  search: string
  onSearchChange: (search: string) => void
  /** Clears whatever on the list hides this jacket, so its card can be shown. */
  onReveal: (jacket: Jacket) => void
}) {
  const unit = useTempUnit()
  const matches =
    search.trim() === ''
      ? []
      : jacketsMatchingSearch(JACKETS, search).map((jacket) => ({
          key: jacket.id,
          name: jacketName(jacket),
          facts: `about ${formatUsd(jacket.priceUsd)} · warm to ${warmthLabel(jacket, unit)} · ${waterLabel(jacket.water)}`,
          checkedOn: jacket.checkedOn,
          cardId: jacketCardId(jacket),
          reveal: () => onReveal(jacket),
        }))
  return (
    <ItemSearch
      inputId={JACKET_SEARCH_ID}
      label={`Search all ${JACKETS.length} jackets`}
      placeholder="Brand or name, e.g. Columbia or parka"
      plural="jackets"
      hiddenHint="Tap Reset filters there to see its card."
      emptyHint="Try a brand like Columbia or a word like parka."
      search={search}
      onSearchChange={onSearchChange}
      matches={matches}
      shortcutKey="/"
    />
  )
}

export default JacketSearch
