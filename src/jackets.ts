import { formatTemp, type TempUnit } from './temperature'
export type WaterProtection = 'waterproof' | 'water-resistant' | 'none'
export type Insulation = 'down' | 'synthetic'
export type JacketLength = 'hip' | 'thigh' | 'knee'
export type Fit = 'men' | 'women'
export type Style = 'sporty' | 'casual' | 'dressy'

export interface Jacket {
  id: string
  brand: string
  fit: Fit
  model: string
  /** Regular list price in US dollars; sales are often much lower. */
  priceUsd: number
  /** Caveat about the price, shown next to it. */
  priceNote?: string
  /** Coldest feels-like temperature the jacket keeps you warm in, in °F. */
  ratedToF: number
  /** Caveat about the warmth rating, shown next to it (e.g. a brand claim we don't use). */
  warmthNote?: string
  /** 'brand' when the brand publishes a rating; 'estimate' when it is our estimate. */
  warmthSource: 'brand' | 'estimate'
  insulation: Insulation
  /** Down fill power, or null for synthetic insulation or when it isn't published. */
  fillPower: number | null
  water: WaterProtection
  length: JacketLength
  /** Looks it suits, our judgment from product photos and descriptions. */
  styles: Style[]
  /** Where the specs and price were checked. */
  sourceUrl: string
  /** When the specs and price were checked, as YYYY-MM-DD. */
  checkedOn: string
}

export function fitLabel(fit: Fit): string {
  return fit === 'men' ? "Men's" : "Women's"
}

/**
 * "October 2026" or "October and November 2026": when a set of items was checked, from their
 * own checkedOn dates, so the wording can't fall behind the data.
 */
export function checkedMonths(dates: string[]): string {
  const months = [...new Set(dates.map((date) => date.slice(0, 7)))].sort()
  const names = months.map((month) =>
    new Date(`${month}-15T12:00:00`).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    }),
  )
  // "October 2026 and November 2026" reads better as "October and November 2026".
  const years = new Set(months.map((month) => month.slice(0, 4)))
  const short =
    years.size === 1
      ? names.map((name, i) => (i < names.length - 1 ? name.split(' ')[0] : name))
      : names
  return short.length <= 2
    ? short.join(' and ')
    : `${short.slice(0, -1).join(', ')}, and ${short.at(-1)}`
}

/** After this many days, a price may well have changed, so the app says so (Asmii, 2026-11-16). */
const PRICE_STALE_AFTER_DAYS = 30

/**
 * When a price was checked, as "checked Nov 16", and whether it's old enough that it may have
 * changed. Prices change daily with sales, so the app shows their age instead of claiming
 * they're current.
 */
export function priceAge(checkedOn: string, today: Date): { label: string; stale: boolean } {
  const checked = new Date(`${checkedOn}T12:00:00`)
  const days = (today.getTime() - checked.getTime()) / (24 * 60 * 60 * 1000)
  const date = checked.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return { label: `checked ${date}`, stale: days > PRICE_STALE_AFTER_DAYS }
}

