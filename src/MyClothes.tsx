import { useState } from 'react'
import type { ShopCategory } from './AccessoryList'
import CopyLinkButton from './CopyLinkButton'
import OwnJacketForm from './OwnJacketForm'
import WinterReadiness from './WinterReadiness'
import { waterLabel } from './jackets'
import {
  ACCESSORY_TYPES,
  clothesLink,
  hasEstimatedWarmth,
  JACKET_PRESETS,
  JACKET_WARMTH_LEVELS,
  LAYER_TYPES,
  ownedAccessory,
  ownedJacketOfMyOwn,
  ownedLayer,
  starterWardrobe,
  type AccessoryType,
  type JacketWarmth,
  type LayerType,
  type OwnedItem,
} from './wardrobe'
import { canSaveOnThisDevice } from './usePersistentState'
import { formatTemp, useTempUnit, type TempUnit } from './temperature'

const QUICK_START_DETAIL =
  'Adds a winter puffer, a fleece, a hat, and gloves. You can remove any of them.'
const SAVED_NOTE = 'Saved on this device.'
const NOT_SAVED_NOTE =
  "This browser won't let the app save (private browsing?), so it's gone when you close the page."

const GROUPS: { kind: OwnedItem['kind']; title: string }[] = [
  { kind: 'jacket', title: 'Jackets and coats' },
  { kind: 'layer', title: 'Layers' },
  { kind: 'accessory', title: 'Accessories and rain gear' },
]

function itemDetail(item: OwnedItem, unit: TempUnit): string | null {
  if (item.kind !== 'jacket') return null
  const rating = formatTemp(item.ratedToF, unit)
  const warmth = hasEstimatedWarmth(item) ? `about ${rating}` : rating
  return `warm to ${warmth} · ${waterLabel(item.water)}`
}

/** "to 20°F" for a one-tap jacket's warmth level. */
function warmthOf(warmth: JacketWarmth, unit: TempUnit): string {
  const level = JACKET_WARMTH_LEVELS.find((option) => option.value === warmth)
  return level ? `to ${formatTemp(level.ratedToF, unit)}` : ''
}

/** A one-tap jacket is one you didn't pick from the app's list, under the same name. */
function isPresetJacket(item: OwnedItem, label: string): boolean {
  return item.kind === 'jacket' && item.catalogId === null && item.name === label
}

function ownsLayer(items: OwnedItem[], layerType: LayerType): boolean {
  return items.some((item) => item.kind === 'layer' && item.layerType === layerType)
}

function ownsAccessory(items: OwnedItem[], accessoryType: AccessoryType): boolean {
  return items.some((item) => item.kind === 'accessory' && item.accessoryType === accessoryType)
}

