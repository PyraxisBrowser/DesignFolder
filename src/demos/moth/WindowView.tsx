import { useEffect, useRef } from 'react'
import { country, css, mix, skyAt } from './journey'

/* Cheap repeatable randomness, so the same hill is always the same hill. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}
const noise = (x: number) => {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return hash(i) + (hash(i + 1) - hash(i)) * u
}
const ridge = (x: number) => {
  let v = 0
  let a = 0.55
  let f = 1
  for (let o = 0; o < 4; o++) {
    v += (1 - Math.abs(noise(x * f + o * 31) * 2 - 1)) * a
    a *= 0.48
    f *= 2.1
  }
  return v
}
const WHITE: [number, number, number] = [255, 255, 255]
const LAMP: [number, number, number] = [255, 205, 130]

/** Draws what's outside at minute t. `travel` is how far the train has gone, in pixels of foreground. */
export function drawView(g: CanvasRenderingContext2D, w: number, h: number, t: number, travel: number) {
  const s = skyAt(t)
  const c = country(t)
  const horizon = h * 0.64
  const u = h / 600

  const sky = g.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, css(s.top))
  sky.addColorStop(0.6, css(s.mid))
  sky.addColorStop(1, css(s.low))
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)

  if (c.night > 0.02) {
    for (let i = 0; i < 150; i++) {
      const y = hash(i + 400) ** 1.4 * horizon * 0.9
      g.fillStyle = css(WHITE, c.night * (0.25 + hash(i) * 0.65) * (1 - y / horizon) * (1 - c.plain * 0.6))
      const r = (hash(i + 90) > 0.9 ? 1.7 : 0.9) * u
      g.fillRect(hash(i + 200) * w, y, r, r)
    }
    const k = (t - 90) / 420
    const mx = w * (0.9 - k * 0.75)
    const my = horizon * (0.55 - Math.sin(k * Math.PI) * 0.36)
    g.globalAlpha = c.night
    const halo = g.createRadialGradient(mx, my, 10 * u, mx, my, 150 * u)
    halo.addColorStop(0, 'rgb(220 228 255 / 0.3)')
    halo.addColorStop(1, 'rgb(220 228 255 / 0)')
    g.fillStyle = halo
    g.fillRect(mx - 150 * u, my - 150 * u, 300 * u, 300 * u)
    g.fillStyle = '#f0f1ea'
    g.beginPath()
    g.arc(mx, my, 19 * u, 0, Math.PI * 2)
    g.fill()
    g.globalAlpha = 1
  }
  if (c.sun > 0) {
    const sx = w * 0.66
    const sy = horizon + 30 * u - c.sun * 78 * u
    const halo = g.createRadialGradient(sx, sy, 0, sx, sy, 330 * u)
    halo.addColorStop(0, `rgb(255 244 205 / ${0.9 * c.sun})`)
    halo.addColorStop(1, 'rgb(255 226 170 / 0)')
    g.fillStyle = halo
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fffbe8'
    g.beginPath()
    g.arc(sx, sy, 27 * u, 0, Math.PI * 2)
    g.fill()
  }

  // Two ridges of mountains, the far one with snow
  const step = Math.max(3, Math.round(w / 320))
  const range = (depth: number, speed: number, scale: number, height: number, tone: number, snow: number) => {
    if (height < 2) return
    const off = travel * speed
    const y = (x: number) => horizon + 4 - ridge((x + off) / (scale * u) + depth * 50) * height
    g.beginPath()
    g.moveTo(0, horizon + 6)
    for (let x = 0; x <= w + step; x += step) g.lineTo(x, y(x))
    g.lineTo(w, horizon + 6)
    g.closePath()
    g.fillStyle = css(mix(s.land, s.low, tone))
    g.fill()
    if (snow > 0.05) {
      g.save()
      g.clip()
      const gr = g.createLinearGradient(0, horizon - height, 0, horizon - height * 0.42)
      gr.addColorStop(0, css(mix(s.mid, WHITE, 0.55), snow))
      gr.addColorStop(0.65, css(mix(s.mid, WHITE, 0.4), snow * 0.7))
      gr.addColorStop(1, css(mix(s.mid, WHITE, 0.3), 0))
      g.fillStyle = gr
      g.fillRect(0, horizon - height * 1.1, w, height)
      g.restore()
    }
  }
  range(1, 0.015, 330, 330 * u * c.alps, 0.46, 0.8 * c.alps)
  range(2, 0.035, 230, 215 * u * c.alps, 0.22, 0.25 * c.alps)
  range(3, 0.05, 420, (44 * c.farm + 26 * c.plain + 10) * u * (1 - c.sea), 0.4, 0)

  // City, as lit windows more than as buildings
  if (c.city > 0.02) {
    const off = travel * 0.1
    const bw = 64 * u
    for (let i = Math.floor(off / bw) - 1; i * bw - off < w + bw; i++) {
      const x = i * bw - off
      const bh = (70 + hash(i + 7) ** 2 * 230) * u * c.city
      g.fillStyle = css(mix(s.land, s.low, 0.12 + hash(i) * 0.14))
      g.fillRect(x, horizon - bh, bw * (0.7 + hash(i + 3) * 0.4), bh + 8)
      for (let k = 0; k < 14; k++) {
        if (hash(i * 31 + k) < 0.55) continue
        g.fillStyle = css(LAMP, (0.25 + 0.65 * hash(i * 17 + k)) * c.night)
        g.fillRect(x + (8 + (k % 3) * 15) * u, horizon - bh + (14 + Math.floor(k / 3) * 26) * u, 6 * u, 9 * u)
      }
    }
  }

  // Ground
  const land = g.createLinearGradient(0, horizon, 0, h)
  land.addColorStop(0, css(mix(s.land, s.low, 0.22)))
  land.addColorStop(1, css(mix(s.land, [0, 0, 0], 0.3)))
  g.fillStyle = land
  g.fillRect(0, horizon, w, h - horizon)

  // Fields running to the horizon
  const fields = Math.max(c.farm, c.plain) * (1 - c.sea)
  if (fields > 0.05) {
    for (let i = 0; i < 9; i++) {
      const k = i / 9
      const y = horizon + (h - horizon) * k * k
      g.fillStyle = css(mix(s.land, i % 2 ? s.low : [0, 0, 0], i % 2 ? 0.16 : 0.1), 0.5 * fields)
      const wob = noise(travel * 0.002 * (1 + k * 4) + i * 9) * 30 * u
      g.beginPath()
      g.moveTo(0, y + wob * k)
      g.lineTo(w, y - wob * k)
      g.lineTo(w, y + 26 * u * (k + 0.2))
      g.lineTo(0, y + 34 * u * (k + 0.2))
      g.fill()
    }
  }

  // Water: the sky again, darker, with the light broken up on it
  const water = Math.max(c.lake, c.sea)
  if (water > 0.01) {
    const depth = c.sea > 0.01 ? (h - horizon) * (0.3 + 0.62 * c.sea) : (h - horizon) * 0.56 * c.lake
    const wg = g.createLinearGradient(0, horizon, 0, horizon + depth)
    wg.addColorStop(0, css(mix(s.low, s.land, 0.18), Math.min(1, water * 1.6)))
    wg.addColorStop(1, css(mix(s.top, s.land, 0.35), Math.min(1, water * 1.6)))
    g.fillStyle = wg
    g.fillRect(0, horizon, w, depth)
    for (let i = 0; i < 90; i++) {
      const k = hash(i + 50) ** 1.5
      const span = w + 200 * u
      const x = ((((hash(i) * span - travel * (0.03 + k * 0.3)) % span) + span) % span) - 100 * u
      const near = c.sun > 0 ? Math.max(0.15, 1 - Math.abs(x - w * 0.66) / (w * 0.2)) : 0.5
      g.fillStyle = css(mix(s.low, WHITE, 0.45), 0.42 * water * near)
      g.fillRect(x, horizon + 3 + k * (depth - 6), (22 + k * 90) * u * (0.4 + hash(i + 9) * 0.6), (1 + k * 2) * u)
    }
  }

  // Village lamps, and their reflections when there's a lake
  const lamps = c.night * Math.max(c.farm * 0.8, c.alps * 0.6, c.lake * 1.3)
  const dusk = Math.max(0, Math.min(1, (t - 20) / 60)) * (1 - c.night) * (c.farm + c.lake) * (t < 200 ? 1 : 0)
  if (lamps + dusk > 0.03) {
    const gap = 52 * u
    const off = travel * 0.07
    for (let i = Math.floor(off / gap) - 1; i * gap - off < w + gap; i++) {
      if (hash(i + 900) < 0.42) continue
      const x = i * gap - off + hash(i) * 40 * u
      const a = Math.min(1, lamps + dusk) * (0.5 + hash(i + 5) * 0.5)
      const y = horizon - hash(i + 70) * 13 * u
      g.fillStyle = css(LAMP, a)
      g.fillRect(x, y, 3 * u, 3 * u)
      if (c.lake > 0.1) {
        g.fillStyle = css(LAMP, a * 0.26 * c.lake)
        g.fillRect(x, horizon + 4, 3 * u, (40 + hash(i + 2) * 50) * u)
      }
    }
  }

  // Fog on the plain
  if (c.plain > 0.02) {
    const f = g.createLinearGradient(0, horizon - 80 * u, 0, horizon + 120 * u)
    f.addColorStop(0, css(mix(s.low, WHITE, 0.12), 0))
    f.addColorStop(0.5, css(mix(s.low, WHITE, 0.16), 0.75 * c.plain))
    f.addColorStop(1, css(mix(s.low, WHITE, 0.1), 0))
    g.fillStyle = f
    g.fillRect(0, horizon - 80 * u, w, 200 * u)
  }

  // Trees, poplars and lagoon posts: same spacing, different country
  const row = (speed: number, gap: number, base: number, size: number, dark: number, seed: number) => {
    const off = travel * speed
    for (let i = Math.floor(off / gap) - 1; i * gap - off < w + gap; i++) {
      const r = hash(i + seed)
      const x = i * gap - off + r * gap * 0.5
      const col = css(mix(s.land, [0, 0, 0], dark))
      g.fillStyle = col
      const tall = size * (0.7 + hash(i + seed + 50) * 0.5)
      if (c.plain > 0.05 && r > 0.2) {
        const k = tall * 1.9 * c.plain
        g.beginPath()
        g.ellipse(x, base - k * 0.5, tall * 0.17, k * 0.52, 0, 0, Math.PI * 2)
        g.fill()
      }
      const conifer = c.alps * (1 - c.city) * (1 - c.sea)
      if (conifer > 0.05 && r > 0.3) {
        const k = tall * 1.35 * conifer
        g.beginPath()
        g.moveTo(x, base - k)
        g.lineTo(x + tall * 0.3, base + 2)
        g.lineTo(x - tall * 0.3, base + 2)
        g.fill()
      }
      const round = c.farm * (1 - c.plain) * (1 - c.alps) * (1 - c.lake * 0.8)
      if (round > 0.05 && r > 0.45) {
        const k = tall * 0.62 * round
        g.fillRect(x - k * 0.06, base - k * 0.7, k * 0.12, k * 0.72)
        g.beginPath()
        g.arc(x, base - k, k * 0.5, 0, Math.PI * 2)
        g.arc(x + k * 0.36, base - k * 0.8, k * 0.36, 0, Math.PI * 2)
        g.arc(x - k * 0.34, base - k * 0.78, k * 0.34, 0, Math.PI * 2)
        g.fill()
      }
      if (c.lagoon > 0.05 && r > 0.35) {
        const k = tall * 0.75 * c.lagoon
        g.lineWidth = tall * 0.055
        g.strokeStyle = col
        g.beginPath()
        for (const d of [-0.16, 0, 0.16]) {
          g.moveTo(x + d * tall, base)
          g.lineTo(x + d * tall * 0.25, base - k)
        }
        g.stroke()
      }
    }
  }
  row(0.22, 88 * u, horizon + 20 * u, 62 * u, 0.12, 10)
  row(0.5, 240 * u, horizon + 92 * u, 150 * u, 0.36, 300)

  // Masts of the line itself, quick and close
  const gap = 1150 * u
  const x = gap - ((travel * 1.5) % gap) - 60 * u
  g.fillStyle = css(mix(s.land, [0, 0, 0], 0.62))
  g.fillRect(x, 0, 13 * u, h)
  g.fillRect(x - 150 * u, 74 * u, 150 * u, 6 * u)
  g.fillRect(0, 98 * u + Math.sin(travel * 0.004) * 8 * u, w, 2 * u)

  // Tunnel
  if (c.tunnel > 0) {
    g.fillStyle = `rgb(9 8 13 / ${c.tunnel})`
    g.fillRect(0, 0, w, h)
    const tg = 760 * u
    for (let k = -1; k < w / tg + 1; k++) {
      const lx = k * tg + tg - ((travel * 1.7) % tg)
      const lg = g.createLinearGradient(lx - 150 * u, 0, lx + 150 * u, 0)
      lg.addColorStop(0, 'rgb(255 190 110 / 0)')
      lg.addColorStop(0.5, `rgb(255 190 110 / ${0.55 * c.tunnel})`)
      lg.addColorStop(1, 'rgb(255 190 110 / 0)')
      g.fillStyle = lg
      g.fillRect(lx - 150 * u, h * 0.3, 300 * u, 5 * u)
    }
  }

  // The reading lamp, reflected in the glass after dark
  const glass = Math.max(c.night * 0.8, c.tunnel)
  if (glass > 0.02) {
    const lx = w * 0.16
    const ly = h * 0.3
    const lg = g.createRadialGradient(lx, ly, 0, lx, ly, 210 * u)
    lg.addColorStop(0, `rgb(255 186 110 / ${0.5 * glass})`)
    lg.addColorStop(0.16, `rgb(255 176 100 / ${0.2 * glass})`)
    lg.addColorStop(1, 'rgb(255 170 100 / 0)')
    g.fillStyle = lg
    g.fillRect(0, 0, w, h)
  }
}

/** A live window. Set `still` to draw only when the time changes. */
export default function WindowView({ t, still }: { t: number; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const time = useRef(t)
  time.current = t
  const redraw = useRef<() => void>(() => {})

  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('2d')!
    let raf = 0
    let last = performance.now()
    let shown = time.current
    let drift = 0
    let seen = true
    const size = () => {
      const r = c.getBoundingClientRect()
      const d = Math.min(devicePixelRatio, 1.5)
      c.width = Math.max(1, Math.round(r.width * d))
      c.height = Math.max(1, Math.round(r.height * d))
      paint()
    }
    const paint = () => drawView(g, c.width, c.height, shown, (shown + 20) * 16 * (c.height / 600) + drift)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!seen) return
      shown += (time.current - shown) * (1 - Math.exp(-dt * 7))
      drift += dt * 150 * (c.height / 600)
      paint()
    }
    const ro = new ResizeObserver(size)
    ro.observe(c)
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
    io.observe(c)
    redraw.current = () => {
      if (!still) return
      shown = time.current
      paint()
    }
    if (!still) raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [still])
  useEffect(() => redraw.current(), [t])

  return <canvas ref={ref} className="mo-view" aria-hidden="true" />
}
