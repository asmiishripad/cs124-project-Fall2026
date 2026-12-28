import { describe, expect, it } from 'vitest'
import { ownedItemFromWishlist, wishlistEntries, wishlistFromHash, wishlistLink } from './wishlist'
import { ACCESSORIES } from './accessories'
import { JACKETS } from './jackets'
import { isWardrobe } from './wardrobe'

describe('wishlist', () => {
  it('lists saved jackets and gear with names and prices, skipping anything no longer in the app', () => {
    expect(
      wishlistEntries(['sorel-caribou-boots', 'gone-from-the-app', 'llbean-ragg-wool-hat']),
    ).toEqual([
      { id: 'sorel-caribou-boots', name: "Sorel Women's Caribou Boots", priceUsd: 250 },
      { id: 'llbean-ragg-wool-hat', name: 'L.L.Bean Ragg Wool Hat', priceUsd: 26.95 },
    ])
  })

  it('turns bought gear into clothes the outfit rules understand, under its real name', () => {
    expect(ownedItemFromWishlist('sorel-caribou-boots')).toMatchObject({
      kind: 'accessory',
      accessoryType: 'waterproof-boots',
      name: "Sorel Women's Caribou Boots",
    })
    expect(ownedItemFromWishlist('burton-gore-tex-mittens')).toMatchObject({
      accessoryType: 'mittens',
    })
    expect(ownedItemFromWishlist('the-north-face-mcmurdo-parka-men')).toMatchObject({
      kind: 'jacket',
      catalogId: 'the-north-face-mcmurdo-parka-men',
    })
    expect(ownedItemFromWishlist('gone-from-the-app')).toBeNull()
  })

  it('turns every jacket and piece of gear into clothes that pass the saved-clothes check', () => {
    // Saved clothes are checked on load; an item that fails (say, a name over the length
    // limit) would make the whole saved wardrobe be thrown away.
    const bought = [...JACKETS, ...ACCESSORIES].map((item) => ownedItemFromWishlist(item.id))
    expect(isWardrobe(bought)).toBe(true)
  })

  it('carries saved items through a link and back', () => {
    const ids = ['sorel-caribou-boots', 'the-north-face-mcmurdo-parka-men']
    const link = wishlistLink(ids, 'http://localhost:5173/')
    expect(link).toBe(
      'http://localhost:5173/#wishlist=sorel-caribou-boots,the-north-face-mcmurdo-parka-men',
    )
    expect(wishlistFromHash(link.slice(link.indexOf('#')))).toEqual(ids)
  })

  it('ignores unknown, repeated, and broken items, and other links', () => {
    expect(
      wishlistFromHash('#wishlist=sorel-caribou-boots,nope,sorel-caribou-boots,%E0%A4%A'),
    ).toEqual(['sorel-caribou-boots'])
    expect(wishlistFromHash('#wishlist=nope')).toBeNull()
    expect(wishlistFromHash('#compare=sorel-caribou-boots')).toBeNull()
    expect(wishlistFromHash('')).toBeNull()
  })
})