/** Your clothes: the list, plus one tap for each jacket, layer, and accessory you own. */
function MyClothes({
  items,
  onChange,
  onShop,
}: {
  items: OwnedItem[]
  onChange: (items: OwnedItem[]) => void
  /** Opens Find winter gear on gloves, boots, or hats, from what the readiness check finds missing. */
  onShop: (category: ShopCategory) => void
}) {
  const [status, setStatus] = useState<string | null>(null)
  const unit = useTempUnit()
  // Which box the last tap was in, so "Added Hat." shows next to the buttons you tapped.
  const [statusGroup, setStatusGroup] = useState<OwnedItem['kind'] | null>(null)
  const [canSave] = useState(canSaveOnThisDevice)

  /** Says what changed and, since clothes save as you go, that it's saved. */
  function report(change: string, group: OwnedItem['kind'] | null) {
    setStatus(`${change} ${canSave ? SAVED_NOTE : NOT_SAVED_NOTE}`)
    setStatusGroup(group)
  }

  function add(item: OwnedItem) {
    onChange([...items, item])
    report(`Added ${item.name}.`, item.kind)
  }

  function remove(item: OwnedItem) {
    onChange(items.filter((owned) => owned.id !== item.id))
    report(`Removed ${item.name}.`, null)
  }

  /** The visible "Added …" line inside the box that was just tapped. */
  function groupStatus(kind: OwnedItem['kind']) {
    if (statusGroup !== kind || status === null) return null
    return (
      <p className="group-status" aria-hidden="true">
        {status}
      </p>
    )
  }

  /** One tap adds a jacket, layer, or accessory; another tap removes it. */
  function toggle(owned: boolean, matches: (item: OwnedItem) => boolean, create: () => OwnedItem) {
    if (owned) {
      const removed = items.filter(matches)
      onChange(items.filter((item) => !matches(item)))
      report(`Removed ${removed[0]?.name ?? 'it'}.`, removed[0]?.kind ?? null)
    } else {
      add(create())
    }
  }

  return (
    <section className="my-clothes">
      <p className="page-intro">
        Tap the jackets, layers, and accessories you own (tap again to remove).{' '}
        <strong>Today's outfit</strong> picks from these every day.
      </p>
      <section className="panel my-clothes-add" aria-labelledby="own-heading">
        {/* Quick start sits beside the heading, so the buttons below don't move when it goes. */}
        <div className="own-heading-row">
          <h2 id="own-heading" className="form-section-title">
            What do you own?
          </h2>
          {items.length === 0 && (
            <button
              type="button"
              className="retry-button"
              aria-describedby="quick-start-detail"
              title={QUICK_START_DETAIL}
              onClick={() => {
                onChange(starterWardrobe())
                report('Added a typical set.', null)
              }}
            >
              Add a typical set
            </button>
          )}
        </div>
        <p id="quick-start-detail" className="visually-hidden">
          {QUICK_START_DETAIL}
        </p>
        <div className="toggle-group tone-jacket" role="group" aria-label="Jackets and coats">
          <h3>Jackets and coats</h3>
          <div className="quick-picks">
            {JACKET_PRESETS.map((preset) => {
              const owned = items.some((item) => isPresetJacket(item, preset.label))
              return (
                <button
                  key={preset.label}
                  type="button"
                  className="fit-button own-toggle"
                  aria-pressed={owned}
                  aria-describedby={`preset-${preset.warmth}-${preset.water}`}
                  onClick={() =>
                    toggle(
                      owned,
                      (item) => isPresetJacket(item, preset.label),
                      () => ownedJacketOfMyOwn(preset.label, preset.warmth, preset.water)!,
                    )
                  }
                >
                  {owned ? '✓ ' : '+ '}
                  {preset.label}
                  <span
                    id={`preset-${preset.warmth}-${preset.water}`}
                    className="own-toggle-detail"
                  >
                    {warmthOf(preset.warmth, unit)}
                  </span>
                </button>
              )
            })}
          </div>
          <details className="more-ways">
            <summary>Not listed? Add your jacket by name</summary>
            <OwnJacketForm onAdd={add} />
          </details>
          {groupStatus('jacket')}
        </div>
        <div className="toggle-group tone-layer" role="group" aria-label="Layers">
          <h3>Layers</h3>
          <div className="quick-picks">
            {LAYER_TYPES.map(({ value, label }) => {
              const owned = ownsLayer(items, value)
              return (
                <button
                  key={value}
                  type="button"
                  className="fit-button own-toggle"
                  aria-pressed={owned}
                  onClick={() =>
                    toggle(
                      owned,
                      (item) => item.kind === 'layer' && item.layerType === value,
                      () => ownedLayer(value),
                    )
                  }
                >
                  {owned ? '✓ ' : '+ '}
                  {label}
                </button>
              )
            })}
          </div>
          {groupStatus('layer')}
        </div>
        <div
          className="toggle-group tone-accessory"
          role="group"
          aria-label="Accessories and rain gear"
        >
          <h3>Accessories and rain gear</h3>
          <div className="quick-picks">
            {ACCESSORY_TYPES.map(({ value, label }) => {
              const owned = ownsAccessory(items, value)
              return (
                <button
                  key={value}
                  type="button"
                  className="fit-button own-toggle"
                  aria-pressed={owned}
                  onClick={() =>
                    toggle(
                      owned,
                      (item) => item.kind === 'accessory' && item.accessoryType === value,
                      () => ownedAccessory(value),
                    )
                  }
                >
                  {owned ? '✓ ' : '+ '}
                  {label}
                </button>
              )
            })}
          </div>
          {groupStatus('accessory')}
        </div>
      </section>
      <section className="panel wardrobe" aria-labelledby="wardrobe-heading">
        <h2 id="wardrobe-heading" className="form-section-title">
          My clothes {items.length > 0 && <span className="count-pill">{items.length}</span>}
        </h2>

        {/* Screen readers hear every change here; sighted users see it beside the tapped box. */}
        <p className={statusGroup === null ? 'wardrobe-status' : 'visually-hidden'} role="status">
          {status}
        </p>
        {items.length === 0 ? (
          <p className="sample-note">
            Nothing here yet. What you tap shows up here, or tap <strong>Add a typical set</strong>.
          </p>
        ) : (
          <>
            <p className="sample-note">
              {canSave
                ? 'Saved on this device as you go, so there is nothing to press.'
                : NOT_SAVED_NOTE}
            </p>
            {GROUPS.map(({ kind, title }) => {
              const group = items.filter((item) => item.kind === kind)
              return (
                <div key={kind} className={`wardrobe-group tone-${kind}`}>
                  <h3>{title}</h3>
                  {group.length === 0 ? (
                    <p className="sample-note">None yet.</p>
                  ) : (
                    <ul>
                      {group.map((item) => (
                        <li key={item.id}>
                          <span>
                            <span className="owned-name">{item.name}</span>
                            {itemDetail(item, unit) && (
                              <span className="owned-detail">{itemDetail(item, unit)}</span>
                            )}
                          </span>
                          <button
                            type="button"
                            className="remove-button"
                            onClick={() => remove(item)}
                            aria-label={`Remove ${item.name}`}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
            <div className="move-clothes">
              <p className="sample-note">
                Each browser keeps its own clothes. To use these in another browser, copy the link
                and open it there.
              </p>
              <CopyLinkButton
                link={clothesLink(items, window.location.origin + window.location.pathname)}
                label="Copy a link to my clothes"
              />
            </div>
          </>
        )}
      </section>
      {items.length > 0 && <WinterReadiness wardrobe={items} onShop={onShop} />}
    </section>
  )
}

export default MyClothes
