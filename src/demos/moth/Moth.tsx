import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import '@fontsource-variable/besley/wght'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import './moth.css'
import { checkForm, isEmail } from '../../lib/form'
import { useReducedMotion } from '../../lib/hooks'
import { CABINS, CARRIAGE, END, STOPS, cabinById, css, skyAt, taken, timeAt, type CabinId } from './journey'
import WindowView from './WindowView'

const eur = (n: number) => `€${n}`

/** The next fortnight. The Moth rests on Mondays. */
function nights() {
  const out: { key: string; day: string; date: string; long: string; runs: boolean }[] = []
  for (let i = 1; i <= 14; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    out.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      day: d.toLocaleDateString('en-GB', { weekday: 'short' }),
      date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      long: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
      runs: d.getDay() !== 1,
    })
  }
  return out
}

/** Cutaway of a cabin, 1 unit to the centimetre. */
function CabinDrawing({ id }: { id: CabinId }) {
  const bunk = (x: number, y: number, w: number) => (
    <g key={`${x}${y}`}>
      <rect x={x} y={y} width={w} height={9} rx={2} className="mo-d-wood" />
      <rect x={x + 2} y={y - 12} width={w - 4} height={13} rx={5} className="mo-d-sheet" />
      <path d={`M${x + w * 0.36} ${y - 13}H${x + w - 4}q3 0 3 4v10H${x + w * 0.36}z`} className="mo-d-blanket" />
      <rect x={x + 5} y={y - 19} width={30} height={11} rx={5} className="mo-d-pillow" />
    </g>
  )
  return (
    <svg viewBox="0 0 300 250" aria-hidden="true">
      <path d="M8 246V44Q8 8 50 8H250Q292 8 292 44V246Z" className="mo-d-shell" />
      <rect x={id === 'solo' ? 60 : 118} y={62} width={id === 'solo' ? 112 : 64} height={id === 'solo' ? 74 : 92} rx={12} className="mo-d-glass" />
      {id === 'nest' && [bunk(16, 214, 98), bunk(16, 120, 98), bunk(186, 214, 98), bunk(186, 120, 98), <path key="l" d="M124 246V88M142 246V88M124 118h18M124 148h18M124 178h18M124 208h18" className="mo-d-line" />]}
      {id === 'duo' && [
        bunk(16, 214, 168),
        bunk(16, 118, 168),
        <path key="l" d="M192 246V92M208 246V92M192 120h16M192 150h16M192 180h16M192 210h16" className="mo-d-line" />,
        <path key="b" d="M232 168h48v10q0 14 -24 14t-24 -14zM256 168v-16h-9M256 192v54" className="mo-d-line is-fill" />,
        <circle key="m" cx={256} cy={116} r={18} className="mo-d-glass" />,
      ]}
      {id === 'solo' && [
        bunk(16, 206, 176),
        <path key="w" d="M206 12V246" className="mo-d-line" />,
        <path key="s" d="M226 60h30q10 0 10 10v10M256 80h20M260 90l-4 34M266 90v36M272 90l4 34" className="mo-d-line" />,
        <path key="t" d="M232 210h36q0 22 -14 24v12h-12v-12q-10 -2 -10 -24zM262 178h14v32h-14z" className="mo-d-line is-fill" />,
        <path key="g" d="M170 176l3 12h8l3 -12zM177 188v9M171 197h12" className="mo-d-line" />,
      ]}
      <circle cx={id === 'solo' ? 34 : 150} cy={id === 'solo' ? 84 : 34} r={7} className="mo-d-lamp" />
    </svg>
  )
}