/** "$1,950" rather than "$1950", and "$54.90" rather than "$54.9" when there are cents. */
export function formatUsd(amount: number): string {
  const cents = Number.isInteger(amount) ? 0 : 2
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: cents, maximumFractionDigits: cents })}`
}

/** The id of a jacket's card in the list below, for jumping to it. */
export function jacketCardId(jacket: Jacket): string {
  return `jacket-${jacket.id}`
}

export function jacketName(jacket: Jacket): string {
  return `${jacket.brand} ${fitLabel(jacket.fit)} ${jacket.model}`
}

export function warmthLabel(jacket: Jacket, unit: TempUnit = 'F'): string {
  const rating = formatTemp(jacket.ratedToF, unit)
  return jacket.warmthSource === 'brand' ? rating : `about ${rating}`
}

export function waterLabel(water: WaterProtection): string {
  if (water === 'waterproof') return 'Waterproof'
  if (water === 'water-resistant') return 'Water-resistant'
  return 'Not water-resistant'
}

export function insulationLabel(jacket: Jacket): string {
  if (jacket.insulation === 'synthetic') return 'Synthetic'
  return jacket.fillPower === null ? 'Down' : `${jacket.fillPower}-fill down`
}

export type WarmthBand = 'mild' | 'cold' | 'very-cold' | 'extreme'

/** Groups jackets by the weather they're made for, so the list can be scanned by colour. */
export function warmthBand(jacket: Jacket): WarmthBand {
  if (jacket.ratedToF >= 25) return 'mild'
  if (jacket.ratedToF >= 10) return 'cold'
  if (jacket.ratedToF > -10) return 'very-cold'
  return 'extreme'
}

export const WARMTH_BAND_LABELS: Record<WarmthBand, string> = {
  mild: 'Mild days',
  cold: 'Cold days',
  'very-cold': 'Very cold',
  extreme: 'Extreme cold',
}

/** Feels-like temperature (°F) where nobody needs a winter jacket. */
const NO_JACKET_NEEDED_F = 60

/**
 * Warmth per dollar: degrees of cold the jacket covers below 60°F, per $100.
 * Higher is better value.
 */
export function valueScore(jacket: Jacket): number {
  return ((NO_JACKET_NEEDED_F - jacket.ratedToF) / jacket.priceUsd) * 100
}

export function lengthLabel(length: JacketLength): string {
  if (length === 'hip') return 'Hip length'
  return length === 'thigh' ? 'Thigh length' : 'Knee length'
}

const CHECKED_ON = '2026-10-14'

/** checkedOn defaults to the first full check; a later recheck gives its own date. */
type JacketSpec = Omit<Jacket, 'id' | 'fit' | 'checkedOn'> & { checkedOn?: string }

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function jacket(fit: Fit, spec: JacketSpec): Jacket {
  return {
    ...spec,
    fit,
    id: `${slug(`${spec.brand} ${spec.model}`)}-${fit}`,
    checkedOn: spec.checkedOn ?? CHECKED_ON,
  }
}

/**
 * Real men's and women's jackets, checked against retailer and brand listings.
 * Canada Goose and Lands' End publish temperature ratings we use (Lands' End's from its own
 * testing, as a range whose colder end is what the coat is made for); the others are our
 * estimates from the insulation, fill, and length, labeled as estimates in the app.
 */
export const JACKETS: Jacket[] = [
  jacket('men', {
    brand: 'Amazon Essentials',
    model: 'Heavyweight Hooded Puffer',
    styles: ['casual'],
    priceUsd: 60,
    priceNote: 'Often on sale for much less',
    ratedToF: 30,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://hip2save.com/?p=11013420',
  }),
  jacket('women', {
    brand: 'Amazon Essentials',
    model: 'Heavyweight Hooded Puffer Coat',
    styles: ['casual'],
    priceUsd: 74,
    priceNote: 'Often on sale for much less',
    ratedToF: 30,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://abc11.com/14145262',
  }),
  jacket('men', {
    brand: 'Uniqlo',
    model: 'Ultra Light Down Jacket',
    styles: ['casual', 'sporty'],
    priceUsd: 89.9,
    ratedToF: 40,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 750,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.uniqlo.com/us/en/men/outerwear-and-blazers/ultra-light-down',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Uniqlo',
    model: 'Ultra Light Down Jacket',
    styles: ['casual', 'sporty'],
    priceUsd: 69.9,
    ratedToF: 40,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 750,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.uniqlo.com/us/en/products/E460914-000/00',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Uniqlo',
    model: 'Seamless Down Parka',
    styles: ['casual', 'dressy'],
    priceUsd: 179.9,
    ratedToF: 20,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.uniqlo.com/us/en/products/E486176-000/00',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Uniqlo',
    model: 'Seamless Down Parka',
    styles: ['casual', 'dressy'],
    priceUsd: 179.9,
    ratedToF: 20,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.uniqlo.com/us/en/products/E478577-000/00',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Columbia',
    model: 'Powder Lite II Hooded Jacket',
    styles: ['sporty'],
    priceUsd: 165,
    ratedToF: 20,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.columbia.com/p/mens-powder-lite-ii-hooded-jacket-2086941.html',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Columbia',
    model: 'Powder Lite II Hooded Jacket',
    styles: ['sporty'],
    priceUsd: 165,
    ratedToF: 20,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl:
      'https://www.columbia.com/p/womens-powder-lite-ii-hooded-jacket-%7C-278-%7C-s-195981271386.html',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Patagonia',
    model: 'Down Sweater',
    styles: ['sporty', 'casual'],
    priceUsd: 289,
    ratedToF: 30,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 800,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.patagonia.com/product/mens-down-sweater-insulated-jacket/84675.html',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Patagonia',
    model: 'Down Sweater',
    styles: ['sporty', 'casual'],
    priceUsd: 289,
    ratedToF: 30,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 800,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.patagonia.com/product/womens-down-sweater-insulated-jacket/84684.html',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'The North Face',
    model: '1996 Retro Nuptse Jacket',
    styles: ['casual'],
    priceUsd: 380,
    ratedToF: 10,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 700,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl:
      'https://www.thenorthface.com/en-us/p/mens/mens-jackets-and-vests/mens-insulated-and-down-300771/mens-1996-retro-nuptse-jacket-NF0A3C8D',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'The North Face',
    model: '1996 Retro Nuptse Jacket',
    styles: ['casual'],
    priceUsd: 380,
    priceNote: '$320–380 depending on color',
    ratedToF: 10,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 700,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl:
      'https://www.thenorthface.com/shop/womens-1996-retro-nuptse-jacket-nf0a3xeo?variationId=JK3',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'The North Face',
    model: 'McMurdo Parka',
    styles: ['casual'],
    priceUsd: 450,
    // Was -10°F; the confidence accuracy check (2026-11-10) found a reviewer and a buyer who
    // both put its limit at about 10°F without extra layers underneath.
    ratedToF: 10,
    warmthNote: 'Reviewers say it keeps you warm to about 10°F without extra layers',
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 600,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl:
      'https://www.thenorthface.com/en-us/p/mens/mens-jackets-and-vests/mens-parkas-300775/mens-mcmurdo-parka-NF0A5GJF',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'The North Face',
    model: 'Arctic Parka GTX',
    styles: ['casual', 'dressy'],
    priceUsd: 600,
    priceNote: "The women's counterpart to the McMurdo",
    ratedToF: -10,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 600,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.hibbett.com/the-north-face-womens-arctic-parka-gtx/1648H.html',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'L.L.Bean',
    model: 'Maine Mountain Parka',
    styles: ['casual'],
    priceUsd: 400,
    ratedToF: -20,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 650,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.llbean.com/llb/shop/118939',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'L.L.Bean',
    model: 'Maine Mountain Parka',
    styles: ['casual'],
    priceUsd: 400,
    ratedToF: -20,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 650,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.llbean.com/llb/shop/118914',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'REI Co-op',
    model: '650 Down Jacket',
    styles: ['casual', 'sporty'],
    priceUsd: 129,
    priceNote: 'Often on sale for much less',
    ratedToF: 40,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 650,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.rei.com/product/221639/rei-co-op-650-down-jacket-mens',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'REI Co-op',
    model: '650 Down Jacket',
    styles: ['casual', 'sporty'],
    priceUsd: 129,
    priceNote: 'Often on sale for much less',
    ratedToF: 40,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 650,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.rei.com/product/221539/rei-co-op-650-down-jacket-womens',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Columbia',
    model: 'Puffect II Insulated Jacket',
    styles: ['casual'],
    priceUsd: 180,
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl: 'https://www.columbia.com/p/puffect-ii-jacket-%7C-258-%7C-m-195979391171.html',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Columbia',
    model: 'Puffect Mid Hooded Jacket',
    styles: ['casual'],
    priceUsd: 200,
    ratedToF: 10,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'thigh',
    priceNote: 'REI no longer sells it; Columbia lists it on sale for about $105–140',
    sourceUrl: 'https://www.columbia.com/p/womens-puffect-mid-hooded-jacket-1864791.html',
    checkedOn: '2026-11-16',
  }),
  jacket('women', {
    brand: 'Lululemon',
    model: 'Wunder Puff Jacket',
    styles: ['casual', 'sporty'],
    priceUsd: 348,
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 600,
    water: 'water-resistant',
    length: 'hip',
    sourceUrl:
      'https://shop.lululemon.com/p/jackets-and-hoodies-jackets/Wunder-Puff-Jacket/_/prod9490219',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Marmot',
    model: 'Montreal Coat',
    styles: ['dressy', 'casual'],
    priceUsd: 300,
    ratedToF: 0,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 700,
    water: 'water-resistant',
    length: 'thigh',
    sourceUrl: 'https://www.gearx.com/products/marmot-montreal-coat-womens-f24-xe9go',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Patagonia',
    model: 'Tres 3-in-1 Parka',
    styles: ['casual', 'dressy'],
    priceUsd: 699,
    priceNote: 'The waterproof shell and down liner also work as separate jackets',
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 700,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.patagonia.com/shop/mens/jackets-vests/3-in-1',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Patagonia',
    model: 'Tres 3-in-1 Parka',
    styles: ['casual', 'dressy'],
    priceUsd: 699,
    priceNote: 'The waterproof shell and down liner also work as separate jackets',
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 700,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.patagonia.com/shop/womens/jackets-vests',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Columbia',
    model: 'Bugaboo II Fleece Interchange Jacket',
    styles: ['sporty', 'casual'],
    priceUsd: 210,
    priceNote: 'Waterproof shell with a zip-out fleece; often on sale',
    ratedToF: 25,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'waterproof',
    length: 'hip',
    sourceUrl:
      'https://www.columbia.com/p/womens-bugaboo-ii-fleece-interchange-jacket-1799241.html',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Columbia',
    model: 'Whirlibird IV Interchange Jacket',
    styles: ['sporty', 'casual'],
    priceUsd: 230,
    priceNote: 'Waterproof shell with a zip-out insulated liner; often on sale',
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'waterproof',
    length: 'hip',
    sourceUrl: 'https://joessportinggoods.com/products/1-157981-whirlibird-iv-interchg-jkt-reg',
    checkedOn: '2026-11-16',
  }),
  jacket('women', {
    brand: 'Columbia',
    model: 'Pike Lake II Long Jacket',
    styles: ['casual'],
    priceUsd: 200,
    priceNote: 'Often on sale for $100–120',
    ratedToF: 5,
    warmthSource: 'estimate',
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'knee',
    sourceUrl: 'https://joessportinggoods.com/products/1-174106-w-pike-lake-ii-long-jkt',
    checkedOn: '2026-11-26',
  }),
  jacket('men', {
    brand: 'REI Co-op',
    model: 'Stormhenge 850 Down Hybrid Jacket',
    styles: ['sporty', 'casual'],
    priceUsd: 279,
    priceNote: 'Discontinued, so often on clearance',
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 850,
    water: 'waterproof',
    length: 'hip',
    sourceUrl:
      'https://www.rei.com/product/234790/rei-co-op-stormhenge-850-down-hybrid-jacket-mens',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'REI Co-op',
    model: 'Stormhenge 850 Down Hybrid Jacket',
    styles: ['sporty', 'casual'],
    priceUsd: 279,
    priceNote: 'Discontinued, so often on clearance',
    ratedToF: 15,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 850,
    water: 'waterproof',
    length: 'hip',
    sourceUrl:
      'https://www.rei.com/product/234696/rei-co-op-stormhenge-850-down-hybrid-jacket-womens',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'The North Face',
    model: 'Metropolis Parka',
    styles: ['dressy', 'casual'],
    priceUsd: 340,
    ratedToF: 20,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 550,
    water: 'water-resistant',
    length: 'knee',
    sourceUrl:
      'https://www.thenorthface.com/en-us/p/womens/womens-jackets-and-vests/womens-parkas-327273/womens-metropolis-parka-NF0A5GDS',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'L.L.Bean',
    model: 'Baxter State Parka',
    styles: ['casual'],
    priceUsd: 330,
    ratedToF: -5,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: null,
    water: 'water-resistant',
    length: 'thigh',
    sourceUrl: 'https://www.llbean.com/llb/shop/130071',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Aritzia',
    model: 'Super Puff Long',
    styles: ['dressy', 'casual'],
    priceUsd: 375,
    ratedToF: -15,
    warmthNote: 'Aritzia claims -40°F, but no independent test backs it; this is our estimate',
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 800,
    water: 'water-resistant',
    length: 'knee',
    sourceUrl: 'https://www.aritzia.com/us/en/product/the-super-puff™-long/126654053.html',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Patagonia',
    model: 'Jackson Glacier Jacket',
    styles: ['casual', 'dressy'],
    priceUsd: 519,
    ratedToF: 20,
    warmthSource: 'estimate',
    insulation: 'down',
    fillPower: 700,
    water: 'waterproof',
    length: 'hip',
    sourceUrl:
      'https://www.patagonia.com/product/mens-jackson-glacier-waterproof-down-jacket/27921.html',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: 'Canada Goose',
    model: 'Expedition Parka',
    styles: ['dressy', 'casual'],
    priceUsd: 1895,
    ratedToF: -22,
    warmthSource: 'brand',
    insulation: 'down',
    fillPower: 625,
    water: 'water-resistant',
    length: 'thigh',
    sourceUrl: 'https://www.canadagoose.com/en-us/products/expedition-parka-2051m',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: 'Canada Goose',
    model: 'Expedition Parka',
    styles: ['dressy', 'casual'],
    priceUsd: 1895,
    ratedToF: -22,
    warmthSource: 'brand',
    insulation: 'down',
    fillPower: 625,
    water: 'water-resistant',
    length: 'thigh',
    sourceUrl: 'https://www.canadagoose.com/en-us/products/expedition-parka-2051wcd',
    checkedOn: '2026-11-25',
  }),
  // Lands' End publishes a tested range for each coat; the colder end is what it's made for
  // ("suited to temperatures down to 3 degrees below"), and the card shows the whole range.
  jacket('women', {
    brand: "Lands' End",
    model: 'Expedition Down Waterproof Winter Parka',
    styles: ['casual'],
    priceUsd: 349.95,
    priceNote: 'Often on sale with a code',
    ratedToF: -3,
    warmthSource: 'brand',
    warmthNote: "Lands' End range: -3°F to 25°F, from its own testing",
    insulation: 'down',
    fillPower: 600,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl:
      'https://www.landsend.com/products/womens-expedition-down-waterproof-winter-parka/id_367552',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: "Lands' End",
    model: 'Expedition Waterproof Down Parka',
    styles: ['casual'],
    priceUsd: 359.95,
    priceNote: 'Often on sale with a code',
    ratedToF: -3,
    warmthSource: 'brand',
    warmthNote: "Lands' End range: -3°F to 25°F, from its own testing",
    insulation: 'down',
    fillPower: 600,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.landsend.com/products/mens-expedition-waterproof-down-parka/id_368990',
    checkedOn: '2026-11-25',
  }),
  jacket('women', {
    brand: "Lands' End",
    model: 'FeatherFree Cozy Fleece Lined Winter Coat',
    styles: ['dressy', 'casual'],
    priceUsd: 249.95,
    priceNote: 'Often on sale with a code',
    ratedToF: -5,
    warmthSource: 'brand',
    warmthNote: "Lands' End range: -5°F to 24°F, from its own testing",
    insulation: 'synthetic',
    fillPower: null,
    water: 'water-resistant',
    length: 'thigh',
    sourceUrl:
      'https://www.landsend.com/products/womens-insulated-cozy-fleece-lined-winter-coat/id_380724',
    checkedOn: '2026-11-25',
  }),
  jacket('men', {
    brand: "Lands' End",
    model: 'Squall Waterproof Insulated Parka',
    styles: ['casual'],
    priceUsd: 229.95,
    priceNote: 'Often on sale with a code',
    ratedToF: 6,
    warmthSource: 'brand',
    warmthNote: "Lands' End range: 6°F to 31°F, from its own testing",
    insulation: 'synthetic',
    fillPower: null,
    water: 'waterproof',
    length: 'thigh',
    sourceUrl: 'https://www.landsend.com/products/mens-squall-waterproof-insulated-parka/id_380695',
    checkedOn: '2026-11-25',
  }),
]
