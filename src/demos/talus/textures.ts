import type { StoneId } from './data'

/* Small periodic value-noise, enough to draw stone without shipping image files. */
function makeNoise(seed: number) {
  const perm = new Uint8Array(512)
  const p = new Uint8Array(256)
  for (let i = 0; i < 256; i++) p[i] = i
  let s = seed
  for (let i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0
    const j = s % (i + 1)
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
  const val = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    val[i] = s / 4294967296
  }
  const fade = (t: number) => t * t * (3 - 2 * t)
  /** value noise, periodic in x with period px (integer lattice cells) */
  return (x: number, y: number, px: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = x - xi
    const yf = y - yi
    const x0 = ((xi % px) + px) % px
    const x1 = (x0 + 1) % px
    const y0 = yi & 255
    const y1 = (yi + 1) & 255
    const a = val[perm[(x0 & 255) + perm[y0]]]
    const b = val[perm[(x1 & 255) + perm[y0]]]
    const c = val[perm[(x0 & 255) + perm[y1]]]
    const d = val[perm[(x1 & 255) + perm[y1]]]
    const u = fade(xf)
    const v = fade(yf)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
}

function fbm(n: ReturnType<typeof makeNoise>, x: number, y: number, px: number, oct: number) {
  let amp = 0.5
  let f = 1
  let sum = 0
  let norm = 0
  for (let o = 0; o < oct; o++) {
    sum += n(x * f, y * f, px * f) * amp
    norm += amp
    amp *= 0.5
    f *= 2
  }
  return sum / norm
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]

export type StoneMaps = { color: HTMLCanvasElement; bump: HTMLCanvasElement }

/** Draws colour and bump maps for a stone. u wraps around the lathe, v runs along the profile. */
export function drawStone(id: StoneId, w = 1024, h = 512): StoneMaps {
  const color = document.createElement('canvas')
  const bump = document.createElement('canvas')
  color.width = bump.width = w
  color.height = bump.height = h
  const cctx = color.getContext('2d')!
  const bctx = bump.getContext('2d')!
  const cimg = cctx.createImageData(w, h)
  const bimg = bctx.createImageData(w, h)
  const n1 = makeNoise(id.length * 97 + 11)
  const n2 = makeNoise(id.length * 31 + 5)

  const pal =
    id === 'travertine'
      ? [hex('#d3c2a2'), hex('#b49c74'), hex('#7a6445')]
      : id === 'basalt'
        ? [hex('#55585a'), hex('#3c3f41'), hex('#8a8c8b')]
        : [hex('#2b4a3d'), hex('#18291f'), hex('#d5ddd2')]

  for (let y = 0; y < h; y++) {
    const v = y / h
    for (let x = 0; x < w; x++) {
      const u = x / w
      let t = 0
      let b = 0.5
      let r: number, g: number, bl: number
      if (id === 'travertine') {
        // horizontal bedding layers, slightly wavy
        const warp = fbm(n1, u * 6, v * 6, 6, 3) * 0.08
        const band = fbm(n2, u * 3, (v + warp) * 34, 3, 4)
        t = clamp((band - 0.35) * 1.6)
        // elongated pores: much finer across height than around
        const pore = fbm(n1, u * 90, v * 260, 90, 2)
        const isPore = clamp((pore - 0.72) * 8)
        r = mix(pal[0][0], pal[1][0], t)
        g = mix(pal[0][1], pal[1][1], t)
        bl = mix(pal[0][2], pal[1][2], t)
        r = mix(r, pal[2][0], isPore * 0.85)
        g = mix(g, pal[2][1], isPore * 0.85)
        bl = mix(bl, pal[2][2], isPore * 0.85)
        b = 0.6 - isPore * 0.55 + (band - 0.5) * 0.08
      } else if (id === 'basalt') {
        const grain = fbm(n1, u * 160, v * 120, 160, 2)
        const cloud = fbm(n2, u * 4, v * 4, 4, 4)
        t = clamp(cloud * 1.2 - 0.1)
        r = mix(pal[0][0], pal[1][0], t)
        g = mix(pal[0][1], pal[1][1], t)
        bl = mix(pal[0][2], pal[1][2], t)
        const fleck = clamp((grain - 0.7) * 6)
        r = mix(r, pal[2][0], fleck * 0.5) + (grain - 0.5) * 18
        g = mix(g, pal[2][1], fleck * 0.5) + (grain - 0.5) * 18
        bl = mix(bl, pal[2][2], fleck * 0.5) + (grain - 0.5) * 18
        b = 0.5 + (grain - 0.5) * 0.6
      } else {
        const mott = fbm(n2, u * 5, v * 5, 5, 5)
        t = clamp((mott - 0.3) * 1.8)
        r = mix(pal[0][0], pal[1][0], t)
        g = mix(pal[0][1], pal[1][1], t)
        bl = mix(pal[0][2], pal[1][2], t)
        // veins: thin lines where warped noise crosses 0.5
        const wx = u * 2 + fbm(n1, u * 4, v * 4, 4, 4) * 1.4
        const wy = v * 2 + fbm(n1, u * 4 + 7, v * 4 + 3, 4, 4) * 1.4
        const vn = fbm(n2, wx * 1.5, wy * 1.5, 3, 4)
        const vein = clamp(1 - Math.abs(vn - 0.5) * 90)
        const hair = clamp(1 - Math.abs(fbm(n1, wx * 5, wy * 5, 10, 3) - 0.5) * 140) * 0.35
        const amt = Math.max(vein, hair)
        r = mix(r, pal[2][0], amt * 0.6)
        g = mix(g, pal[2][1], amt * 0.6)
        bl = mix(bl, pal[2][2], amt * 0.6)
        b = 0.5
      }
      const i = (y * w + x) * 4
      cimg.data[i] = clamp(r, 0, 255)
      cimg.data[i + 1] = clamp(g, 0, 255)
      cimg.data[i + 2] = clamp(bl, 0, 255)
      cimg.data[i + 3] = 255
      const bv = clamp(b) * 255
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv
      bimg.data[i + 3] = 255
    }
  }
  cctx.putImageData(cimg, 0, 0)
  bctx.putImageData(bimg, 0, 0)
  return { color, bump }
}

/** Soft radial glow used for the pool of light on the table. */
export function drawGlow(size = 256) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,214,160,1)')
  g.addColorStop(0.35, 'rgba(255,190,120,0.45)')
  g.addColorStop(1, 'rgba(255,170,100,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return c
}
