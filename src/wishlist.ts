import { createContext, useContext } from 'react'
import { decodeOrNull } from './compareJackets'
import { ACCESSORIES, accessoryName, type Accessory } from './accessories'
import { JACKETS, jacketName } from './jackets'
import {
  ownedAccessory,
  ownedJacketFromCatalog,
  type AccessoryType,
  type OwnedItem,
} from './wardrobe'

/** One saved item, from either the jackets or the gear lists. */
export interface WishlistEntry {
  id: string
  name: string
  priceUsd: number
}

/** The saved items that still exist in the app, in the order they were saved. */
export function wishlistEntries(ids: string[]): WishlistEntry[] {
  return ids.flatMap((id) => {
    const jacket = JACKETS.find((item) => item.id === id)
    if (jacket) return [{ id, name: jacketName(jacket), priceUsd: jacket.priceUsd }]
    const gear = ACCESSORIES.find((item) => item.id === id)
    if (gear) return [{ id, name: accessoryName(gear), priceUsd: gear.priceUsd }]
    return []
  })
}

/** Which one-tap type a bought item counts as in My clothes and the outfit rules. */
function accessoryTypeOf(gear: Accessory): AccessoryType {
  if (gear.kind === 'boots') return gear.water === 'waterproof' ? 'waterproof-boots' : 'boots'
  return gear.kind
}

/** What a saved item becomes in My clothes once bought, under its real name. */
export function ownedItemFromWishlist(id: string): OwnedItem | null {
  const jacket = JACKETS.find((item) => item.id === id)
  if (jacket) return ownedJacketFromCatalog(jacket)
  const gear = ACCESSORIES.find((item) => item.id === id)
  if (!gear) return null
  return { ...ownedAccessory(accessoryTypeOf(gear)), name: accessoryName(gear) }
}

/** A shared wishlist link ends in "#wishlist=" plus the item ids (Asmii, 2026-11-18). */
const WISHLIST_PREFIX = '#wishlist='

/** A link to these saved items, e.g. for a friend or family member buying a gift. */
export function wishlistLink(ids: string[], pageUrl: string): string {
  return `${pageUrl}${WISHLIST_PREFIX}${ids.map(encodeURIComponent).join(',')}`
}

/**
 * The items a wishlist link carries, skipping unknown, repeated, or broken ones, or null when
 * it isn't a wishlist link or carries nothing the app knows.
 */
export function wishlistFromHash(hash: string): string[] | null {
  if (!hash.startsWith(WISHLIST_PREFIX)) return null
  const known = new Set([...JACKETS, ...ACCESSORIES].map((item) => item.id))
  const ids = [
    ...new Set(
      hash
        .slice(WISHLIST_PREFIX.length)
        .split(',')
        .map(decodeOrNull)
        .filter((id): id is string => id !== null && known.has(id)),
    ),
  ]
  return ids.length > 0 ? ids : null
}

export interface Wishlist {
  ids: string[]
  /** Saves an item, or unsaves it if it's already saved. */
  toggle: (id: string) => void
}

/** The wishlist, shared with every card that has a Save button. */
export const WishlistContext = createContext<Wishlist>({ ids: [], toggle: () => {} })

export function useWishlist(): Wishlist {
  return useContext(WishlistContext)
}