export default function Moth() {
  const reduced = useReducedMotion()
  const runRef = useRef<HTMLElement>(null)
  const [t, setT] = useState(0)
  const allNights = useMemo(nights, [])
  const [night, setNight] = useState(() => allNights.find((n) => n.runs)!.key)
  const [people, setPeople] = useState(2)
  const [cabin, setCabin] = useState<CabinId>('duo')
  const [beds, setBeds] = useState<number[]>([])
  const [form, setForm] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState<Partial<Record<'beds' | 'name' | 'email', string>>>({})
  const [ticket, setTicket] = useState(false)

  // Scroll position is the time of night.
  useEffect(() => {
    let raf = 0
    const read = () => {
      const el = runRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      setT(Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * END)
    }
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])
  const jump = useCallback((to: number, smooth = false) => {
    const el = runRef.current!
    const top = el.getBoundingClientRect().top + scrollY
    window.scrollTo({ top: top + (to / END) * (el.offsetHeight - innerHeight), behavior: smooth ? 'smooth' : 'instant' })
  }, [])

  const stopIndex = Math.max(0, STOPS.filter((s) => t >= s.t - 14).length - 1)
  const stop = STOPS[stopIndex]
  const wall = css(skyAt(t).wall)

  const chosen = cabinById(cabin)
  const n = allNights.find((x) => x.key === night)!
  const free = CARRIAGE.filter((r) => r.cabin === cabin).flatMap((r) => r.beds).filter((b) => !taken(night, b)).length
  const full = free < people
  const toggleBed = (b: number) => {
    setErrors((e) => ({ ...e, beds: undefined }))
    setBeds((x) => (x.includes(b) ? x.filter((y) => y !== b) : [...x, b].slice(-people)))
  }
  const reset = (f: () => void) => {
    f()
    setBeds([])
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = checkForm(
      {
        beds:
          !full && beds.length !== people && `Choose ${people - beds.length} more ${people - beds.length === 1 ? 'bed' : 'beds'} on the plan`,
        name: !form.name.trim() && 'Enter the name for the ticket',
        email: !isEmail(form.email) && 'Enter an email address like name@example.com',
      },
      (k) => `mo-${k}`,
    )
    setErrors(errs)
    if (full) return document.getElementById('mo-beds')?.focus()
    if (!Object.keys(errs).length) setTicket(true)
  }

  return (
    <div className="mo">
      <section className="mo-run" ref={runRef} aria-label="The journey" style={{ ['--wall' as string]: wall }}>
        <div className="mo-cabin">
          <header className="mo-top">
            <h1>The Moth</h1>
            <p>Basel to Trieste, overnight</p>
            <a href="#mo-book" className="mo-btn">Choose a bed</a>
          </header>
          <div className="mo-window">
            <WindowView t={t} still={reduced} />
          </div>
          <div className="mo-tell">
            <p className="mo-clock"><time>{timeAt(t)}</time></p>
            <div key={stopIndex} className="mo-story">
              <p className="mo-place">{stop.place}</p>
              <h2>{stop.title}</h2>
              <p>{stop.text}</p>
            </div>
          </div>
          <div className="mo-line">
            <div className="mo-track">
              <input
                type="range"
                min={0}
                max={END}
                value={Math.round(t)}
                onChange={(e) => jump(Number(e.target.value))}
                aria-label="Time of night"
                aria-valuetext={`${timeAt(t)}, ${stop.place}`}
              />
              <i style={{ width: `${(t / END) * 100}%` }} />
            </div>
            <ol>
              {STOPS.filter((s) => s.station).map((s) => (
                <li key={s.place} style={{ left: `${(s.t / END) * 100}%` }} className={t >= s.t - 2 ? 'is-past' : undefined}>
                  <button type="button" onClick={() => jump(s.t, !reduced)}>
                    {s.place.replace('Venice ', '')}
                    <span>{timeAt(s.t)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mo-cabins" aria-labelledby="mo-cab-h">
        <div className="mo-cab-head">
          <h2 id="mo-cab-h">Three ways to sleep through Milan</h2>
          <p>Every cabin has a window that opens a hand’s width, a lamp each, and sheets that were ironed this afternoon.</p>
        </div>
        <ul>
          {CABINS.map((c) => (
            <li key={c.id} className={c.id === cabin ? 'is-on' : undefined}>
              <CabinDrawing id={c.id} />
              <h3>{c.name} <span>{eur(c.price)} a bed</span></h3>
              <p>{c.line}</p>
              <ul>{c.has.map((h) => <li key={h}>{h}</li>)}</ul>
              <button type="button" className="mo-btn is-line" aria-pressed={c.id === cabin} onClick={() => reset(() => setCabin(c.id))}>
                {c.id === cabin ? `${c.name} chosen` : `Choose ${c.name}`}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mo-book" id="mo-book" aria-labelledby="mo-book-h">
        <h2 id="mo-book-h">{ticket ? 'Sleep well' : 'Choose a bed'}</h2>
        {ticket ? (
          <div className="mo-done" role="status">
            <div className="mo-ticket">
              <div>
                <p className="mo-tk-name">The Moth</p>
                <p className="mo-tk-route"><span>Basel<b>{timeAt(0)}</b></span><i aria-hidden="true" /><span>Trieste<b>{timeAt(END)}</b></span></p>
                <dl>
                  <div><dt>Night of</dt><dd>{n.long}</dd></div>
                  <div><dt>Name</dt><dd>{form.name.trim()}</dd></div>
                  <div><dt>Cabin</dt><dd>{chosen.name}</dd></div>
                  <div><dt>{beds.length === 1 ? 'Bed' : 'Beds'}</dt><dd>{[...beds].sort((a, b) => a - b).join(', ')}</dd></div>
                </dl>
              </div>
              <p className="mo-stub">Demo<span>Not valid for travel</span></p>
            </div>
            <p>This is a demo booking. No bed is held, nothing was paid and no email is on its way.</p>
            <button type="button" className="mo-btn" onClick={() => setTicket(false)}>Change the booking</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <fieldset className="mo-nights">
              <legend>Which night?</legend>
              <div>
                {allNights.map((x) => (
                  <label key={x.key} className={`${x.key === night ? 'is-on' : ''} ${x.runs ? '' : 'is-off'}`}>
                    <input type="radio" name="mo-night" disabled={!x.runs} checked={x.key === night} onChange={() => reset(() => setNight(x.key))} />
                    {x.day}
                    <b>{x.date}</b>
                    {!x.runs && <small>No train</small>}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mo-pair">
              <fieldset className="mo-seg">
                <legend>How many of you?</legend>
                {[1, 2, 3, 4].map((p) => (
                  <label key={p} className={p === people ? 'is-on' : undefined}>
                    <input type="radio" name="mo-people" checked={p === people} onChange={() => reset(() => setPeople(p))} />
                    {p}
                  </label>
                ))}
              </fieldset>
              <fieldset className="mo-seg">
                <legend>Which cabin?</legend>
                {CABINS.map((c) => (
                  <label key={c.id} className={c.id === cabin ? 'is-on' : undefined}>
                    <input type="radio" name="mo-cabin" checked={c.id === cabin} onChange={() => reset(() => setCabin(c.id))} />
                    {c.name}, {eur(c.price)}
                  </label>
                ))}
              </fieldset>
            </div>

            <fieldset className="mo-plan" id="mo-beds" tabIndex={-1}>
              <legend>
                Pick {people === 1 ? 'your bed' : `${people} beds`}. <span aria-live="polite">{beds.length} of {people} chosen</span>
              </legend>
              {full && (
                <p className="mo-err" role="status">
                  {free === 0 ? 'No' : `Only ${free}`} {chosen.name} {free === 1 ? 'bed is' : 'beds are'} free that night. Try another cabin or another night.
                </p>
              )}
              {errors.beds && <p className="mo-err">{errors.beds}</p>}
              <div className="mo-carriage">
                <div className="mo-corridor" aria-hidden="true">Corridor</div>
                <div className="mo-rooms">
                  {CARRIAGE.map((r) => (
                    <div key={r.beds[0]} className={`mo-room is-${r.cabin} ${r.cabin === cabin ? 'is-open' : ''}`}>
                      {r.beds.map((b) => {
                        const gone = taken(night, b)
                        const off = gone || r.cabin !== cabin
                        return (
                          <label key={b} className={`${beds.includes(b) ? 'is-on' : ''} ${gone ? 'is-gone' : ''}`}>
                            <input type="checkbox" checked={beds.includes(b)} disabled={off} onChange={() => toggleBed(b)} aria-label={`${cabinById(r.cabin).name} bed ${b}${gone ? ', taken' : ''}`} />
                            {b}
                          </label>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <p className="mo-key"><i className="is-free" />Free<i className="is-mine" />Yours<i className="is-gone" />Taken</p>
            </fieldset>

            <div className="mo-pair">
              {(['name', 'email'] as const).map((k) => (
                <div key={k} className="mo-field">
                  <label htmlFor={`mo-${k}`}>{k === 'name' ? 'Name on the ticket' : 'Email'}</label>
                  <input id={`mo-${k}`} type={k === 'email' ? 'email' : 'text'} autoComplete={k} value={form[k]} aria-invalid={!!errors[k] || undefined} aria-describedby={errors[k] ? `mo-${k}-err` : undefined} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  {errors[k] && <p className="mo-err" id={`mo-${k}-err`}>{errors[k]}</p>}
                </div>
              ))}
            </div>
            <div className="mo-total">
              <p aria-live="polite"><strong>{eur(chosen.price * people)}</strong> {people} in {chosen.name}, {n.long}</p>
              <button type="submit" className="mo-btn">Book {people === 1 ? 'this bed' : 'these beds'}</button>
            </div>
            <p className="mo-note">Demo booking. No bed is held and no payment is asked for.</p>
          </form>
        )}
      </section>
      <footer className="mo-foot"><p>The Moth is a fictional train. The line it runs on is real, and lovely.</p></footer>
    </div>
  )
}
