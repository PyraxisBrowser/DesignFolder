import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import '@fontsource-variable/onest/wght'
import './slipway.css'
import { useStored } from '../../lib/hooks'
import {
  BOATS, DAYS, OPEN, ROWS, SHUT, START, STEP, TASK,
  boatById, clock, firstOpening, highWater, lasts, metres, needs, openings, problem, seek, tideAt, unfit, validPlan,
  type Boat, type Plan, type RowId, type Slot,
} from './yard'

const pct = (m: number) => ((m - OPEN) / (SHUT - OPEN)) * 100
const HOURS = Array.from({ length: (SHUT - OPEN) / 60 + 1 }, (_, i) => OPEN + i * 60)
const TOP = 5.4

const dayName = (i: number) => {
  const d = new Date()
  d.setDate(d.getDate() + i + 1)
  return { short: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }), long: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) }
}

/** Hull from above, bow to the right. Stretches to whatever box it's given. */
function Hull() {
  return (
    <svg className="sl-hull" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M3 5Q1 20 3 35Q40 41 68 37Q88 33 98 20Q88 7 68 3Q40 -1 3 5Z" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** How deep the dock is, hour by hour, in chart colours: green dries, blue is shallow, white is deep. */
function depthWash(day: number, floor: number | null) {
  if (floor === null) return 'var(--land)'
  const stops: string[] = []
  const tint = (d: number) => (d <= 0 ? 'var(--dries)' : d < 1.2 ? 'var(--shoal)' : d < 2.2 ? 'var(--shallow)' : 'var(--deep)')
  for (let m = OPEN; m < SHUT; m += 5) stops.push(`${tint(tideAt(day, m + 2.5) - floor)} ${pct(m)}% ${pct(m + 5)}%`)
  return `linear-gradient(90deg, ${stops.join(',')})`
}

type Drag = { id: string; x: number; y: number; grab: number; slot: Slot | null; why: string | null; home: boolean }

export default function Slipway() {
  const [plan, setPlan] = useStored<Plan>('slipway-plan', START, validPlan, () => sessionStorage)
  const [past, setPast] = useState<Plan[]>([])
  const [day, setDay] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [say, setSay] = useState<{ text: string; bad?: boolean } | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const lane = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const refocus = useRef<string | null>(null)
  const justDragged = useRef(false)

  const active = drag?.id ?? picked
  const boat = active ? boatById(active) : null
  const waiting = BOATS.filter((b) => !plan[b.id])
  const today = BOATS.filter((b) => plan[b.id]?.day === day)

  useEffect(() => {
    if (!refocus.current) return
    root.current?.querySelector<HTMLElement>(`[data-boat="${refocus.current}"]`)?.focus({ preventScroll: true })
    refocus.current = null
  }, [plan])

  const commit = (next: Plan, text: string) => {
    setPast((p) => [...p.slice(-30), plan])
    setPlan(next)
    setSay({ text })
  }
  const put = (id: string, s: Slot) => {
    const b = boatById(id)
    commit({ ...plan, [id]: s }, `${b.name} is on the ${ROWS.find((r) => r.id === s.row)!.name.toLowerCase()}, ${clock(s.start)} to ${clock(s.start + b.minutes)}.`)
  }
  const unplace = (id: string) => {
    const next = { ...plan }
    delete next[id]
    commit(next, `${boatById(id).name} is waiting again.`)
  }
  const undo = () => {
    const last = past[past.length - 1]
    if (!last) return
    setPlan(last)
    setPast(past.slice(0, -1))
    setSay({ text: 'Undone.' })
  }
  const pick = (id: string) => {
    if (justDragged.current) return
    const on = picked === id ? null : id
    setPicked(on)
    setSay(null)
    // On a narrow screen, bring the first open stretch into view.
    const sc = scroller.current
    if (on && sc && sc.scrollWidth > sc.clientWidth) {
      const at = plan[id]?.day === day ? plan[id] : firstOpening(plan, id, day)
      if (at) sc.scrollTo({ left: (pct(at.start) / 100) * lane.current!.offsetWidth - 30, behavior: 'smooth' })
    }
  }
  const nudge = (id: string, dir: 1 | -1) => {
    const at = seek(plan, id, plan[id], dir)
    if (!at) return setSay({ text: `Nothing ${dir > 0 ? 'later' : 'earlier'} works for ${boatById(id).name} on this day.`, bad: true })
    put(id, at)
  }
  const first = (id: string) => {
    const at = firstOpening(plan, id, day)
    if (!at) return setSay({ text: `No opening for ${boatById(id).name} on this day. Try another, the tide will have moved.`, bad: true })
    refocus.current = id
    setPicked(id)
    put(id, at)
  }
  const switchRow = (id: string, dir: 1 | -1) => {
    const i = ROWS.findIndex((r) => r.id === plan[id].row) + dir
    const r = ROWS[i]
    if (!r) return
    const why = unfit(boatById(id), r.id)
    const at = why ? null : seek(plan, id, { ...plan[id], row: r.id }, 0)
    if (!at) return setSay({ text: why ?? `No room on the ${r.name.toLowerCase()} on this day.`, bad: true })
    refocus.current = id
    put(id, at)
  }
  const onKey = (e: KeyboardEvent, id: string) => {
    const placed = !!plan[id]
    const k = e.key
    if (k === 'Escape') setPicked(null)
    else if (!placed && k === 'ArrowUp') first(id)
    else if (placed && (k === 'ArrowLeft' || k === 'ArrowRight')) nudge(id, k === 'ArrowRight' ? 1 : -1)
    else if (placed && (k === 'ArrowUp' || k === 'ArrowDown')) switchRow(id, k === 'ArrowDown' ? 1 : -1)
    else if (placed && (k === 'Delete' || k === 'Backspace')) {
      refocus.current = id
      unplace(id)
    } else return
    if (k !== 'Escape') setPicked(id)
    e.preventDefault()
  }

  /* Where the pointer is on the board, as a slot. */
  const slotAt = (x: number, y: number, grab: number): { row: RowId; start: number } | null => {
    const l = lane.current!
    const hit = [...l.querySelectorAll<HTMLElement>('[data-row]')].find((r) => {
      const b = r.getBoundingClientRect()
      return y >= b.top && y < b.bottom && x >= b.left - 40 && x <= b.right + 40
    })
    if (!hit) return null
    const b = hit.getBoundingClientRect()
    const min = OPEN + ((x - b.left) / b.width) * (SHUT - OPEN) - grab
    return { row: hit.dataset.row as RowId, start: Math.round(min / STEP) * STEP }
  }
  const consider = (id: string, at: { row: RowId; start: number } | null): { slot: Slot | null; why: string | null } => {
    if (!at) return { slot: null, why: null }
    const b = boatById(id)
    const s: Slot = { day, row: at.row, start: Math.min(SHUT - b.minutes, Math.max(OPEN, at.start)) }
    const near = seek(plan, id, s, 0, 30)
    return near ? { slot: near, why: null } : { slot: s, why: problem(plan, id, s) }
  }
  const grab = (e: PointerEvent<HTMLElement>, id: string) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    const from = { x: e.clientX, y: e.clientY }
    const b = boatById(id)
    const box = e.currentTarget.getBoundingClientRect()
    const offset = ((e.clientX - box.left) / box.width) * b.minutes
    let now: Drag | null = null
    const move = (ev: globalThis.PointerEvent) => {
      if (!now && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 5) return
      const c = consider(id, slotAt(ev.clientX, ev.clientY, offset))
      now = { id, x: ev.clientX, y: ev.clientY, grab: offset, ...c, home: !c.slot }
      setDrag(now)
      setHover(null)
    }
    const end = (ev?: Event) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('keydown', esc)
      setDrag(null)
      if (!now) return
      justDragged.current = true
      setTimeout(() => (justDragged.current = false), 0)
      if (ev?.type !== 'pointerup') return
      setPicked(id)
      if (now.why) setSay({ text: now.why, bad: true })
      else if (now.slot) {
        const was = plan[id]
        if (!was || was.day !== now.slot.day || was.row !== now.slot.row || was.start !== now.slot.start) put(id, now.slot)
      } else if (plan[id]) unplace(id)
    }
    const esc = (ev: globalThis.KeyboardEvent) => ev.key === 'Escape' && end()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    window.addEventListener('keydown', esc)
  }
  const tapRow = (e: React.MouseEvent) => {
    if (!picked || justDragged.current || (e.target as HTMLElement).closest('[data-boat]')) return
    const c = consider(picked, slotAt(e.clientX, e.clientY, boatById(picked).minutes / 2))
    if (c.why) setSay({ text: c.why, bad: true })
    else if (c.slot) put(picked, c.slot)
  }

  const curve = useMemo(() => {
    let d = ''
    for (let m = OPEN; m <= SHUT; m += 10) d += `${d ? 'L' : 'M'}${pct(m).toFixed(2)} ${(100 - (tideAt(day, m) / TOP) * 100).toFixed(2)}`
    return d
  }, [day])
  const hw = highWater(day)
  const needRow = boat && ROWS.filter((r) => r.floor !== null && !unfit(boat, r.id)).map((r) => ({ r, need: needs(boat, r.id)! }))[0]
  const draggedOff = drag && !drag.slot

  const job = (b: Boat) => {
    const s = plan[b.id]
    return (
      <button
        key={b.id}
        type="button"
        data-boat={b.id}
        className={`sl-job is-${b.task} ${picked === b.id ? 'is-picked' : ''} ${drag?.id === b.id ? 'is-away' : ''}`}
        style={{ left: `${pct(s.start)}%`, width: `${(b.minutes / (SHUT - OPEN)) * 100}%` }}
        aria-pressed={picked === b.id}
        aria-label={`${b.name}, ${TASK[b.task].toLowerCase()}, ${clock(s.start)} to ${clock(s.start + b.minutes)}`}
        onClick={() => pick(b.id)}
        onPointerDown={(e) => grab(e, b.id)}
        onKeyDown={(e) => onKey(e, b.id)}
      >
        <Hull />
        <span><b>{b.name}</b>{TASK[b.task]}</span>
      </button>
    )
  }

  const placed = boat && plan[boat.id]
  return (
    <div className={`sl ${drag ? 'is-dragging' : ''}`} ref={root}>
      <header className="sl-top">
        <h1>Slipway</h1>
        <div className="sl-days" role="group" aria-label="Day">
          {Array.from({ length: DAYS }, (_, i) => (
            <button key={i} type="button" aria-pressed={i === day} onClick={() => { setDay(i); setSay(null) }}>
              {dayName(i).short}
            </button>
          ))}
        </div>
        <div className="sl-acts">
          <button type="button" onClick={undo} disabled={!past.length}>Undo</button>
          <button type="button" onClick={() => { commit(START, 'Back to how the week started.'); setPicked(null) }}>Start over</button>
        </div>
      </header>

      <div className="sl-scroll" ref={scroller}>
        <div className="sl-board">
          <div className="sl-label is-tide">
            <h2>{dayName(day).long}</h2>
            <p>High water<br />{clock(hw)}, {metres(tideAt(day, hw)).replace(' ', '\u00a0')}</p>
          </div>
          <div
            className="sl-tide"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              setHover(OPEN + ((e.clientX - r.left) / r.width) * (SHUT - OPEN))
            }}
            onPointerLeave={() => setHover(null)}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={`${curve}L100 100L0 100Z`} className="sl-water" />
              <rect x="0" y={100 - (1.3 / TOP) * 100} width="100" height={(1.3 / TOP) * 100} className="sl-ground" />
              <path d={curve} className="sl-curve" vectorEffect="non-scaling-stroke" />
              {needRow && <path d={`M0 ${100 - (needRow.need / TOP) * 100}H100`} className="sl-need" vectorEffect="non-scaling-stroke" />}
            </svg>
            <span className="sl-floor">Floor of the hoist dock</span>
            {needRow && (
              <span className="sl-need-t" style={{ bottom: `${(needRow.need / TOP) * 100}%` }}>
                {boat!.name} needs {metres(needRow.need)} at the {needRow.r.name.toLowerCase()}
              </span>
            )}
            {hover !== null && (
              <span className={`sl-read ${pct(hover) > 85 ? 'is-left' : ''}`} style={{ left: `${pct(hover)}%` }}>
                <i style={{ top: `${100 - (tideAt(day, hover) / TOP) * 100}%` }} />
                <b>{clock(hover)}</b> {metres(tideAt(day, hover))}
              </span>
            )}
          </div>

          <div className="sl-label is-hours" />
          <div className="sl-hours" aria-hidden="true">
            {HOURS.map((h) => <span key={h} style={{ left: `${pct(h)}%` }}>{clock(h)}</span>)}
          </div>

          <div className="sl-labels">
            {ROWS.map((r) => (
              <div key={r.id} className="sl-label">
                <h3>{r.name}</h3>
                <p>{r.limit}</p>
              </div>
            ))}
          </div>
          <div className="sl-lanes" ref={lane} onClick={tapRow}>
            {ROWS.map((r) => {
              const open = boat ? openings(plan, boat.id, day, r.id) : null
              return (
                <div key={r.id} data-row={r.id} className={`sl-lane ${boat ? 'is-asking' : ''}`} style={{ background: depthWash(day, r.floor) }} role="group" aria-label={r.name}>
                  {HOURS.slice(1, -1).map((h) => <i key={h} className="sl-tick" style={{ left: `${pct(h)}%` }} />)}
                  {open && <Shut open={open} />}
                  {open?.map((o) => (
                    <span key={o.from} className="sl-open" style={{ left: `${pct(o.from)}%`, width: `${pct(o.to) - pct(o.from)}%` }} />
                  ))}
                  {today.filter((b) => plan[b.id].row === r.id).map(job)}
                  {drag?.slot?.row === r.id && (
                    <span className={`sl-job is-ghost is-${boat!.task} ${drag.why ? 'is-bad' : ''}`} style={{ left: `${pct(drag.slot.start)}%`, width: `${(boat!.minutes / (SHUT - OPEN)) * 100}%` }}>
                      <Hull />
                      <span><b>{boat!.name}</b>{clock(drag.slot.start)}</span>
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="sl-panel">
        {boat ? (
          <>
            <div>
              <h2>{boat.name}</h2>
              <p>
                {boat.type}, {boat.length} m, {boat.tonnes} t, draws {boat.draft} m. {TASK[boat.task]}, {lasts(boat.minutes)}. {boat.note}
              </p>
            </div>
            <div className="sl-move">
              {placed && placed.day !== day && <button type="button" onClick={() => setDay(placed.day)}>Show {dayName(placed.day).short}</button>}
              {placed && placed.day === day && (
                <>
                  <button type="button" onClick={() => nudge(boat.id, -1)}>Earlier</button>
                  <button type="button" onClick={() => nudge(boat.id, 1)}>Later</button>
                </>
              )}
              {placed ? (
                <button type="button" onClick={() => unplace(boat.id)}>Back to waiting</button>
              ) : (
                <button type="button" className="is-main" onClick={() => first(boat.id)}>Use the first opening</button>
              )}
            </div>
          </>
        ) : (
          <p className="sl-hint">
            <span className="is-mouse">Drag a boat on to the board. Pick one first to see where the tide lets it go.</span>
            <span className="is-touch">Tap a boat to see where the tide lets it go, then tap an open slot.</span>
          </p>
        )}
        <p className={`sl-say ${drag?.why || say?.bad ? 'is-bad' : ''}`} role="status">{drag ? drag.why : say?.text}</p>
      </div>

      <section className={`sl-harbour ${drag && draggedOff && plan[drag.id] ? 'is-target' : ''}`} aria-labelledby="sl-wait">
        <h2 id="sl-wait">{waiting.length ? `${waiting.length} waiting` : 'Nobody waiting'}</h2>
        {waiting.length ? (
          <ul>
            {waiting.map((b) => (
              <li key={b.id} style={{ ['--len' as string]: b.length }}>
                <button
                  type="button"
                  data-boat={b.id}
                  className={`sl-moored is-${b.task} ${picked === b.id ? 'is-picked' : ''} ${drag?.id === b.id ? 'is-away' : ''}`}
                  aria-pressed={picked === b.id}
                  onClick={() => pick(b.id)}
                  onPointerDown={(e) => grab(e, b.id)}
                  onKeyDown={(e) => onKey(e, b.id)}
                >
                  <Hull />
                  <b>{b.name}</b>
                  <span>{TASK[b.task]}, draws {b.draft} m</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>Every boat has a slot this week. Change the day to see where they went.</p>
        )}
      </section>

      <footer className="sl-foot">
        <p className="sl-legend"><span><i className="is-dries" />Dock is dry</span><span><i className="is-shoal" />Under 1.2 m</span><span><i className="is-shallow" />Under 2.2 m</span><span><i className="is-deep" />Deeper</span></p>
        <p className="sl-keys">Keyboard: up arrow places a waiting boat. On the board, arrows move it and Delete sends it back.</p>
        <p>Demo yard, simplified tides. Not for navigation. Changes stay in this tab.</p>
      </footer>

      {draggedOff && (
        <span className={`sl-moored is-flying is-${boat!.task}`} style={{ left: drag.x, top: drag.y, ['--len' as string]: boat!.length }} aria-hidden="true">
          <Hull />
          <b>{boat!.name}</b>
        </span>
      )}
    </div>
  )
}

/** The inverse of the openings, hatched. */
function Shut({ open }: { open: { from: number; to: number }[] }) {
  const gaps: [number, number][] = []
  let at = OPEN
  for (const o of open) {
    if (o.from > at) gaps.push([at, o.from])
    at = o.to
  }
  if (at < SHUT) gaps.push([at, SHUT])
  return gaps.map(([a, b]) => <span key={a} className="sl-shut" style={{ left: `${pct(a)}%`, width: `${pct(b) - pct(a)}%` }} />)
}
