import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/hooks'
import { DESKS, Halls as Model, type Hall, type Person } from './sims'
import { useCanvas, type Paint } from './useCanvas'

/** Simulated seconds in each real one. */
const RATE = 22
const W = 480
const H = 440
const PER_ROW = 15

export const mins = (s: number) => {
  const m = s / 60
  return m < 1 ? `${Math.round(s)} sec` : `${m < 10 ? m.toFixed(1).replace('.0', '') : Math.round(m)} min`
}

const deskX = (i: number) => 60 + i * 120
/** Where the nth person in line stands. */
function slot(shared: boolean, line: number, n: number): [number, number] {
  if (!shared) return [deskX(line), 122 + n * 27]
  const row = Math.floor(n / PER_ROW)
  const col = n % PER_ROW
  return [row % 2 ? W - 45 - col * 27.8 : 45 + col * 27.8, 148 + row * 44]
}

function person(p: Paint, x: number, y: number, heat: number, you: boolean, id: number) {
  const { ctx } = p
  ctx.fillStyle = heat > 0 ? `color-mix(in oklab, ${p.hot} ${Math.round(heat * 100)}%, ${p.pale})` : p.pale
  const turn = ((id * 37) % 10) / 22 - 0.2
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.beginPath()
  ctx.ellipse(0, 1, 11.5, 6.8, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = p.ink
  ctx.beginPath()
  ctx.arc(0, 0, 5.4, 0, 7)
  ctx.fill()
  ctx.restore()
  if (!you) return
  ctx.strokeStyle = p.ink
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x, y, 17, 0, 7)
  ctx.stroke()
}

function drawHall(p: Paint, hall: Hall, now: number, you: Person | undefined) {
  const { ctx, dt } = p
  ctx.save()
  const k = p.w / W
  ctx.scale(k, k)
  // Rails
  ctx.strokeStyle = p.ink
  ctx.lineWidth = 2
  ctx.globalAlpha = 0.28
  ctx.beginPath()
  if (hall.shared) for (let r = 0; r < 7; r++) {
    const y = 126 + r * 44
    ctx.moveTo(r % 2 ? 24 : 70, y)
    ctx.lineTo(r % 2 ? W - 70 : W - 24, y)
  }
  else for (let i = 0; i < DESKS - 1; i++) {
    ctx.moveTo(deskX(i) + 60, 106)
    ctx.lineTo(deskX(i) + 60, H)
  }
  ctx.stroke()
  ctx.globalAlpha = 1
  // Desks
  ctx.fillStyle = p.ink
  for (let i = 0; i < DESKS; i++) ctx.fillRect(deskX(i) - 40, 30, 80, 15)

  const ease = dt ? 1 - Math.exp(-dt * 6) : 1
  const put = (q: Person, x: number, y: number) => {
    q.x += (x - q.x) * ease
    q.y += (y - q.y) * ease
    // Nobody is orange on arrival. Ten minutes turns you fully.
    const heat = Math.min(1, ((q.seen ?? now) - q.at) / 600)
    person(p, q.x, q.y, heat, q === you, q.id)
  }
  hall.lines.forEach((l, i) => l.forEach((q, n) => put(q, ...slot(hall.shared, i, n))))
  hall.desks.forEach((d, i) => d && put(d.p, deskX(i), 66))
  hall.leaving = hall.leaving.filter((q) => {
    put(q, q.x + 60, -50)
    return q.y > -20 && dt > 0
  })
  ctx.restore()
}

type Stats = ReturnType<Hall['stats']>
function Figures({ s }: { s: Stats }) {
  return (
    <dl>
      <div><dt>Average wait</dt><dd>{mins(s.mean)}</dd></div>
      <div><dt>Worst wait</dt><dd>{mins(s.worst)}</dd></div>
      <div><dt>Overtaken by someone who came later</dt><dd>{Math.round(s.overtaken * 100)}%</dd></div>
    </dl>
  )
}

/** Two halls, the same people. */
export default function Halls() {
  const reduced = useReducedMotion()
  const [load, setLoad] = useState(94)
  const [paused, setPaused] = useState(false)
  const model = useRef<Model>(null)
  model.current ??= new Model(load / 100)
  const m = model.current
  const read = () => ({ many: m.many.stats(), one: m.one.stats(), last: m.last, waiting: Math.max(m.one.waiting, m.many.waiting) })
  const [now, setNow] = useState(read)
  const still = reduced || paused
  const owed = useRef(0)

  const many = useCanvas(
    (p) => {
      owed.current += p.dt * RATE
      while (owed.current >= 1) {
        m.step()
        owed.current--
      }
      drawHall(p, m.many, m.now, m.you?.[0])
    },
    still,
    now === null,
  )
  const one = useCanvas((p) => drawHall(p, m.one, m.now, m.you?.[1]), still, now === null)
  useEffect(() => {
    if (still) return
    const t = setInterval(() => setNow(read()), 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still])

  const change = (v: number) => {
    setLoad(v)
    m.load = v / 100
  }
  const hour = () => {
    for (let i = 0; i < 3600; i++) m.step()
    m.many.leaving = m.one.leaving = []
    setNow(read())
    window.dispatchEvent(new Event('vl-paint'))
  }

  return (
    <div className="vl-halls">
      <div className="vl-pair">
        <figure>
          <figcaption>Everyone picks a line</figcaption>
          <canvas ref={many} role="img" aria-label="A hall with four desks and a line in front of each" />
          <Figures s={now.many} />
        </figure>
        <figure>
          <figcaption>Everyone shares one</figcaption>
          <canvas ref={one} role="img" aria-label="The same hall with one winding line feeding all four desks" />
          <Figures s={now.one} />
        </figure>
      </div>
      <div className="vl-run">
        <label>
          How busy the desks are <output>{load}%</output>
          <input type="range" min={60} max={104} value={load} onChange={(e) => change(+e.target.value)} aria-valuetext={`${load} percent`} />
        </label>
        {reduced ? <button type="button" onClick={hour}>Run another hour</button> : <button type="button" onClick={() => setPaused(!paused)}>{paused ? 'Carry on' : 'Pause'}</button>}
        <p aria-live="off">
          {load > 99
            ? 'More people are arriving than four desks can serve. No line design fixes that, and I’d tell you so.'
            : now.last
              ? `The person with a ring is in both halls. The last one waited ${mins(now.last[0])} in the first hall and ${mins(now.last[1])} in the second.`
              : 'The person with a ring is in both halls. Watch who gets to a desk first. Orange means a long wait.'}
        </p>
      </div>
    </div>
  )
}
