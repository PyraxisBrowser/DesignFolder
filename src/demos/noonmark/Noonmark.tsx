import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import '@fontsource-variable/ysabeau-office/wght'
import '@fontsource-variable/ysabeau-office/wght-italic'
import './noonmark.css'
import { checkForm, isEmail } from '../../lib/form'
import { ThemeSwitch, useTheme } from '../../lib/theme'
import { CITIES, clock, coords, dayIndexIn, dayName, duration, minutesNow, solar, spoken, sunFor } from './sun'
import Watch, { Dial, Hand, STRAPS } from './Watch'
import YearChart from './YearChart'

/** The 3D watch brings its own library, so it loads after the page has drawn. */
const Story = lazy(() => import('./Story'))

const PRICE = 2850
const ENGRAVING = 90
const chf = (n: number) => `CHF ${n.toLocaleString('en-US').replace(',', '’')}`
const guessCity = () => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  return (CITIES.find((c) => c.tz === tz || (tz === 'Asia/Calcutta' && c.id === 'mumbai')) ?? CITIES[5]).id
}

/** Clock against sun, in x; height of the sun, in y. A year of noons makes the figure of eight. */
const ANALEMMA = Array.from({ length: 365 }, (_, d) => {
  const { eot, dec } = solar(d)
  return [eot * 9, ((-dec * 180) / Math.PI) * 8 - 18] as const
})

function Analemma({ day, onDay }: { day: number; onDay: (d: number) => void }) {
  const [x, y] = ANALEMMA[day]
  const marks: [day: number, side: -1 | 0 | 1][] = [[0, 0], [31, -1], [59, -1], [90, -1], [120, 1], [151, 1], [181, -1], [212, -1], [243, -1], [273, 1], [304, 1], [334, 1]]
  return (
    <svg className="nm-analemma" viewBox="-230 -226 460 470" role="img" aria-label="A figure of eight: the sun’s position at noon on every day of the year">
      <path d="M0 -224V206" className="nm-axis" />
      {[-15, -10, -5, 5, 10, 15].map((m) => (
        <g key={m}>
          <path d={`M${m * 9} 206v8`} className="nm-axis" />
          <text x={m * 9} y={232} textAnchor="middle">{Math.abs(m)}</text>
        </g>
      ))}
      <path d={`M${ANALEMMA.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`} className="nm-eight" />
      {marks.map(([d, side]) => {
        const [mx, my] = ANALEMMA[d]
        return (
          <g key={d} className="nm-mark" onClick={() => onDay(d)}>
            <circle cx={mx} cy={my} r="14" fill="transparent" />
            <circle cx={mx} cy={my} r="3.6" />
            <text x={mx + side * 12} y={my + (side ? 0 : 20)} dy="0.35em" textAnchor={side < 0 ? 'end' : side > 0 ? 'start' : 'middle'}>
              {dayName(d).split(' ')[1]}
            </text>
          </g>
        )
      })}
      <circle cx={x} cy={y} r="10" className="nm-sun" />
    </svg>
  )
}

