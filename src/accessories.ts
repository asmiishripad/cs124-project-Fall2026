import { matchesSearch } from './search'
import { fitLabel, waterLabel, type Fit, type WaterProtection } from './jackets'
import { formatTemp, type TempUnit } from './temperature'

export type AccessoryKind = 'gloves' | 'mittens' | 'boots' | 'hat' | 'scarf'

export interface Accessory {
  id: string
  kind: AccessoryKind
  brand: string
  model: string
  /** null when the listing doesn't say whether it's cut for men or women. */
  fit: Fit | null
  /** Regular list price in US dollars, as shown on the source page. */
  priceUsd: number
  /**
   * Coldest feels-like temperature it keeps you warm in, in °F, or null when no
   * rating or review gives one: the app then says so instead of guessing.
   */
  ratedToF: number | null
  /** 'brand' for a published rating, 'estimate' for our estimate from reviews, null if none. */
  warmthSource: 'brand' | 'estimate' | null
  /** Where an estimate comes from, so anyone can check it. */
  warmthEvidenceUrl?: string
  /** Caveat about the warmth rating, shown next to it. */
  warmthNote?: string
  /** A store's or brand's own warmth label (e.g. evo's "Warmer"), which isn't a temperature. */
  storeWarmthLabel?: string
  /** null when the page makes no claim either way. */
  water: WaterProtection | null
  /** As the source page words it, or null when it isn't stated. */
  insulation: string | null
  /** Where the specs and price were checked. */
  sourceUrl: string
  /** When the specs and price were checked, as YYYY-MM-DD. */
  checkedOn: string
}

export function accessoryName(accessory: Accessory): string {
  const fit = accessory.fit === null ? '' : ` ${fitLabel(accessory.fit)}`
  return `${accessory.brand}${fit} ${accessory.model}`
}

/** The id of a gear item's card in its list, for jumping to it from the search box. */
export function gearCardId(accessory: Accessory): string {
  return `gear-${accessory.id}`
}

/** Whether a gear item's name or kind (e.g. "Mittens") matches the search; see matchesSearch. */
export function accessoryMatchesSearch(accessory: Accessory, search: string): boolean {
  return matchesSearch(
    `${accessoryName(accessory)} ${accessoryKindLabel(accessory)}`,
    accessory.brand,
    search,
  )
}

/** The gear that matches the search, in list order. */
export function accessoriesMatchingSearch(accessories: Accessory[], search: string): Accessory[] {
  return accessories.filter((accessory) => accessoryMatchesSearch(accessory, search))
}

/** "0°F", "about 32°F (estimated from reviews)", or that no rating was found. */
export function accessoryWarmthLabel(accessory: Accessory, unit: TempUnit = 'F'): string {
  if (accessory.ratedToF === null) return 'No warmth rating found'
  const rating = formatTemp(accessory.ratedToF, unit)
  return accessory.warmthSource === 'brand' ? rating : `about ${rating} (estimated from reviews)`
}

/** A rated item, so warmth can be compared without checking for null again. */
export function hasWarmthRating(
  accessory: Accessory,
): accessory is Accessory & { ratedToF: number } {
  return accessory.ratedToF !== null
}

/** "Waterproof", or "Not stated" when the page makes no claim. */
export function accessoryWaterLabel(accessory: Accessory): string {
  return accessory.water === null ? 'Not stated' : waterLabel(accessory.water)
}

export function accessoryInsulationLabel(accessory: Accessory): string {
  return accessory.insulation ?? 'Not stated'
}

export function accessoryKindLabel(accessory: Accessory): string {
  const labels: Record<AccessoryKind, string> = {
    gloves: 'Gloves',
    mittens: 'Mittens',
    boots: 'Boots',
    hat: 'Hat',
    scarf: 'Scarf or gaiter',
  }
  return labels[accessory.kind]
}

/**
 * Real gloves, mittens, boots, hats, and scarves, checked on the brand's or a store's page. Nothing here is
 * filled in from memory: a fact the page doesn't state is null.
 */
