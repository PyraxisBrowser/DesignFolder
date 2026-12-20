/**
 * Turns a letter into points we can push around. The browser draws the glyph once, we walk its
 * edge (marching squares), then keep the corners and add points along the straights so they bend.
 */
export type Glyph = { paths: Float32Array[]; weight: number }

const SIZE = 420
const FONT = `900 ${SIZE}px "Archivo Variable"`
const cache = new Map<string, Glyph>()

export const loadFont = (text: string) => document.fonts.load(FONT, text || 'A')

/** For each mix of inside corners (tl 8, tr 4, br 2, bl 1), which sides the outline enters and leaves by. */
const T = 0, R = 1, B = 2, L = 3
const WALK: [number, number][][] = [
  [], [[L, B]], [[B, R]], [[L, R]], [[R, T]], [[L, B], [R, T]], [[B, T]], [[L, T]],
  [[T, L]], [[T, B]], [[T, L], [B, R]], [[T, R]], [[R, L]], [[R, B]], [[B, L]], [],
]

function simplify(p: number[][], tol: number): number[][] {
  if (p.length < 3) return p
  const [a, b] = [p[0], p[p.length - 1]]
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy)
  let far = 0
  let at = 0
  for (let i = 1; i < p.length - 1; i++) {
    const d = len < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / len
    if (d > far) {
      far = d
      at = i
    }
  }
  if (far <= tol) return [a, b]
  return [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)]
}

export function glyph(ch: string): Glyph {
  const hit = cache.get(ch)
  if (hit) return hit
  const c = document.createElement('canvas')
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.font = FONT
  const m = g.measureText(ch)
  const cap = g.measureText('H').actualBoundingBoxAscent
  const solid = /[\p{L}\p{N}]/u.test(ch)
  const left = Math.ceil(m.actualBoundingBoxLeft)
  const up = Math.ceil(solid ? m.actualBoundingBoxAscent : Math.max(cap, m.actualBoundingBoxAscent))
  const down = Math.ceil(solid ? m.actualBoundingBoxDescent : Math.max(0, m.actualBoundingBoxDescent))
  const w = left + Math.ceil(m.actualBoundingBoxRight)
  const h = up + down
  const empty: Glyph = { paths: [], weight: 0.4 }
  if (!ch.trim() || w < 2 || h < 2) return empty

  const W = w + 4
  const H = h + 4
  c.width = W
  c.height = H
  g.font = FONT
  g.fillText(ch, left + 2, up + 2)
  const data = g.getImageData(0, 0, W, H).data
  const at = (x: number, y: number) => data[(y * W + x) * 4 + 3]

  const next = new Map<number, number>()
  const where = new Map<number, number[]>()
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const [tl, tr, br, bl] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]
      const k = (tl > 127 ? 8 : 0) | (tr > 127 ? 4 : 0) | (br > 127 ? 2 : 0) | (bl > 127 ? 1 : 0)
      for (const seg of WALK[k]) {
        const ids = seg.map((side) => {
          const id = side === T ? (y * W + x) * 2 : side === B ? ((y + 1) * W + x) * 2 : side === L ? (y * W + x) * 2 + 1 : (y * W + x + 1) * 2 + 1
          if (!where.has(id)) {
            const f = (p: number, q: number) => (127.5 - p) / (q - p)
            where.set(id, side === T ? [x + f(tl, tr), y] : side === B ? [x + f(bl, br), y + 1] : side === L ? [x, y + f(tl, bl)] : [x + 1, y + f(tr, br)])
          }
          return id
        })
        next.set(ids[0], ids[1])
      }
    }

  const paths: Float32Array[] = []
  while (next.size) {
    const start = next.keys().next().value!
    const loop: number[][] = []
    let id: number | undefined = start
    while (id !== undefined && next.has(id)) {
      loop.push(where.get(id)!)
      const to: number = next.get(id)!
      next.delete(id)
      id = to
    }
    if (loop.length < 8) continue
    // Split the ring in two so there's a real line for the simplifier to measure against.
    const half = loop.length >> 1
    const ring = [...simplify(loop.slice(0, half + 1), 0.14).slice(0, -1), ...simplify([...loop.slice(half), loop[0]], 0.14)]
    const out: number[] = []
    for (let i = 0; i < ring.length - 1; i++) {
      const [a, b] = [ring[i], ring[i + 1]]
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11))
      for (let s = 0; s < n; s++) out.push((a[0] + ((b[0] - a[0]) * s) / n - 2) / w, (a[1] + ((b[1] - a[1]) * s) / n - 2) / h)
    }
    paths.push(new Float32Array(out))
  }
  const made = { paths, weight: Math.min(1.25, Math.max(0.5, Math.sqrt(w / (h * 0.82)))) }
  cache.set(ch, made)
  return made
}
