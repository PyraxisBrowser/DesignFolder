import { useEffect, useRef, useState, type FormEvent } from 'react'
import '@fontsource-variable/gabarito/wght'
import './dunnock.css'
import { checkForm, isEmail } from '../../lib/form'
import { useReducedMotion } from '../../lib/hooks'
import BikeDrawing from './BikeDrawing'
import { BASE, COLORS, EXTRAS, GEAR, HEIGHT, SIZES, bike, feet, gbp, sizeFor, speedFor, type ColorId, type ExtraId } from './fit'

const SHOPS = ['Bristol, Old Market', 'Leeds, Kirkgate', 'Glasgow, Finnieston', 'Norwich, St Benedicts']
const autoInseam = (cm: number) => Math.round(cm * 0.46)

export default function Dunnock() {
  const reduced = useReducedMotion()
  const [height, setHeight] = useState(172)
  const [leg, setLeg] = useState<number | null>(null)
  const inseam = leg ?? autoInseam(height)
  const [color, setColor] = useState<ColorId>('berry')
  const c = COLORS.find((x) => x.id === color)!
  const [extras, setExtras] = useState<ExtraId[]>(['guards'])
  const [rpm, setRpm] = useState(65)
  const [gear, setGear] = useState(3)
  const [km, setKm] = useState(5)
  const [riding, setRiding] = useState(false)
  const [crank, setCrank] = useState(-35)
  const [form, setForm] = useState({ name: '', email: '', shop: '' })
  const [errors, setErrors] = useState<Partial<Record<'name' | 'email' | 'shop', string>>>({})
  const [done, setDone] = useState(false)
  const rideRef = useRef<HTMLDivElement>(null)

  const size = sizeFor(height)
  const b = bike(height, inseam)
  const chosen = EXTRAS.filter((e) => extras.includes(e.id))
  const kg = BASE.kg + (height - 172) * 0.02 + chosen.reduce((n, e) => n + e.kg, 0)
  const price = BASE.price + chosen.reduce((n, e) => n + e.price, 0)
  const kmh = speedFor(rpm, gear)
  const minutes = Math.max(1, Math.round((km / kmh) * 60))

  // Pedal only while asked to, and only while the ride is on screen.
  useEffect(() => {
    if (!riding || reduced) return
    let raf = 0
    let last = performance.now()
    let seen = true
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
    if (rideRef.current) io.observe(rideRef.current)
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      if (seen) setCrank((a) => (a - rpm * 6 * dt) % 36000)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [riding, rpm, reduced])

  const toggle = (id: ExtraId) => setExtras((x) => (x.includes(id) ? x.filter((e) => e !== id) : [...x, id]))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = checkForm(
      { shop: !form.shop && 'Choose a shop', name: !form.name.trim() && 'Enter your name', email: !isEmail(form.email) && 'Enter an email address like name@example.com' },
      (k) => `du-${k}`,
    )
    setErrors(errs)
    setDone(!Object.keys(errs).length)
  }
  const vars = { ['--page' as string]: c.page, ['--ink' as string]: c.ink, ['--frame' as string]: c.frame }

  const colorPicker = (name: string) => (
    <fieldset className="du-colors">
      <legend>Colour: <strong>{c.name}</strong></legend>
      {COLORS.map((x) => (
        <label key={x.id} style={{ background: x.frame }} className={x.id === color ? 'is-on' : undefined}>
          <input type="radio" name={name} checked={x.id === color} onChange={() => setColor(x.id)} />
          <span className="sr-only">{x.name}</span>
        </label>
      ))}
    </fieldset>
  )

  return (
    <div className="du" style={vars}>
      <header className="du-top">
        <p className="du-word">Dunnock</p>
        <nav aria-label="Sections">
          <a href="#du-load">Load it</a>
          <a href="#du-ride">Ride it</a>
          <a href="#du-sizes">Sizes</a>
        </nav>
        <a className="du-btn is-small" href="#du-test">Test ride</a>
      </header>

      <section className="du-hero" aria-labelledby="du-h1">
        <div className="du-ask">
          <h1 id="du-h1">How tall are you?</h1>
          <div className="du-height">
            <output htmlFor="du-height">{height}<small>cm</small></output>
            <p>{feet(height)}</p>
          </div>
          <label className="du-range">
            <span className="sr-only">Your height</span>
            <input id="du-height" type="range" min={HEIGHT.min} max={HEIGHT.max} value={height} onChange={(e) => { setHeight(Number(e.target.value)); setLeg(null) }} aria-valuetext={`${height} centimetres, size ${size.id}`} />
          </label>
          <label className="du-range is-leg">
            <span>Inside leg <strong>{inseam} cm</strong></span>
            <input type="range" min={autoInseam(height) - 6} max={autoInseam(height) + 6} value={inseam} onChange={(e) => setLeg(Number(e.target.value))} />
          </label>
          <p className="du-verdict" aria-live="polite">
            You’re a size <strong>{size.id}</strong>. We’d set the saddle {Math.round((b.saddle[1] + 345) / 10)} cm off the ground.
          </p>
        </div>
        <div className="du-stage">
          <BikeDrawing height={height} inseam={inseam} frame={c.frame} ink={c.ink} extras={extras} measure label={`A size ${size.id} Dunnock in ${c.name.toLowerCase()} with a ${height} centimetre rider`} />
        </div>
        <div className="du-buybar">
          <p><strong>{gbp(price)}</strong> {kg.toFixed(1)} kg</p>
          {colorPicker('du-c1')}
          <p className="du-line">A seven-speed city bike with a belt instead of a chain. No oil, no rust, no trouser clips.</p>
        </div>
      </section>

      <section className="du-load" id="du-load" aria-labelledby="du-load-h">
        <div className="du-load-pic">
          <BikeDrawing height={height} inseam={inseam} frame={c.frame} ink={c.ink} extras={extras} showRider={false} />
        </div>
        <div>
          <h2 id="du-load-h">Load it up</h2>
          <p className="du-lede">The frame has a mount for everything below. Nothing needs a clamp or a cable tie.</p>
          <ul className="du-extras">
            {EXTRAS.map((e) => (
              <li key={e.id}>
                <label className={extras.includes(e.id) ? 'is-on' : undefined}>
                  <input type="checkbox" checked={extras.includes(e.id)} onChange={() => toggle(e.id)} />
                  <span><strong>{e.name}</strong>{e.note}</span>
                  <span className="du-cost">{gbp(e.price)}<small>{e.kg} kg</small></span>
                </label>
              </li>
            ))}
          </ul>
          <p className="du-sum" aria-live="polite">{gbp(price)} and {kg.toFixed(1)} kg, all in.</p>
        </div>
      </section>

      <section className="du-ride" id="du-ride" aria-labelledby="du-ride-h" ref={rideRef}>
        <div className="du-ride-head">
          <h2 id="du-ride-h">Your ride to work, in {minutes} minutes</h2>
          <p>{kmh.toFixed(0)} km/h for {km} km, on the flat, with no red lights. You know your own red lights.</p>
        </div>
        <div className="du-road" style={{ ['--go' as string]: `${((-crank - 35) / 360) * -19}cqw` }}>
          <div className="du-hills" aria-hidden="true">
            <svg viewBox="0 0 1200 220" preserveAspectRatio="none"><path d="M0 220V120Q150 40 300 120T600 120T900 120T1200 120V220Z" /></svg>
            <svg viewBox="0 0 1200 220" preserveAspectRatio="none"><path d="M0 220V120Q150 40 300 120T600 120T900 120T1200 120V220Z" /></svg>
          </div>
          <BikeDrawing className="du-rider" height={height} inseam={inseam} frame={c.frame} ink={c.ink} extras={extras} crank={crank} />
        </div>
        <div className="du-dash">
          {!reduced && (
            <button type="button" className="du-btn" aria-pressed={riding} onClick={() => setRiding((r) => !r)}>
              {riding ? 'Stop pedalling' : 'Start pedalling'}
            </button>
          )}
          <label className="du-range">
            <span>Legs <strong>{rpm} turns a minute</strong></span>
            <input type="range" min={40} max={100} value={rpm} onChange={(e) => setRpm(Number(e.target.value))} />
          </label>
          <fieldset className="du-gears">
            <legend>Gear</legend>
            {GEAR.hub.map((_, i) => (
              <label key={i} className={gear === i ? 'is-on' : undefined}>
                <input type="radio" name="du-gear" checked={gear === i} onChange={() => setGear(i)} />
                {i + 1}
              </label>
            ))}
          </fieldset>
          <label className="du-range">
            <span>Distance <strong>{km} km</strong></span>
            <input type="range" min={1} max={20} value={km} onChange={(e) => setKm(Number(e.target.value))} />
          </label>
        </div>
      </section>

      <section className="du-sizes" id="du-sizes" aria-labelledby="du-sizes-h">
        <h2 id="du-sizes-h">Five sizes, drawn to the same scale</h2>
        <ul>
          {SIZES.map((s) => {
            const cm = Math.round((Math.max(150, s.from) + Math.min(200, s.to)) / 2)
            return (
              <li key={s.id} className={s.id === size.id ? 'is-mine' : undefined}>
                <button type="button" onClick={() => { setHeight(cm); setLeg(null) }} aria-pressed={s.id === size.id}>
                  <BikeDrawing height={cm} inseam={autoInseam(cm)} frame={c.frame} ink={c.ink} showRider={false} />
                  <strong>{s.id}</strong>
                  <span>{Math.max(150, s.from)} to {Math.min(200, s.to)} cm</span>
                  <span>Seat tube {s.st / 10} cm</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p>Between two sizes? Take the smaller one for a quicker bike and the larger one for a calmer one.</p>
      </section>

      <section className="du-test" id="du-test" aria-labelledby="du-test-h">
        <div>
          <h2 id="du-test-h">Try a size {size.id}</h2>
          <p className="du-lede">Twenty minutes, any weather. We’ll set the saddle before you arrive.</p>
          {colorPicker('du-c2')}
        </div>
        {done ? (
          <div className="du-done" role="status">
            <h3>That would be booked</h3>
            <p>
              {form.name.trim()}, a size {size.id} in {c.name.toLowerCase()} would be waiting at {form.shop}, saddle at {Math.round((b.saddle[1] + 345) / 10)} cm
              {chosen.length > 0 && `, with ${chosen.map((e) => e.name.toLowerCase()).join(', ')}`}.
            </p>
            <p>This is a demo, so nothing was booked or sent.</p>
            <button type="button" className="du-btn" onClick={() => setDone(false)}>Change it</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="du-field">
              <label htmlFor="du-shop">Shop</label>
              <select id="du-shop" value={form.shop} aria-invalid={!!errors.shop || undefined} aria-describedby={errors.shop ? 'du-shop-err' : undefined} onChange={(e) => setForm({ ...form, shop: e.target.value })}>
                <option value="">Choose one</option>
                {SHOPS.map((s) => <option key={s}>{s}</option>)}
              </select>
              {errors.shop && <p className="du-err" id="du-shop-err">{errors.shop}</p>}
            </div>
            {(['name', 'email'] as const).map((k) => (
              <div className="du-field" key={k}>
                <label htmlFor={`du-${k}`}>{k === 'name' ? 'Name' : 'Email'}</label>
                <input id={`du-${k}`} type={k === 'email' ? 'email' : 'text'} autoComplete={k} value={form[k]} aria-invalid={!!errors[k] || undefined} aria-describedby={errors[k] ? `du-${k}-err` : undefined} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                {errors[k] && <p className="du-err" id={`du-${k}-err`}>{errors[k]}</p>}
              </div>
            ))}
            <button type="submit" className="du-btn">Book a test ride</button>
            <p className="du-note">Demo form. It checks your entries here and sends nothing.</p>
          </form>
        )}
      </section>
      <footer className="du-foot"><p>Dunnock is a fictional bike. A dunnock is a small brown bird, easily missed, always busy.</p></footer>
    </div>
  )
}