export const ACCESSORIES: Accessory[] = [
  {
    id: 'llbean-ultrawarm-mittens-w',
    kind: 'mittens',
    brand: 'L.L.Bean',
    model: 'Ultrawarm Mittens',
    fit: 'women',
    priceUsd: 39.95,
    // Reviewers range from "warm down to 0°F" to "only around freezing"; we use the warmer end.
    ratedToF: 32,
    warmthSource: 'estimate',
    warmthEvidenceUrl: 'https://www.zappos.com/product/review/9867037/page/5',
    warmthNote: 'Some reviewers stayed warm near 0°F; others say they suit only around freezing.',
    water: 'water-resistant',
    insulation: 'PrimaLoft',
    sourceUrl: 'https://www.llbean.com/llb/shop/51469',
    checkedOn: '2026-11-25',
  },
  {
    id: 'black-diamond-guide-gloves',
    kind: 'gloves',
    brand: 'Black Diamond',
    model: 'Guide Gloves',
    fit: 'men',
    priceUsd: 199.95,
    // The brand gives a range, -15°F to 0°F; we use the warmer end so it never overpromises.
    ratedToF: 0,
    warmthSource: 'brand',
    warmthNote: 'Brand range: -15°F to 0°F.',
    water: 'waterproof',
    insulation: '170g PrimaLoft Gold, removable wool-blend liner',
    sourceUrl: 'https://www.blackdiamondequipment.com/products/guide-gloves',
    checkedOn: '2026-11-25',
  },
  {
    id: 'burton-gore-tex-mittens',
    kind: 'mittens',
    brand: 'Burton',
    model: 'GORE-TEX Mittens',
    fit: null,
    priceUsd: 84.95,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warmer',
    water: 'waterproof',
    insulation: 'Thermacore Eco synthetic, removable liner',
    sourceUrl: 'https://burton.com/en-us/products/mens-burton-gore-tex-mittens-103841b-o',
    checkedOn: '2026-11-25',
  },
  {
    id: 'hestra-army-leather-heli-ski-3-finger',
    kind: 'mittens',
    brand: 'Hestra',
    model: 'Army Leather Heli Ski 3-Finger Mittens',
    fit: null,
    priceUsd: 185,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warmer',
    water: 'waterproof',
    insulation: 'Polyester fiberfill',
    sourceUrl: 'https://mtngear.com/hestra-army-leather-heli-ski-3-finger-mitt',
    checkedOn: '2026-11-25',
  },
  {
    id: 'the-north-face-etip-recycled-gloves',
    kind: 'gloves',
    brand: 'The North Face',
    model: 'Etip Recycled Gloves',
    fit: null,
    priceUsd: 45,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warm',
    water: null,
    insulation: 'Fleece',
    sourceUrl:
      'https://tahoemountainsports.com/collections/winter-apparel/products/664134-the-north-face-etip-recycled-glove',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-mountain-classic-fleece-mittens',
    kind: 'mittens',
    brand: 'L.L.Bean',
    model: 'Mountain Classic Fleece Mittens',
    fit: null,
    priceUsd: 29.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: '100% recycled polyester fleece',
    sourceUrl: 'https://www.llbean.com/llb/shop/5874299',
    checkedOn: '2026-11-25',
  },
  {
    id: 'outdoor-research-revolution-undercuff-gore-tex-gloves-m',
    kind: 'gloves',
    brand: 'Outdoor Research',
    model: 'Revolution Undercuff GORE-TEX Gloves',
    fit: 'men',
    priceUsd: 95,
    // The brand shows warmth only as a slider from "Light" to "Extreme", with no temperature.
    ratedToF: null,
    warmthSource: null,
    water: 'waterproof',
    insulation: 'EnduraLoft ECO recycled synthetic, GORE-TEX insert',
    sourceUrl:
      'https://www.outdoorresearch.com/products/mens-revolution-undercuff-gore-tex-gloves-322570',
    checkedOn: '2026-11-25',
  },
  {
    id: 'outdoor-research-revolution-undercuff-gore-tex-gloves-w',
    kind: 'gloves',
    brand: 'Outdoor Research',
    model: 'Revolution Undercuff GORE-TEX Gloves',
    fit: 'women',
    priceUsd: 95,
    // Like the men's: warmth is only a "Light" to "Extreme" slider, with no temperature.
    ratedToF: null,
    warmthSource: null,
    water: 'waterproof',
    insulation: 'EnduraLoft ECO recycled synthetic, GORE-TEX insert',
    sourceUrl:
      'https://www.outdoorresearch.com/products/womens-revolution-undercuff-gore-tex-gloves-322571',
    checkedOn: '2026-11-25',
  },
  {
    // Kept as 'sorel-caribou-boots' so saved wishlists and links still find it.
    id: 'sorel-caribou-boots',
    kind: 'boots',
    brand: 'Sorel',
    model: 'Caribou Boots',
    fit: 'women',
    priceUsd: 250,
    // Sorel's page lists it for "Heavy Snow" with no temperature; the old -40°F came from a
    // store's listing of a different version, so it isn't used (2026-11-25).
    ratedToF: null,
    warmthSource: null,
    water: 'waterproof',
    insulation: 'Removable 9 mm felt liner',
    sourceUrl: 'https://www.sorel.com/p/caribou-womens-winter-boot-1003812.html',
    checkedOn: '2026-11-25',
  },

  {
    id: 'sorel-winter-carnival-boots-w',
    kind: 'boots',
    brand: 'Sorel',
    model: 'Winter Carnival Boots',
    fit: 'women',
    priceUsd: 180,
    ratedToF: -25,
    warmthSource: 'brand',
    water: 'waterproof',
    insulation: 'Removable 6 mm recycled felt inner boot',
    sourceUrl: 'https://www.sorel.com/p/winter-carnival-womens-winter-boot-2084921.html',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-snow-boots-tumbled-leather-m',
    kind: 'boots',
    brand: 'L.L.Bean',
    model: 'Snow Boots with Tumbled Leather',
    fit: 'men',
    priceUsd: 180,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warmest (L.L.Bean scale)',
    water: 'waterproof',
    insulation: 'Removable felt liner with faux fleece',
    sourceUrl: 'https://www.llbean.com/llb/shop/91048',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-storm-chaser-6-w',
    kind: 'boots',
    brand: 'L.L.Bean',
    model: 'Storm Chaser 6 Lace-Up Boots',
    fit: 'women',
    priceUsd: 170,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warmer (L.L.Bean scale)',
    water: 'waterproof',
    insulation: '200 g PrimaLoft, fleece lining',
    sourceUrl: 'https://www.llbean.com/llb/shop/129928',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-snow-sneaker-5-m',
    kind: 'boots',
    brand: 'L.L.Bean',
    model: 'Snow Sneaker 5 Lace-Up Shoes',
    fit: 'men',
    priceUsd: 140,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warmer (L.L.Bean scale)',
    water: 'waterproof',
    insulation: '200 g ColdShield',
    sourceUrl: 'https://www.llbean.com/llb/shop/125939',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-snow-sneaker-5-w',
    kind: 'boots',
    brand: 'L.L.Bean',
    model: 'Snow Sneaker 5 Lace-Up Shoes',
    fit: 'women',
    priceUsd: 140,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warmer (L.L.Bean scale)',
    water: 'waterproof',
    insulation: '200 g ColdShield',
    sourceUrl: 'https://www.llbean.com/llb/shop/125871',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-snow-sneaker-sport-front-zip-w',
    kind: 'boots',
    brand: 'L.L.Bean',
    model: 'Snow Sneaker Sport Front-Zip Mid Boots',
    fit: 'women',
    priceUsd: 140,
    ratedToF: null,
    warmthSource: null,
    storeWarmthLabel: 'Warm (L.L.Bean scale)',
    water: 'waterproof',
    insulation: 'Insulated (half the insulation of its Snow Sneakers, per L.L.Bean)',
    sourceUrl: 'https://www.llbean.com/llb/shop/5806804',
    checkedOn: '2026-11-25',
  },
  {
    id: 'kamik-momentum-l-2-boots-w',
    kind: 'boots',
    brand: 'Kamik',
    model: 'Momentum L 2 Boots',
    fit: 'women',
    priceUsd: 109.95,
    ratedToF: -40,
    warmthSource: 'brand',
    water: 'waterproof',
    insulation: '145 g HEAT-MX fixed liner',
    sourceUrl: 'https://www.rei.com/product/C11665/kamik-momentum-l-2-boots-womens',
    checkedOn: '2026-11-25',
  },
  {
    id: 'kamik-nation-plus-boots-m',
    kind: 'boots',
    brand: 'Kamik',
    model: 'Nation Plus Boots',
    fit: 'men',
    priceUsd: 129.99,
    ratedToF: -40,
    warmthSource: 'brand',
    water: 'waterproof',
    insulation: '145 g HeatMX removable liner',
    sourceUrl: 'https://us.kamik.com/products/nation-plus-mens-winter-boots',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-ragg-wool-hat',
    kind: 'hat',
    brand: 'L.L.Bean',
    model: 'Ragg Wool Hat',
    fit: null,
    priceUsd: 26.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: 'Lambswool with polyester microfleece lining',
    sourceUrl: 'https://www.llbean.com/llb/shop/56488',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-all-weather-beanie',
    kind: 'hat',
    brand: 'L.L.Bean',
    model: 'All-Weather L.L.Beanie',
    fit: null,
    priceUsd: 32.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: 'ColdShield insulation',
    sourceUrl: 'https://www.llbean.com/llb/shop/130304',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-wool-blend-watch-cap',
    kind: 'hat',
    brand: 'L.L.Bean',
    model: 'Wool-Blend Watch Cap',
    fit: null,
    priceUsd: 44.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: '80% merino wool, 20% recycled nylon knit',
    sourceUrl: 'https://www.llbean.com/llb/shop/5809658',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-puffer-bomber-hat',
    kind: 'hat',
    brand: 'L.L.Bean',
    model: 'Puffer Bomber Hat',
    fit: null,
    priceUsd: 54.95,
    ratedToF: null,
    warmthSource: null,
    water: 'water-resistant',
    insulation: 'Down, with fleece lining',
    sourceUrl: 'https://www.llbean.com/llb/shop/5822683',
    checkedOn: '2026-11-25',
  },
  {
    id: 'carhartt-a18-watch-cap-beanie',
    kind: 'hat',
    brand: 'Carhartt',
    model: 'Iconic A18 Watch Cap Beanie',
    fit: null,
    priceUsd: 19.99,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: '100% acrylic rib knit',
    sourceUrl: 'https://www.carhartt.com/product/A18-BLKOS',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-performance-neck-gaiter',
    kind: 'scarf',
    brand: 'L.L.Bean',
    model: 'Performance Neck Gaiter, Fleece-Lined',
    fit: null,
    priceUsd: 26.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: 'Fleece-lined; 88% recycled polyester, 12% spandex',
    sourceUrl: 'https://www.llbean.com/llb/shop/127834',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-sherpa-gaiter',
    kind: 'scarf',
    brand: 'L.L.Bean',
    model: 'Sherpa Gaiter',
    fit: null,
    priceUsd: 32.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: 'Sherpa fleece, 100% recycled polyester',
    sourceUrl: 'https://www.llbean.com/llb/shop/130308',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-irish-lambswool-scarf',
    kind: 'scarf',
    brand: 'L.L.Bean',
    model: 'Irish Lambswool Scarf',
    fit: null,
    priceUsd: 59.95,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: '100% wool',
    sourceUrl: 'https://www.llbean.com/llb/shop/79624',
    checkedOn: '2026-11-25',
  },
  {
    id: 'llbean-signature-wool-scarf-w',
    kind: 'scarf',
    brand: 'L.L.Bean',
    model: 'Signature Wool Scarf, Plaid',
    fit: 'women',
    priceUsd: 99,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: '100% wool',
    sourceUrl: 'https://www.llbean.com/llb/shop/1000010286',
    checkedOn: '2026-11-16',
  },
  {
    id: 'smartwool-thermal-merino-reversible-neck-gaiter',
    kind: 'scarf',
    brand: 'Smartwool',
    model: 'Thermal Merino Reversible Neck Gaiter',
    fit: null,
    priceUsd: 32,
    ratedToF: null,
    warmthSource: null,
    water: null,
    insulation: '100% merino wool, double-layered',
    sourceUrl:
      'https://www.smartwool.com/en-us/products/thermal-merino-reversible-neck-gaiter-sw017071',
    checkedOn: '2026-11-25',
  },
]
