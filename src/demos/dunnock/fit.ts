/** Bike fit and drawing geometry. Millimetres and degrees, rear wheel hub as the origin, y up. */
export type Pt = [x: number, y: number]

export const HEIGHT = { min: 150, max: 200 }
export const SIZES = [
  { id: 'XS', from: 148, to: 160, st: 420, stack: 560, reach: 365, wheelbase: 1030 },
  { id: 'S', from: 160, to: 170, st: 465, stack: 590, reach: 378, wheelbase: 1048 },
  { id: 'M', from: 170, to: 180, st: 510, stack: 620, reach: 392, wheelbase: 1066 },
  { id: 'L', from: 180, to: 190, st: 560, stack: 652, reach: 406, wheelbase: 1086 },
  { id: 'XL', from: 190, to: 202, st: 605, stack: 684, reach: 420, wheelbase: 1106 },
] as const
export type Size = (typeof SIZES)[number]
export const sizeFor = (cm: number): Size => SIZES.find((s) => cm < s.to) ?? SIZES[SIZES.length - 1]

const rad = (d: number) => (d * Math.PI) / 180
const add = (p: Pt, len: number, deg: number): Pt => [p[0] + Math.cos(rad(deg)) * len, p[1] + Math.sin(rad(deg)) * len]

export const WHEEL = 345 // outer radius with tyre
const BB_DROP = 62
const CHAINSTAY = 450
const SEAT_ANGLE = 72.5
const HEAD_ANGLE = 70
const CRANK = 170

/** Every joint of the bike for a rider of this height and inside leg (cm). */
export function bike(heightCm: number, inseamCm: number) {
  const size = sizeFor(heightCm)
  const rear: Pt = [0, 0]
  const front: Pt = [size.wheelbase, 0]
  const bb: Pt = [Math.sqrt(CHAINSTAY ** 2 - BB_DROP ** 2), -BB_DROP]
  const seatTop = add(bb, size.st, 180 - SEAT_ANGLE)
  const headTop: Pt = [bb[0] + size.reach, bb[1] + size.stack]
  const headLen = 110 + (size.stack - 560) * 0.75
  const headBottom = add(headTop, headLen, -HEAD_ANGLE)
  // Saddle height from the inside leg: the familiar 0.883 rule, less a little for upright riding.
  const saddle = add(bb, inseamCm * 10 * 0.883 - 18, 180 - SEAT_ANGLE)
  const stem = add(headTop, 60, 180 - HEAD_ANGLE)
  const grip: Pt = [stem[0] - 78, stem[1] + 58]
  return { size, rear, front, bb, seatTop, headTop, headBottom, saddle, stem, grip }
}
export type Bike = ReturnType<typeof bike>

/** Where two limbs of fixed length meet. side picks which way the joint bends. */
function joint(a: Pt, b: Pt, la: number, lb: number, side: 1 | -1): Pt {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const d = Math.min(Math.hypot(dx, dy), la + lb - 0.5)
  const k = (la * la - lb * lb + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, la * la - k * k))
  const ux = dx / Math.hypot(dx, dy)
  const uy = dy / Math.hypot(dx, dy)
  return [a[0] + ux * k - uy * h * side, a[1] + uy * k + ux * h * side]
}

/** The rider, posed on the bike with the crank at an angle in degrees. */
export function rider(b: Bike, heightCm: number, inseamCm: number, crank: number) {
  const h = heightCm * 10
  const thigh = inseamCm * 10 * 0.53
  const shin = inseamCm * 10 * 0.5
  const hip: Pt = [b.saddle[0] + 8, b.saddle[1] + 62]
  const torso = h * 0.29
  const lean = 76
  const shoulder = add(hip, torso, lean)
  const head = add(shoulder, h * 0.105, lean + 4)
  const foot = (a: number) => {
    const pedal = add(b.bb, CRANK, a)
    const ankle: Pt = [pedal[0] - 62, pedal[1] + 78]
    return { pedal, ankle, knee: joint(hip, ankle, thigh, shin, 1) }
  }
  const elbow = joint(shoulder, b.grip, h * 0.17, h * 0.175, -1)
  return { hip, shoulder, head, headR: h * 0.062, elbow, hand: b.grip, near: foot(crank), far: foot(crank + 180) }
}

export const GEAR = { front: 46, rear: 19, hub: [0.64, 0.75, 0.86, 1, 1.16, 1.36, 1.6] }
const ROLLOUT = 2.168 // metres a wheel turn
/** Kilometres an hour for a cadence and a hub gear, 0 to 6. */
export const speedFor = (rpm: number, gear: number) => (rpm * (GEAR.front / GEAR.rear) * GEAR.hub[gear] * ROLLOUT * 60) / 1000

export type ColorId = 'berry' | 'sky' | 'moss' | 'mustard' | 'soot'
export const COLORS: { id: ColorId; name: string; frame: string; page: string; ink: string }[] = [
  { id: 'berry', name: 'Elderberry', frame: '#8c1d4f', page: '#f7c3cf', ink: '#3f0a24' },
  { id: 'sky', name: 'Wet slate', frame: '#1f56c4', page: '#b9dcf7', ink: '#0d2450' },
  { id: 'moss', name: 'Moss', frame: '#1e7a46', page: '#c4e8b8', ink: '#0b3a20' },
  { id: 'mustard', name: 'Gorse', frame: '#e8920c', page: '#ffe08a', ink: '#472a00' },
  { id: 'soot', name: 'Soot', frame: '#262a2e', page: '#d8dbd5', ink: '#1c1f22' },
]

export type ExtraId = 'guards' | 'crate' | 'child' | 'bags' | 'lock'
export const EXTRAS: { id: ExtraId; name: string; kg: number; price: number; note: string }[] = [
  { id: 'guards', name: 'Mudguards', kg: 0.7, price: 45, note: 'Full length, with a flap at the front' },
  { id: 'crate', name: 'Front crate', kg: 1.9, price: 85, note: 'Fixed to the frame, so it doesn’t swing' },
  { id: 'child', name: 'Child seat', kg: 4.2, price: 140, note: 'From nine months to 22 kg' },
  { id: 'bags', name: 'Pair of bags', kg: 1.6, price: 110, note: 'Forty litres, roll tops' },
  { id: 'lock', name: 'Frame lock', kg: 0.6, price: 38, note: 'Locks the back wheel in two seconds' },
]
export const BASE = { kg: 14.2, price: 1190 }
export const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`
export const feet = (cm: number) => {
  const inches = Math.round(cm / 2.54)
  return `${Math.floor(inches / 12)} ft ${inches % 12}`
}
