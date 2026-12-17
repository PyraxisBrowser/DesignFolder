export type StoneId = 'travertine' | 'basalt' | 'verde'

export type Stone = {
  id: StoneId
  name: string
  origin: string
  description: string
  density: number // g/cm³
  price: number // EUR
  leadWeeks: number
  swatch: string
}

export const STONES: Stone[] = [
  {
    id: 'travertine',
    name: 'Travertine',
    origin: 'Tivoli, Lazio',
    description: 'Warm, open-pored and banded. The pores are left unfilled, so every base has its own pattern of small hollows.',
    density: 2.45,
    price: 1180,
    leadWeeks: 4,
    swatch: '#d8c8ac',
  },
  {
    id: 'basalt',
    name: 'Basalt',
    origin: 'Eifel, Rhineland',
    description: 'Dense volcanic stone with a fine grey grain. Honed rather than polished, it feels close to slate in the hand.',
    density: 2.95,
    price: 1240,
    leadWeeks: 6,
    swatch: '#4a4c4e',
  },
  {
    id: 'verde',
    name: 'Verde Alpi',
    origin: 'Aosta Valley',
    description: 'Deep green serpentine marble with pale veins. Each block is cut so a vein runs through the base.',
    density: 2.7,
    price: 1460,
    leadWeeks: 8,
    swatch: '#2f4b3f',
  },
]

/** Base profile in centimetres: [radius, height]. Used for the 3D lathe and the weight. */
export const BASE_PROFILE: [number, number][] = [
  [0, 0],
  [6.6, 0],
  [7.6, 0.5],
  [8, 1.8],
  [8, 10.2],
  [7.5, 12.6],
  [6.2, 13.7],
  [1.6, 14.2],
  [0, 14.2],
]

const BORE_RADIUS = 0.8

/** Volume of the turned base, minus the cable bore, in cm³. */
export function baseVolume() {
  let v = 0
  for (let i = 1; i < BASE_PROFILE.length; i++) {
    const [r1, h1] = BASE_PROFILE[i - 1]
    const [r2, h2] = BASE_PROFILE[i]
    const h = h2 - h1
    if (h <= 0) continue
    v += (Math.PI * h * (r1 * r1 + r1 * r2 + r2 * r2)) / 3
  }
  return v - Math.PI * BORE_RADIUS * BORE_RADIUS * 14.2
}

export const PARTS_WEIGHT_KG = 0.62 // shade, stem, ring, cable

export const weightFor = (s: Stone) => (baseVolume() * s.density) / 1000 + PARTS_WEIGHT_KG

export const eur = (n: number) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

export type LightLevel = 0 | 1 | 2 | 3
export const LEVELS = [
  { level: 0 as const, label: 'Off' },
  { level: 1 as const, label: 'Low' },
  { level: 2 as const, label: 'Medium' },
  { level: 3 as const, label: 'Full' },
]

export const PARTS = [
  { id: 'shade', name: 'Shade', detail: 'Mouth-blown opal glass, 26 cm across. Diffuses the bulb with no hot spot.' },
  { id: 'bulb', name: 'Bulb', detail: 'E14 LED, 2700 K, 470 lumens. Replaceable without tools.' },
  { id: 'stem', name: 'Stem', detail: 'Bead-blasted stainless steel, threaded into a brass insert in the stone.' },
  { id: 'ring', name: 'Dimmer ring', detail: 'Touch the ring to step through three levels and off.' },
  { id: 'base', name: 'Base', detail: 'Turned from a single block on a lathe, then honed by hand.' },
] as const
export type PartId = (typeof PARTS)[number]['id']
