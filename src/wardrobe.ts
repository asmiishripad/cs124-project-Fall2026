import { JACKETS, jacketName, type Jacket, type WaterProtection } from './jackets'

/** How warm a jacket you typed in is, since we can't look it up. */
export type JacketWarmth = 'light' | 'medium' | 'heavy' | 'parka'

export const JACKET_WARMTH_LEVELS: {
  value: JacketWarmth
  label: string
  /** Coldest feels-like °F it keeps you warm in, like the app's own jackets. */
  ratedToF: number
  example: string
}[] = [
  {
    value: 'light',
    label: 'Light',
    ratedToF: 40,
    example: 'thin puffer, fleece jacket, rain shell',
  },
  { value: 'medium', label: 'Medium', ratedToF: 20, example: 'everyday winter puffer' },
  { value: 'heavy', label: 'Heavy', ratedToF: 5, example: 'thick puffer or short parka' },
  { value: 'parka', label: 'Parka', ratedToF: -15, example: 'long, very warm down parka' },
]

/** Common jackets you can add with one tap, without looking up the exact model. */
export const JACKET_PRESETS: {
  label: string
  warmth: JacketWarmth
  water: WaterProtection
}[] = [
  { label: 'Rain shell', warmth: 'light', water: 'waterproof' },
  { label: 'Light jacket', warmth: 'light', water: 'water-resistant' },
  { label: 'Wool coat', warmth: 'medium', water: 'none' },
  { label: 'Winter puffer', warmth: 'medium', water: 'water-resistant' },
  { label: 'Heavy puffer', warmth: 'heavy', water: 'water-resistant' },
  { label: 'Long parka', warmth: 'parka', water: 'water-resistant' },
]

export type LayerType = 'base' | 'sweater' | 'fleece'

export const LAYER_TYPES: { value: LayerType; label: string; extraWarmthF: number }[] = [
  { value: 'base', label: 'Thermal base layer', extraWarmthF: 5 },
  { value: 'sweater', label: 'Sweater or hoodie', extraWarmthF: 8 },
  { value: 'fleece', label: 'Fleece', extraWarmthF: 10 },
]

export type AccessoryType =
  'hat' | 'gloves' | 'mittens' | 'scarf' | 'boots' | 'waterproof-boots' | 'umbrella'

export const ACCESSORY_TYPES: { value: AccessoryType; label: string }[] = [
  { value: 'hat', label: 'Hat' },
  { value: 'gloves', label: 'Gloves' },
  { value: 'mittens', label: 'Mittens' },
  { value: 'scarf', label: 'Scarf or neck gaiter' },
  { value: 'boots', label: 'Winter boots' },
  { value: 'waterproof-boots', label: 'Waterproof boots' },
  { value: 'umbrella', label: 'Umbrella' },
]

export type OwnedJacket = {
  id: string
  kind: 'jacket'
  name: string
  ratedToF: number
  water: WaterProtection
  /** The app's jacket this came from, or null when typed in. */
  catalogId: string | null
}

export type OwnedLayer = { id: string; kind: 'layer'; name: string; layerType: LayerType }

export type OwnedAccessory = {
  id: string
  kind: 'accessory'
  name: string
  accessoryType: AccessoryType
}

export type OwnedItem = OwnedJacket | OwnedLayer | OwnedAccessory

/** Longest name we'll keep for something typed in. */
export const MAX_NAME_LENGTH = 40

/**
 * Longest name a saved item or clothes link may carry. Higher than MAX_NAME_LENGTH because
 * the app's own jacket names run to 56 characters, but low enough to refuse an edited link
 * stuffed with a huge name.
 */
const MAX_SAVED_NAME_LENGTH = 80

