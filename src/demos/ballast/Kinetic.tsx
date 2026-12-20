import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { DANCES, rowsFor, type DanceId } from './dances'
import { glyph, loadFont } from './trace'

type Lean = { x: number; y: number; force: number } | null
type Cell = { ch: string; now: number[]; speed: number[] }

/** A word on stage. Widths always add up to the full width, at every height. */
export class Troupe {
  rows: { cells: Cell[]; now: number; speed: number }[] = []
  t = 0
  private key = ''

  cast(text: string, aspect: number) {
    const lines = rowsFor(text.toUpperCase(), aspect)
    const key = lines.join('\n')
    if (key === this.key) return
    this.key = key
    const old = this.rows
    this.rows = lines.map((l, r) => ({
      now: old[r]?.now ?? 1,
      speed: 0,
      cells: [...l].map((ch, i) => ({ ch, now: old[r]?.cells[i]?.now ?? [0.05, 0.05, 0, 0], speed: [0, 0, 0, 0] })),
    }))
  }

  step(dt: number, dance: DanceId, lean: Lean, jump = false) {
    const d = DANCES[dance]
    const total = this.rows.reduce((n, r) => n + r.cells.length, 0)
    let seat = 0
    this.rows.forEach((row, r) => {
      const ry = (r + 0.5) / this.rows.length
      const rowGoal = 1 + (lean && this.rows.length > 1 ? lean.force * 0.5 * Math.exp(-(((lean.y - ry) * 2.4) ** 2)) : 0)
      const near = lean ? Math.exp(-(((lean.y - ry) * this.rows.length * 0.8) ** 2)) : 0
      const move = (now: number, speed: number, goal: number): [number, number] => {
        if (jump) return [goal, 0]
        const v = speed + ((goal - now) * d.stiff - speed * d.damp) * dt
        return [now + v * dt, v]
      }
      ;[row.now, row.speed] = move(row.now, row.speed, rowGoal)
      const within = lean ? lean.y * this.rows.length - r : 0.5
      row.cells.forEach((c, i) => {
        const pose = [...d.pose(seat++, total, this.t)]
        if (c.ch === ' ') pose[0] = pose[1] = 0.3
        else {
          const own = glyph(c.ch).weight
          pose[0] *= own
          pose[1] *= own
        }
        if (lean && near > 0.02) {
          const dist = (lean.x - (i + 0.5) / row.cells.length) * Math.max(4, row.cells.length)
          const pull = lean.force * near * Math.exp(-dist * dist * 0.75)
          pose[0] += pull * (1.35 - within)
          pose[1] += pull * (0.35 + within)
          pose[2] *= 1 - Math.min(1, pull)
        }
        for (let k = 0; k < 4; k++) {
          ;[c.now[k], c.speed[k]] = move(c.now[k], c.speed[k], pose[k])
          if (k < 2 && c.now[k] < 0.12) c.now[k] = 0.12
          if (k > 1 && c.now[k] < 0) {
            c.now[k] = 0
            c.speed[k] *= -0.35
          }
        }
      })
    })
  }

  draw(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string) {
    const gap = Math.max(2, w * 0.006)
    const tall = this.rows.reduce((s, r) => s + r.now, 0)
    let top = y
    g.fillStyle = ink
    for (const row of this.rows) {
      const rh = (row.now / tall) * h
      const heads = row.cells.reduce((s, c) => s + c.now[0], 0)
      const feet = row.cells.reduce((s, c) => s + c.now[1], 0)
      let a = 0
      let b = 0
      for (const c of row.cells) {
        const a2 = a + c.now[0] / heads
        const b2 = b + c.now[1] / feet
        const inner = rh - gap
        const from = c.now[2] * inner
        const to = inner - c.now[3] * inner
        g.beginPath()
        for (const p of glyph(c.ch).paths) {
          for (let i = 0; i < p.length; i += 2) {
            const py = from + (to - from) * p[i + 1]
            const v = py / inner
            const s = v * v * (3 - 2 * v)
            const l = (a + (b - a) * s) * w + gap / 2
            const r = (a2 + (b2 - a2) * s) * w - gap / 2
            const px = x + l + (r - l) * p[i]
            if (i) g.lineTo(px, top + py)
            else g.moveTo(px, top + py)
          }
          g.closePath()
        }
        g.fill('evenodd')
        a = a2
        b = b2
      }
      top += rh
    }
  }
}