export default function Noonmark() {
  const [theme, setTheme] = useTheme('noonmark')
  const [cityId, setCityId] = useState(guessCity)
  const city = CITIES.find((c) => c.id === cityId)!
  const [now, setNow] = useState(() => new Date())
  const today = dayIndexIn(now, city.tz)
  const [picked, setPicked] = useState<number | null>(null)
  const day = picked ?? today
  const [strapId, setStrapId] = useState('ink')
  const strap = STRAPS.find((s) => s.id === strapId)!
  const [reading, setReading] = useState(975)
  const [engrave, setEngrave] = useState('')
  const [form, setForm] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(t)
  }, [])

  const sun = useMemo(() => sunFor(city, day), [city, day])
  const minutes = minutesNow(now, city.tz)
  const allDay = sun.day >= 719
  const noSun = sun.day <= 1
  const early = sun.noon - 720
  const drift = Math.round(Math.abs(sun.eot))
  const engraved = engrave.trim()
  const total = PRICE + (engraved ? ENGRAVING : 0)

  const pickCity = (id: string) => {
    setCityId(id)
    setPicked(null)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = checkForm(
      { name: !form.name.trim() && 'Enter your name', email: !isEmail(form.email) && 'Enter an email address like name@example.com' },
      (k) => `nm-${k}`,
    )
    setErrors(errs)
    if (!Object.keys(errs).length) setDone(form.name.trim())
  }

  return (
    <div className="nm" data-theme={theme}>
      <ThemeSwitch theme={theme} onTheme={setTheme} className="nm-theme" />
      <section className="nm-hero" aria-labelledby="nm-h1">
        <div className="nm-lead">
          <p className="nm-word">Noonmark</p>
          <h1 id="nm-h1">A watch cut for where you live</h1>
          <p>
            One hand goes round once a day. The pale part of the dial is daylight, today, at your latitude. When the hand
            crosses into the blue, the sun has set.
          </p>
          <a className="nm-btn" href="#nm-order">Order for {city.name}</a>
          <p className="nm-quiet">{chf(PRICE)}, 39 mm, hand-wound</p>
        </div>

        <div className="nm-watch" role="img" aria-label={`Noonmark showing ${spoken(minutes)} in ${city.name}`}>
          <Watch sun={sunFor(city, day)} minutes={minutes} strap={strap} />
        </div>

        <div className="nm-almanac">
          <label className="nm-select">
            <span>Cut for</span>
            <select value={cityId} onChange={(e) => pickCity(e.target.value)}>
              {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <dl aria-live="polite">
            <div><dt>Latitude</dt><dd>{coords(city).split(', ')[0]}</dd></div>
            <div><dt>Time there now</dt><dd>{clock(minutes)}</dd></div>
            <div><dt>{picked == null ? 'Today' : 'Date shown'}</dt><dd>{dayName(day)}</dd></div>
            <div><dt>Sunrise</dt><dd>{allDay ? 'Sun stays up' : noSun ? 'No sunrise' : clock(sun.noon - sun.day)}</dd></div>
            <div><dt>Sun highest</dt><dd>{clock(sun.noon)}</dd></div>
            <div><dt>Sunset</dt><dd>{allDay ? 'No sunset' : noSun ? 'Sun stays down' : clock(sun.noon + sun.day)}</dd></div>
            <div><dt>Daylight</dt><dd>{duration(sun.day * 2)}</dd></div>
          </dl>
          {picked != null && <button type="button" className="nm-link" onClick={() => setPicked(null)}>Back to today</button>}
        </div>
      </section>

      <Suspense fallback={<div className="nm-story" aria-hidden="true" />}>
        <Story city={city} onCity={pickCity} day={day} minutes={minutes} strap={strap} engraving={engraved} dark={theme === 'dark'} />
      </Suspense>

      <section className="nm-sec" id="nm-year" aria-labelledby="nm-year-h">
        <div className="nm-intro">
          <h2 id="nm-year-h">The dial opens and closes with the year</h2>
          <p>
            The two fans follow the length of the day. The wheel that moves them is cut to the curve of your latitude, so a
            watch made for {city.name} is right in {city.name} and wrong almost everywhere else. Drag through the year.
          </p>
        </div>
        <div className="nm-year-row">
          <svg className="nm-mini" viewBox="-206 -206 412 412" aria-hidden="true">
            <circle r="205" fill="#2a3647" />
            <Dial sun={sun} plain />
          </svg>
          <div>
            <YearChart city={city} day={day} onDay={setPicked} />
            <p className="nm-readout" aria-live="polite">
              {allDay
                ? `On ${dayName(day)} the sun never sets in ${city.name}.`
                : noSun
                  ? `On ${dayName(day)} the sun never rises in ${city.name}.`
                  : `On ${dayName(day)} ${city.name} gets ${duration(sun.day * 2)} of daylight, from ${clock(sun.noon - sun.day)} to ${clock(sun.noon + sun.day)}.`}
            </p>
          </div>
        </div>
      </section>

      <section className="nm-read" aria-labelledby="nm-read-h">
        <div className="nm-read-dial">
          <svg viewBox="-112 -60 224 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            {/* The dial turns under a fixed hand, so the part being read stays in view. */}
            <g transform={`translate(0 152) rotate(${-(((reading - 720) / 1440) * 360)})`}>
              <circle r="205" fill="#2a3647" />
              <Dial sun={sun} plain />
              <Hand minutes={reading} />
            </g>
          </svg>
        </div>
        <div className="nm-read-copy">
          <h2 id="nm-read-h">Reading one hand</h2>
          <p>Each small line is ten minutes. You read the time to the nearest five, which is as closely as most days need.</p>
          <p className="nm-say" aria-live="polite">{spoken(reading).replace(/^./, (c) => c.toUpperCase())}</p>
          <input
            type="range"
            className="nm-range"
            aria-label="Move the hand"
            min={0}
            max={1435}
            step={5}
            value={reading}
            onChange={(e) => setReading(Number(e.target.value))}
            aria-valuetext={spoken(reading)}
          />
        </div>
      </section>

      <section className="nm-wander" aria-labelledby="nm-wander-h">
        <Analemma day={day} onDay={setPicked} />
        <div>
          <h2 id="nm-wander-h">Noon moves</h2>
          <p>
            The earth’s path is not a perfect circle and its axis leans, so the sun runs ahead of the clock or behind it, by up to
            sixteen minutes. Photograph it at the same time every day for a year and it draws this figure.
          </p>
          <p>
            The red mark on the rim of the dial follows it. On {dayName(day)} the sun is{' '}
            {drift === 0 ? 'level with the clock' : `${drift} ${drift === 1 ? 'minute' : 'minutes'} ${sun.eot > 0 ? 'ahead of' : 'behind'} the clock`}.
            {Math.abs(early) > 5 &&
              ` Add ${city.name}’s place in its time zone and the sun is highest at ${clock(sun.noon)}.`}
          </p>
          <p className="nm-quiet">Pick a month on the figure, or use the slider above. Figures across the bottom are minutes.</p>
        </div>
      </section>

      <section className="nm-sec nm-make" aria-labelledby="nm-make-h">
        <div className="nm-intro">
          <h2 id="nm-make-h">Thin, steel, and wound by you</h2>
          <p>Wind it in the morning, about thirty turns. It runs for three days if you forget.</p>
        </div>
        <div className="nm-drawings">
          <figure>
            <svg viewBox="-270 -110 540 220" role="img" aria-label="Side view of the case, 9.2 millimetres thick">
              <path d="M-196 -14C-232 -10 -250 22 -252 48C-244 50 -238 46 -232 36C-222 18 -208 12 -190 14Z" />
              <path d="M196 -14C232 -10 250 22 252 48C244 50 238 46 232 36C222 18 208 12 190 14Z" />
              <path d="M-206 -22H206L214 6L196 26H-196L-214 6Z" />
              <path d="M-196 -30H196L206 -22H-206Z" />
              <path d="M-186 -30C-130 -44 130 -44 186 -30Z" className="nm-glass" />
              <path d="M-170 26L-160 38H160L170 26Z" />
              <rect x="-12" y="-13" width="24" height="26" rx="3" className="nm-crown" />
              <path d="M-8 -8V8M-3 -11V11M3 -11V11M8 -8V8" />
              <g className="nm-dim">
                <path d="M-234 66V96M234 66V96M-234 88H234" />
                <path d="M262 -41V38M256 -41h12M256 38h12" />
              </g>
              <text x="0" y="82" textAnchor="middle" className="nm-dimtext">39 mm</text>
              <text x="252" y="-56" textAnchor="end" className="nm-dimtext">9.2 mm</text>
            </svg>
            <figcaption>The domed crystal is sapphire. The edge is chamfered so it slides under a cuff.</figcaption>
          </figure>
          <figure>
            <svg viewBox="-200 -200 400 400" role="img" aria-label={`Case back engraved with ${coords(city)}${engraved ? ` and ${engraved}` : ''}`}>
              <defs>
                <path id="nm-arc-top" d="M-142 0A142 142 0 0 1 142 0" />
                <path id="nm-arc-bot" d="M-156 0A156 156 0 0 0 156 0" />
              </defs>
              <circle r="196" className="nm-steel" />
              <circle r="180" />
              <circle r="124" className="nm-steel2" />
              <circle r="118" />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <g key={a} transform={`rotate(${a + 30}) translate(0 -188)`}><circle r="5" /><path d="M-4 0H4" /></g>
              ))}
              {/* Ratchet and crown wheel, seen through the back */}
              <g transform="translate(-30 -34)"><circle r="46" strokeDasharray="4 3" strokeWidth="6" /><circle r="40" /><circle r="9" /></g>
              <g transform="translate(40 -48)"><circle r="27" strokeDasharray="4 3" strokeWidth="6" /><circle r="21" /><circle r="6" /></g>
              <g transform="translate(22 46)"><circle r="50" /><circle r="44" /><path d="M-44 0H44M0 -44V44M-31 -31L31 31M31 -31L-31 31" /><circle r="5" /></g>
              <path d="M-112 34C-70 10 -50 62 -20 58" />
              <text className="nm-engrave"><textPath href="#nm-arc-top" startOffset="50%" textAnchor="middle">{coords(city)}</textPath></text>
              <text className="nm-engrave"><textPath href="#nm-arc-bot" startOffset="50%" textAnchor="middle">{engraved || 'Your words here'}</textPath></text>
            </svg>
            <figcaption>The back carries your coordinates. Add a line of your own below.</figcaption>
          </figure>
          <dl className="nm-spec">
            <div><dt>Case</dt><dd>Steel, brushed sides, polished edge</dd></div>
            <div><dt>Across</dt><dd>39 mm, 46 mm over the lugs</dd></div>
            <div><dt>Dial</dt><dd>Enamel ring over two fans of eight leaves</dd></div>
            <div><dt>Movement</dt><dd>Hand-wound, 72 hours</dd></div>
            <div><dt>Set by</dt><dd>City, date and the crown</dd></div>
            <div><dt>Water</dt><dd>Rain and hand washing. Not swimming</dd></div>
            <div><dt>Moving house?</dt><dd>We cut a new year wheel for CHF 240</dd></div>
          </dl>
        </div>
      </section>

      <section className="nm-order" id="nm-order" aria-labelledby="nm-order-h">
        <div className="nm-order-watch" aria-hidden="true">
          <Watch sun={sun} minutes={minutes} strap={strap} />
        </div>
        <div className="nm-order-body">
          <h2 id="nm-order-h">Order yours</h2>
          {done ? (
            <div className="nm-done" role="status">
              <p className="nm-say">Order preview for {done}</p>
              <p>
                Noonmark cut for {city.name}, {coords(city)}, on {strap.name.toLowerCase()}
                {engraved && <>, engraved “{engraved}”</>}. {chf(total)}.
              </p>
              <p>This is a demo. No order was placed and nothing was sent or charged.</p>
              <button type="button" className="nm-link" onClick={() => setDone(null)}>Change something</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="nm-row">
                <label className="nm-select">
                  <span>Cut for</span>
                  <select value={cityId} onChange={(e) => pickCity(e.target.value)}>
                    {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <p className="nm-quiet">A real order would take any address.</p>
              </div>
              <fieldset className="nm-straps">
                <legend>Strap</legend>
                {STRAPS.map((s) => (
                  <label key={s.id} className={s.id === strapId ? 'is-on' : undefined}>
                    <input type="radio" name="nm-strap" checked={s.id === strapId} onChange={() => setStrapId(s.id)} />
                    <i style={{ background: s.color, ['--st' as string]: s.stitch }} aria-hidden="true" />
                    <span>{s.name}<small>{s.note}</small></span>
                  </label>
                ))}
              </fieldset>
              <div className="nm-field">
                <label htmlFor="nm-engrave">Engraving, {chf(ENGRAVING)} <span>optional</span></label>
                <input id="nm-engrave" maxLength={26} value={engrave} onChange={(e) => setEngrave(e.target.value)} aria-describedby="nm-engrave-n" />
                <p id="nm-engrave-n" className="nm-quiet">{26 - engrave.length} characters left. See it on the drawing above.</p>
              </div>
              <div className="nm-pair">
                {(['name', 'email'] as const).map((k) => (
                  <div key={k} className="nm-field">
                    <label htmlFor={`nm-${k}`}>{k === 'name' ? 'Name' : 'Email'}</label>
                    <input
                      id={`nm-${k}`}
                      type={k === 'email' ? 'email' : 'text'}
                      autoComplete={k}
                      value={form[k]}
                      aria-invalid={!!errors[k] || undefined}
                      aria-describedby={errors[k] ? `nm-${k}-err` : undefined}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                    />
                    {errors[k] && <p className="nm-err" id={`nm-${k}-err`}>{errors[k]}</p>}
                  </div>
                ))}
              </div>
              <div className="nm-total">
                <p aria-live="polite">{chf(total)}</p>
                <button type="submit" className="nm-btn">Place order</button>
              </div>
              <p className="nm-quiet">Demo form. It checks your entries here and sends nothing.</p>
            </form>
          )}
        </div>
      </section>

      <footer className="nm-foot">
        <p>Noonmark is a fictional watch. The sun times are calculated in your browser and are right to a minute or so.</p>
      </footer>
    </div>
  )
}