/** The first `limit` characters, counting an emoji as one so it is never cut in half. */
function firstCharacters(text: string, limit: number): string {
  return Array.from(text).slice(0, limit).join('')
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function ownedJacketFromCatalog(jacket: Jacket): OwnedJacket {
  return {
    id: newId(),
    kind: 'jacket',
    name: jacketName(jacket),
    ratedToF: jacket.ratedToF,
    water: jacket.water,
    catalogId: jacket.id,
  }
}

/** A jacket typed in by name, or null with no name. Long names are shortened. */
export function ownedJacketOfMyOwn(
  name: string,
  warmth: JacketWarmth,
  water: WaterProtection,
): OwnedJacket | null {
  const trimmed = firstCharacters(name.trim(), MAX_NAME_LENGTH).trim()
  if (trimmed === '') return null
  const level = JACKET_WARMTH_LEVELS.find((option) => option.value === warmth)
  if (!level) return null
  return {
    id: newId(),
    kind: 'jacket',
    name: trimmed,
    ratedToF: level.ratedToF,
    water,
    catalogId: null,
  }
}

/** True unless the jacket came from the app's list with the brand's own rating. */
export function hasEstimatedWarmth(item: OwnedJacket): boolean {
  if (item.catalogId === null) return true
  return JACKETS.find((jacket) => jacket.id === item.catalogId)?.warmthSource !== 'brand'
}

/**
 * Saved clothes keep a copy of a catalog jacket's warmth and water protection from when it was
 * added. This swaps in the app's current numbers, so a correction (like the McMurdo Parka's,
 * 2026-11-10) reaches clothes saved before it. Typed-in jackets are left as they are.
 */
export function withCurrentCatalogData(items: OwnedItem[]): OwnedItem[] {
  return items.map((item) => {
    if (item.kind !== 'jacket' || item.catalogId === null) return item
    const current = JACKETS.find((jacket) => jacket.id === item.catalogId)
    if (!current) return item
    if (current.ratedToF === item.ratedToF && current.water === item.water) return item
    return { ...item, ratedToF: current.ratedToF, water: current.water }
  })
}

export function ownedLayer(layerType: LayerType): OwnedLayer {
  const label = LAYER_TYPES.find((option) => option.value === layerType)?.label ?? 'Layer'
  return { id: newId(), kind: 'layer', name: label, layerType }
}

export function ownedAccessory(accessoryType: AccessoryType): OwnedAccessory {
  const label = ACCESSORY_TYPES.find((option) => option.value === accessoryType)?.label ?? 'Item'
  return { id: newId(), kind: 'accessory', name: label, accessoryType }
}

/**
 * A typical set for trying the screen out; easy to remove afterwards. Its jacket is
 * the one-tap Winter puffer, so that button shows as owned instead of looking unadded.
 */
export function starterWardrobe(): OwnedItem[] {
  const preset = JACKET_PRESETS.find((option) => option.label === 'Winter puffer')
  const puffer = preset && ownedJacketOfMyOwn(preset.label, preset.warmth, preset.water)
  return [
    ...(puffer ? [puffer] : []),
    ownedLayer('fleece'),
    ownedAccessory('hat'),
    ownedAccessory('gloves'),
  ]
}

function isOwnedItem(value: unknown): value is OwnedItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  if (typeof item.id !== 'string' || typeof item.name !== 'string') return false
  if (item.name.trim() === '' || item.name.length > MAX_SAVED_NAME_LENGTH) return false
  if (item.kind === 'jacket') {
    return (
      typeof item.ratedToF === 'number' &&
      Number.isFinite(item.ratedToF) &&
      ['waterproof', 'water-resistant', 'none'].includes(item.water as string) &&
      (item.catalogId === null ||
        (typeof item.catalogId === 'string' && JACKETS.some((j) => j.id === item.catalogId)))
    )
  }
  if (item.kind === 'layer') return LAYER_TYPES.some((option) => option.value === item.layerType)
  if (item.kind === 'accessory') {
    return ACCESSORY_TYPES.some((option) => option.value === item.accessoryType)
  }
  return false
}

/** Checks a saved wardrobe, so an old or broken save can't break the screen. */
export function isWardrobe(value: unknown): value is OwnedItem[] {
  return Array.isArray(value) && value.every(isOwnedItem)
}

/** The start of a link that carries someone's clothes, e.g. "#clothes=…". */
const CLOTHES_LINK_PREFIX = '#clothes='

/**
 * A link that fills in these clothes when opened in another browser on this device (or on any
 * device once the app is online). The clothes ride in the link itself; nothing is uploaded.
 */
export function clothesLink(items: OwnedItem[], pageUrl: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify(items))
  const base64 = btoa(String.fromCharCode(...bytes))
  // URL-safe base64, so the link survives being pasted into chats and address bars.
  const urlSafe = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${pageUrl}${CLOTHES_LINK_PREFIX}${urlSafe}`
}

/** The clothes a link carries, or null when it isn't a clothes link or they can't be read. */
export function clothesFromHash(hash: string): OwnedItem[] | null {
  if (!hash.startsWith(CLOTHES_LINK_PREFIX)) return null
  try {
    const base64 = hash.slice(CLOTHES_LINK_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    const items: unknown = JSON.parse(new TextDecoder().decode(bytes))
    // Same check as saved clothes, so a broken or edited link can't put bad data in the app.
    return isWardrobe(items) && items.length > 0 ? items : null
  } catch {
    return null
  }
}