type Props = {
  text: string
  dance: DanceId
  ink: string
  /** No movement of its own: holds one moment and answers only to the visitor. */
  still: boolean
  moment?: number
  className?: string
  label?: string
  troupe?: Ref<Troupe>
  /** For use as a picture inside something else: follows the pointer but takes no focus. */
  quiet?: boolean
}

export default function Kinetic({ text, dance, ink, still, moment, className, label, troupe, quiet }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const me = useRef<Troupe>(null)
  me.current ??= new Troupe()
  const lean = useRef<Lean>(null)
  const wake = useRef<() => void>(() => {})
  const live = useRef({ text, dance, ink, still, moment })
  live.current = { text, dance, ink, still, moment }
  const [seat, setSeat] = useState(0)
  useImperativeHandle(troupe, () => me.current!, [])

  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('2d')!
    const t = me.current!
    let raf = 0
    let last = performance.now()
    let seen = true
    let gone = false
    const paint = () => {
      g.clearRect(0, 0, c.width, c.height)
      t.draw(g, 0, 0, c.width, c.height, live.current.ink)
    }
    const still = () => {
      const l = live.current
      t.t = l.moment ?? DANCES[l.dance].still
      t.cast(l.text, c.width / c.height)
      t.step(0, l.dance, lean.current, true)
      paint()
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const l = live.current
      if (!seen || l.still) return
      t.t += dt
      t.cast(l.text, c.width / c.height)
      t.step(dt, l.dance, lean.current)
      paint()
    }
    const size = () => {
      const r = c.getBoundingClientRect()
      const d = Math.min(devicePixelRatio, 2)
      c.width = Math.max(1, Math.round(r.width * d))
      c.height = Math.max(1, Math.round(r.height * d))
      still()
    }
    const ro = new ResizeObserver(size)
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
    loadFont('BALLAST').then(() => {
      if (gone) return
      ro.observe(c)
      io.observe(c)
      wake.current = () => live.current.still && still()
      raf = requestAnimationFrame(loop)
    })
    return () => {
      gone = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [])
  useEffect(() => {
    loadFont(text.toUpperCase()).then(() => wake.current())
  }, [text, dance, ink, still, moment])

  const set = (l: Lean) => {
    lean.current = l
    wake.current()
  }
  const at = (e: { clientX: number; clientY: number }, force: number) => {
    const r = ref.current!.getBoundingClientRect()
    set({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, force })
  }
  const letters = [...text.toUpperCase()].filter((x) => x.trim())
  const go = (i: number) => {
    const rows = me.current!.rows
    let n = i
    for (let r = 0; r < rows.length; r++) {
      const here = rows[r].cells.map((c, k) => [c.ch, k] as const).filter(([ch]) => ch !== ' ')
      if (n < here.length) return set({ x: (here[n][1] + 0.5) / rows[r].cells.length, y: (r + 0.5) / rows.length, force: 3.4 })
      n -= here.length
    }
  }
  const key = (e: KeyboardEvent) => {
    const to =
      e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(letters.length - 1, seat + 1)
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(0, seat - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? letters.length - 1
      : null
    if (to === null) return
    e.preventDefault()
    setSeat(to)
    go(to)
  }

  if (quiet)
    return <canvas ref={ref} className={`ba-kinetic ${className ?? ''}`} aria-hidden="true" onPointerMove={(e) => at(e, 2.6)} onPointerLeave={() => set(null)} />
  return (
    <canvas
      ref={ref}
      className={`ba-kinetic ${className ?? ''}`}
      role="slider"
      tabIndex={0}
      aria-label={label ?? `Shift the weight in ${text}`}
      aria-valuemin={1}
      aria-valuemax={Math.max(1, letters.length)}
      aria-valuenow={Math.min(seat, letters.length - 1) + 1}
      aria-valuetext={letters[seat] ? `On the ${letters[seat]}` : undefined}
      onKeyDown={key}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && go(seat)}
      onBlur={() => set(null)}
      onPointerMove={(e) => at(e, e.buttons ? 6.5 : 2.6)}
      onPointerDown={(e) => at(e, 6.5)}
      onPointerUp={(e) => (e.pointerType === 'mouse' ? at(e, 2.6) : set(null))}
      onPointerLeave={() => set(null)}
      onPointerCancel={() => set(null)}
    />
  )
}
