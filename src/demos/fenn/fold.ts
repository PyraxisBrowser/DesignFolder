/**
 * Pop-up geometry. The book lies on a table: x runs right from the spine, y runs along the
 * spine away from the reader, z is up. One unit is half a millimetre.
 *
 * Two mechanisms do all the work here. A V-fold is glued to both pages along lines that meet at the
 * spine, and folds down its middle. A tent is glued parallel to the spine on both pages.
 * Nothing stretches: every position below follows from the page angles alone.
 */
export const PAGE_W = 300
export const PAGE_H = 380
/** Millimetres in one unit. */
export const MM = 0.5
const RAD = Math.PI / 180

export type Vec = [x: number, y: number, z: number]
type Base = { w: number; h: number }
/** `y`: where the fold meets the spine. `a`: angle between spine and glue line. `s`: 1 if the V opens away from the reader. */
export type VFold = Base & { kind: 'v'; y: number; a: number; s: 1 | -1 }
/** `y`: near end. `out`: distance from spine to glue line. `h` is the slope from glue line to ridge. */
export type Tent = Base & { kind: 'tent'; y: number; out: number }
export type Fold = VFold | Tent

const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v: Vec): Vec => {
  const l = Math.hypot(...v) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

/** A flat piece of card in space: its foot at the fold, the way it runs out, and the way it runs up. */
export type Plane = { o: Vec; u: Vec; v: Vec }

/**
 * Where one half of a piece sits, given the angle of each page above the table on the right.
 * A flat open spread is left 180, right 0.
 */
export function place(f: Fold, side: 1 | -1, left: number, right: number): Plane {
  const half = ((left - right) / 2) * RAD
  const mid = ((left + right) / 2) * RAD
  const page = (side > 0 ? right : left) * RAD
  const out: Vec = [Math.cos(page), 0, Math.sin(page)]
  const up: Vec = [Math.cos(mid), 0, Math.sin(mid)]
  if (f.kind === 'v') {
    const A = Math.cos(f.a * RAD)
    const B = Math.sin(f.a * RAD) * Math.cos(half)
    // The middle fold stays square to both glue lines, which fixes its lean.
    const lean = Math.atan2(B, A) + Math.PI / 2
    return {
      o: [0, f.y, 0],
      u: add([0, f.s * Math.cos(f.a * RAD), 0], out, Math.sin(f.a * RAD)),
      v: add([0, f.s * Math.cos(lean), 0], up, Math.sin(lean)),
    }
  }
  // The ridge sits where two equal slopes meet, on the line halfway between the pages.
  const t = f.out * Math.cos(half) + Math.sqrt(Math.max(0, f.h ** 2 - (f.out * Math.sin(half)) ** 2))
  const foot: Vec = [out[0] * f.out, f.y, out[2] * f.out]
  const ridge: Vec = [up[0] * t, f.y, up[2] * t]
  return { o: foot, u: [0, 1, 0], v: unit(add(ridge, foot, -1)) }
}

/** CSS matrix for an element whose bottom left corner is the foot of the fold. CSS y runs towards the reader. */
export function matrix({ o, u, v }: Plane, h: number) {
  const n = cross(u, v)
  const t = add(o, v, h)
  const m = [u[0], -u[1], u[2], 0, -v[0], v[1], -v[2], 0, n[0], -n[1], n[2], 0, t[0], -t[1], t[2], 1]
  return `matrix3d(${m.map((k) => +k.toFixed(5)).join(',')})`
}

/** Light comes from high on the left, in front. */
const LIGHT: Vec = unit([-0.5, -0.62, 1])
/** The same piece, flattened on to the table along the light. */
export function shadow({ o, u, v }: Plane, h: number) {
  const drop = (p: Vec): Vec => [p[0] - (p[2] * LIGHT[0]) / LIGHT[2], p[1] - (p[2] * LIGHT[1]) / LIGHT[2], 0]
  const U = drop(u)
  const V = drop(v)
  const t = add(drop(o), V, h)
  const m = [U[0], -U[1], 0, 0, -V[0], V[1], 0, 0, 0, 0, 1, 0, t[0], -t[1], 0.6, 1]
  return `matrix3d(${m.map((k) => +k.toFixed(5)).join(',')})`
}
/** How bright a piece is, from how squarely it faces the light. */
export function light({ u, v }: Plane) {
  const n = unit(cross(u, v))
  const face = n[1] > 0 ? -1 : 1 // whichever side the reader sees
  const d = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * face
  return 0.74 + 0.4 * Math.max(0, d)
}

/** Distance out from the spine and along it, for a point on a V-fold when the book is shut. */
export function shut(f: VFold, x: number, up: number): [out: number, along: number] {
  const s = Math.sin(f.a * RAD)
  const c = Math.cos(f.a * RAD)
  return [x * s + up * c, f.y + f.s * (x * c - up * s)]
}
