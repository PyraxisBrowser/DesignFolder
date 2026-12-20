export type StoneId = 'travertine' | 'basalt' | 'verde'
export type Side = 'a' | 'b'
export type Theme = 'light' | 'dark'
export type ArmId = 'steel' | 'black'
export type Speed = 33 | 45

export type Stone = {
  id: StoneId
  name: string
  origin: string
  description: Record<Side, string>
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
    description: {
      a: 'Warm, open-pored and banded. The pores are left unfilled, so every plinth has its own pattern of small hollows.',
      b: 'Full of holes and proud of it. No two match. Yours will look like a very old cake.',
    },
    density: 2.45,
    price: 3900,
    leadWeeks: 6,
    swatch: '#cdb68d',
  },
  {
    id: 'basalt',
    name: 'Basalt',
    origin: 'Eifel, Rhineland',
    description: {
      a: 'Dense volcanic stone with a fine grey grain. The heaviest of the three, honed to feel close to slate in the hand.',
      b: 'Used to be lava. Now it sits very still and holds your records up. The heaviest one.',
    },
    density: 2.95,
    price: 4050,
    leadWeeks: 8,
    swatch: '#4a4c4e',
  },
  {
    id: 'verde',
    name: 'Verde Alpi',
    origin: 'Aosta Valley',
    description: {
      a: 'Deep green serpentine marble with pale veins, cut so the veining runs from the top face down over the front edge.',
      b: 'Green, veined, dramatic. The one your friends will touch without asking.',
    },
    density: 2.7,
    price: 4400,
    leadWeeks: 10,
    swatch: '#2f4b3f',
  },
]

export const stoneById = (id: StoneId) => STONES.find((s) => s.id === id)!

/** Plinth in centimetres. The 3D model, the weight and the shelf check all use these. */
export const PLINTH = { w: 46, d: 36, h: 6, corner: 3 }
export const OVERALL = { w: 46, d: 36, h: 16 }
const POCKETS = 1450 // cm³ milled out underneath for the motor, bearing and wiring

export const plinthVolume = () => {
  const { w, d, h, corner } = PLINTH
  return (w * d - (4 - Math.PI) * corner * corner) * h - POCKETS
}
export const plinthWeight = (density: number) => (plinthVolume() * density) / 1000
export const PLY_DENSITY = 0.6
export const PARTS_WEIGHT = 4.9 // platter, arm, motor, feet
export const totalWeight = (s: Stone) => plinthWeight(s.density) + PARTS_WEIGHT

export const eur = (n: number) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

export const ARMS: { id: ArmId; name: string; price: number; color: string }[] = [
  { id: 'steel', name: 'Satin steel', price: 0, color: '#b9bdbe' },
  { id: 'black', name: 'Black', price: 60, color: '#1b1c1e' },
]
export const CARTRIDGE_PRICE = 320

/**
 * Tonearm geometry, in millimetres. Baerwald alignment for an IEC record:
 * the needle is exactly square to the groove at the two null radii.
 */
export const ARM = (() => {
  const L = 230
  const nulls = [66.0, 120.9]
  const d = Math.sqrt(L * L - nulls[0] * nulls[1])
  const offset = Math.asin((nulls[0] + nulls[1]) / (2 * L))
  return { L, d, offset, nulls, outer: 146, inner: 60 }
})()

/** Tracking error in degrees at radius r (mm). */
export const trackingError = (r: number) =>
  ((Math.asin((r * r + ARM.L ** 2 - ARM.d ** 2) / (2 * ARM.L * r)) - ARM.offset) * 180) / Math.PI

/** Angle at the pivot between the spindle and the needle, for a needle at radius r (mm). */
export const armAngle = (r: number) => Math.acos((ARM.d ** 2 + ARM.L ** 2 - r * r) / (2 * ARM.d * ARM.L))

export const RPM: Record<Speed, number> = { 33: 100 / 3, 45: 45 }
/** Groove speed past the needle, metres per second. */
export const grooveSpeed = (r: number, speed: Speed) => (2 * Math.PI * (r / 1000) * RPM[speed]) / 60

export const PARTS = [
  { id: 'record', name: 'Record', a: 'Yours. The platter takes any 12, 10 or 7 inch record.', b: 'Bring your own. This one is ours, and it’s good.' },
  { id: 'platter', name: 'Platter', a: 'Turned aluminium, 30 cm across and 2.1 kg. The dots on the rim stand still when the speed is right.', b: 'Two kilos of spinning metal with dots on. Stare at the dots.' },
  { id: 'arm', name: 'Arm', a: 'One straight tube, 230 mm from pivot to needle. The counterweight unscrews, so any cartridge can be balanced.', b: 'Long, skinny, balanced to the gram. Treat it like a cat.' },
  { id: 'motor', name: 'Motor and belt', a: 'The motor sits apart from the platter. A rubber belt carries the turn and leaves the vibration behind.', b: 'A little motor, a big rubber band. Really. That’s the trick.' },
  { id: 'plinth', name: 'Plinth', a: 'Cut from a single slab, then pocketed from below. Nothing is laminated.', b: 'One rock. We took away the bits that weren’t a record player.' },
  { id: 'feet', name: 'Feet', a: 'Three steel cones on cork. Three points never rock, so there is nothing to shim.', b: 'Three of them, because three legs can’t wobble. Ask a stool.' },
] as const
export type PartId = (typeof PARTS)[number]['id']
