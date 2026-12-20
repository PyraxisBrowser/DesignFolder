import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from '../../lib/hooks'
import { mins } from './Halls'
import { clinic, FLOORS, Lobby, morning, PATIENTS, PLANS, Route, STOPS } from './sims'
import { useCanvas } from './useCanvas'

function Choice<T extends string>({ name, legend, value, options, onChange }: { name: string; legend: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset className="vl-choice">
      <legend>{legend}</legend>
      {options.map(([v, t]) => (
        <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} /><span>{t}</span></label>
      ))}
    </fieldset>
  )
}
/** The model beside its result, so both answers can be read at once. */
function Result({ rows }: { rows: { label: string; a: ReactNode; b: ReactNode }[]; }) {
  return (
    <table className="vl-result">
      <thead><tr><td /><th scope="col">Before</th><th scope="col">After</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th><td>{r.a}</td><td>{r.b}</td></tr>)}</tbody>
    </table>
  )
}

// ------------------------------------------------------------------ buses

const warm = (hold: boolean, n: number) => {
  const r = new Route(hold)
  for (let i = 0; i < n; i++) r.step()
  return r
}
export function Buses() {
  const reduced = useReducedMotion()
  const [plan, setPlan] = useState<'loose' | 'held'>('loose')
  const stats = useMemo(() => [warm(false, 14400).stats(), warm(true, 14400).stats()], [])
  const route = useRef<Route>(null)
  const was = useRef(plan)
  if (!route.current || was.current !== plan) {
    route.current = warm(plan === 'held', plan === 'held' ? 3000 : 900)
    was.current = plan
  }
  const owed = useRef(0)
  const ref = useCanvas(
    ({ ctx, w, h, dt, ink, pale, hot, wall }) => {
      const r = route.current!
      owed.current += dt * 34
      while (owed.current >= 1) {
        r.step()
        owed.current--
      }
      // A rounded loop, measured once round from the top left.
      const pad = Math.min(58, w * 0.12)
      const R = (h - pad * 2) / 2
      const flat = w - pad * 2 - R * 2
      const len = flat * 2 + Math.PI * 2 * R
      const at = (t: number): [number, number, number] => {
        let d = (((t % 1) + 1) % 1) * len
        if (d < flat) return [pad + R + d, pad, 0]
        d -= flat
        if (d < Math.PI * R) return [pad + R + flat + Math.sin(d / R) * R, pad + R - Math.cos(d / R) * R, d / R]
        d -= Math.PI * R
        if (d < flat) return [pad + R + flat - d, pad + 2 * R, Math.PI]
        d -= flat
        return [pad + R - Math.sin(d / R) * R, pad + R + Math.cos(d / R) * R, Math.PI + d / R]
      }
      ctx.strokeStyle = pale
      ctx.lineWidth = 16
      ctx.beginPath()
      ctx.roundRect(pad, pad, w - pad * 2, R * 2, R)
      ctx.stroke()
      ctx.fillStyle = pale
      ctx.font = `700 ${R}px "Familjen Grotesk Variable", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('14', w / 2, h / 2 + R * 0.06)
      for (let s = 0; s < STOPS; s++) {
        const [x, y, a] = at(s / STOPS)
        const n = Math.min(26, Math.floor(r.waiting(s)))
        const [nx, ny] = [Math.sin(a), -Math.cos(a)]
        ctx.fillStyle = plan === 'held' && s % 3 === 0 ? ink : wall
        ctx.strokeStyle = ink
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(x, y, 6, 0, 7)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = n > 11 ? hot : ink
        for (let i = 0; i < n; i++) {
          const row = Math.floor(i / 5)
          const c = (i % 5) - 2
          ctx.beginPath()
          ctx.arc(x + nx * (19 + row * 7.5) - ny * c * 7.5, y + ny * (19 + row * 7.5) + nx * c * 7.5, 2.9, 0, 7)
          ctx.fill()
        }
      }
      for (const b of r.buses) {
        const [x, y, a] = at(b.at / STOPS)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(a)
        ctx.fillStyle = hot
        ctx.beginPath()
        ctx.roundRect(-18, -9, 36, 18, 4)
        ctx.fill()
        ctx.fillStyle = ink
        ctx.fillRect(9, -6, 5, 12)
        if (b.held && b.hold > 0) {
          ctx.strokeStyle = ink
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.roundRect(-22, -13, 44, 26, 7)
          ctx.stroke()
        }
        ctx.restore()
      }
    },
    reduced,
    plan,
  )
  return (
    <div className="vl-model">
      <canvas ref={ref} role="img" aria-label={plan === 'loose' ? 'A bus route where five buses have bunched together' : 'A bus route with five buses evenly spread'} />
      <div>
        <Choice name="vl-bus" legend="Try the route" value={plan} onChange={setPlan} options={[['loose', 'Leave when loaded'], ['held', 'Hold at four stops']]} />
        <Result rows={[{ label: 'Average wait', a: mins(stats[0].wait), b: mins(stats[1].wait) }, { label: 'Longest gap', a: mins(stats[0].worst), b: mins(stats[1].worst) }]} />
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ lifts

const lobby = (grouped: boolean, n: number) => {
  const l = new Lobby(grouped)
  for (let i = 0; i < n; i++) l.step()
  return l
}
export function Lifts() {
  const reduced = useReducedMotion()
  const [plan, setPlan] = useState<'any' | 'grouped'>('any')
  const stats = useMemo(() => [lobby(false, 7200), lobby(true, 7200)].map((l) => l.stats()), [])
  const model = useRef<Lobby>(null)
  const was = useRef(plan)
  if (!model.current || was.current !== plan) {
    model.current = lobby(plan === 'grouped', 620)
    was.current = plan
  }
  const owed = useRef(0)
  const ref = useCanvas(
    ({ ctx, w, h, dt, ink, pale, hot, wall }) => {
      const m = model.current!
      owed.current += dt * 9
      while (owed.current >= 1) {
        m.step()
        owed.current--
      }
      const foot = h - 26
      const step = (foot - 14) / (FLOORS + 1)
      const left = w * 0.46
      const wide = (w - left - 8) / 3
      ctx.strokeStyle = pale
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let f = 0; f <= FLOORS + 1; f++) {
        ctx.moveTo(left - 22, foot - f * step)
        ctx.lineTo(w, foot - f * step)
      }
      ctx.stroke()
      ctx.fillStyle = ink
      ctx.font = `600 ${Math.max(11, Math.min(15, step * 0.62))}px "Familjen Grotesk Variable", sans-serif`
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      for (let f = 1; f <= FLOORS; f++) ctx.fillText(String(f), left - 4, foot - (f + 0.5) * step)
      m.lifts.forEach((l, i) => {
        const x = left + 8 + i * wide
        for (const f of l.go) {
          ctx.fillStyle = hot
          ctx.beginPath()
          ctx.arc(x + wide - 12, foot - (f + 0.5) * step, 4, 0, 7)
          ctx.fill()
        }
        const y = foot - (l.y + 1) * step
        ctx.fillStyle = ink
        ctx.fillRect(x, y + 2, wide - 24, step - 4)
        ctx.fillStyle = wall
        const per = Math.max(3, Math.floor((wide - 34) / 8))
        l.riders.forEach((_, k) => {
          ctx.beginPath()
          ctx.arc(x + 9 + (k % per) * 8, y + step / 2 + (Math.floor(k / per) - 0.5) * 8, 3, 0, 7)
          ctx.fill()
        })
      })
      const per = Math.max(5, Math.floor((left - 34) / 11))
      m.queue.forEach((r, i) => {
        ctx.fillStyle = plan === 'grouped' ? [ink, hot, pale][Math.floor((r.to - 1) / 4)] : ink
        ctx.beginPath()
        ctx.arc(left - 34 - (i % per) * 11, foot - 8 - Math.floor(i / per) * 12, 4.2, 0, 7)
        ctx.fill()
      })
      ctx.fillStyle = ink
      ctx.fillRect(0, foot, w, 3)
    },
    reduced,
    plan,
  )
  return (
    <div className="vl-model">
      <canvas ref={ref} role="img" aria-label="Three lifts serving twelve floors from a busy lobby" />
      <div>
        <Choice name="vl-lift" legend="Try the lobby at 8:50" value={plan} onChange={setPlan} options={[['any', 'Take any lift'], ['grouped', 'A lift per four floors']]} />
        <Result rows={[{ label: 'Average, door to floor', a: mins(stats[0].mean), b: mins(stats[1].mean) }, { label: 'Slowest one in twenty', a: mins(stats[0].worst), b: mins(stats[1].worst) }]} />
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ the clinic

const clockOf = (m: number) => `${9 + Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`
export function Clinic() {
  const [id, setId] = useState(PLANS[0].id)
  const all = useMemo(() => PLANS.map((p) => ({ ...p, ...clinic(p.times) })), [])
  const plan = all.find((p) => p.id === id)!
  const day = useMemo(() => morning(plan.times, 2027), [plan])
  const END = 290
  const x = (m: number) => 50 + (m / END) * 590
  return (
    <div className="vl-model is-clinic">
      <svg viewBox="0 0 660 372" role="img" aria-label={`One morning, ${plan.name.toLowerCase()}: average wait ${Math.round(plan.wait)} minutes, nurse idle for ${Math.round(plan.idle)} minutes`}>
        {[0, 60, 120, 180, 240].map((m) => <g key={m}><path className="vl-grid" d={`M${x(m)} 8V344`} /><text x={x(m)} y="364" textAnchor="middle">{clockOf(m)}</text></g>)}
        {day.visits.map((v, i) => {
          const y = 12 + i * (330 / PATIENTS)
          return (
            <g key={i}>
              <rect className="vl-wait" x={x(v.due)} y={y} width={Math.max(0, x(v.from) - x(v.due))} height="11" />
              <rect className="vl-seen" x={x(v.from)} y={y} width={x(v.to) - x(v.from)} height="11" />
            </g>
          )
        })}
      </svg>
      <div>
        <fieldset className="vl-choice is-list">
          <legend>Try a way of booking</legend>
          {all.map((p) => (
            <label key={p.id}>
              <input type="radio" name="vl-clinic" checked={p.id === id} onChange={() => setId(p.id)} />
              <span>{p.name}<small>Patients wait {Math.round(p.wait)} min, the nurse waits {Math.round(p.idle)}</small></span>
            </label>
          ))}
        </fieldset>
        <p className="vl-key"><i className="vl-wait" /> Waiting <i className="vl-seen" /> With the nurse</p>
        <p className="vl-note">Averages over 600 mornings. The chart shows one of them.</p>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ sums for visitors

/** Little’s law, as something to do while you’re standing there. */
export function Sum() {
  const [ahead, setAhead] = useState(12)
  const [done, setDone] = useState(3)
  const step = (v: number, set: (n: number) => void, label: string, max: number) => (
    <div className="vl-step" role="group" aria-label={label}>
      <button type="button" onClick={() => set(Math.max(1, v - 1))} disabled={v <= 1} aria-label={`Fewer: ${label}`}>−</button>
      <output>{v}</output>
      <button type="button" onClick={() => set(Math.min(max, v + 1))} disabled={v >= max} aria-label={`More: ${label}`}>+</button>
      <span>{label}</span>
    </div>
  )
  const wait = ahead / done
  return (
    <div className="vl-sum">
      {step(ahead, setAhead, 'people ahead of you', 80)}
      {step(done, setDone, 'get served each minute', 20)}
      <p role="status">You’ll wait about <strong>{wait < 1 ? 'under a minute' : `${wait % 1 < 0.05 ? wait.toFixed(0) : wait.toFixed(1)} minutes`}</strong></p>
    </div>
  )
}

/** Why the last bit of spare time is the expensive bit. One desk, random arrivals: wait = service × busy / (1 − busy). */
export function Curve() {
  const [b, setB] = useState(80)
  const wait = (v: number) => (4 * (v / 100)) / (1 - v / 100)
  const X = (v: number) => 46 + ((v - 40) / 60) * 590
  const Y = (w: number) => 300 - Math.min(296, (w / 100) * 290)
  let d = ''
  for (let v = 40; v <= 97.6; v += 0.4) d += `${d ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(wait(v)).toFixed(1)}`
  return (
    <div className="vl-curve">
      <svg viewBox="0 0 660 340" role="img" aria-label="Average wait against how busy the desk is. It climbs slowly, then almost straight up after ninety percent.">
        {[0, 20, 40, 60, 80, 100].map((w) => <g key={w}><path className="vl-grid" d={`M46 ${Y(w)}H640`} /><text x="38" y={Y(w) + 5} textAnchor="end">{w}</text></g>)}
        {[40, 60, 80, 100].map((v) => <text key={v} x={X(v)} y="328" textAnchor="middle">{v}%</text>)}
        <path className="vl-line" d={d} />
        <path className="vl-drop" d={`M${X(b)} 300V${Y(wait(b))}`} />
        <circle cx={X(b)} cy={Y(wait(b))} r="10" />
      </svg>
      <label>
        How busy the desk is <output>{b}%</output>
        <input type="range" min={40} max={97} value={b} onChange={(e) => setB(+e.target.value)} aria-valuetext={`${b} percent busy, average wait ${Math.round(wait(b))} minutes`} />
      </label>
      <p>At {b}% busy, people wait {wait(b) < 10 ? wait(b).toFixed(1) : Math.round(wait(b))} minutes on average for a four-minute job.</p>
    </div>
  )
}
