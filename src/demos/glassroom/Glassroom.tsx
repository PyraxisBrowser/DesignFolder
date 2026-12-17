import { useMemo, useState, type FormEvent } from 'react'
import '@fontsource-variable/ibm-plex-sans/wdth'
import './glassroom.css'
import {
  LENSES, SCENES, SENSORS, SLOT_COLORS, depthOfField, frameFraction, gbp, hfov, lensName, metres,
  type Lens, type SceneId, type Sensor,
} from './lenses'

const MAX = 3

type Row = { label: string; text: (l: Lens) => string; value?: (l: Lens) => number; best?: string }

export default function Glassroom() {
  const [picked, setPicked] = useState<string[]>(['o24', 'o35', 'h85'])
  const [sceneId, setSceneId] = useState<SceneId>('street')
  const [sensor, setSensor] = useState<Sensor>('ff')
  const [subject, setSubject] = useState<number>(SCENES[0].subject)
  const [diffOnly, setDiffOnly] = useState(false)
  const [hire, setHire] = useState<string[]>([])
  const [days, setDays] = useState(3)
  const [from, setFrom] = useState('')
  const [fromErr, setFromErr] = useState('')
  const [requested, setRequested] = useState(false)

  const scene = SCENES.find((s) => s.id === sceneId)!
  const lenses = picked.map((id) => LENSES.find((l) => l.id === id)!)
  const full = picked.length >= MAX

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id]))

  const rows: Row[] = useMemo(
    () => [
      { label: 'Angle of view', text: (l) => `${hfov(l, sensor).toFixed(0)}° across` },
      { label: 'Widest aperture', text: (l) => `f/${l.aperture}`, value: (l) => l.aperture, best: 'Most light' },
      { label: 'Weight', text: (l) => `${l.weight} g`, value: (l) => l.weight, best: 'Lightest' },
      { label: 'Length', text: (l) => `${l.length} mm`, value: (l) => l.length, best: 'Shortest' },
      { label: 'Filter thread', text: (l) => `${l.filter} mm` },
      { label: 'Closest focus', text: (l) => metres(l.minFocus), value: (l) => l.minFocus, best: 'Focuses closest' },
      { label: 'Day rate', text: (l) => gbp(l.day), value: (l) => l.day, best: 'Cheapest' },
      { label: 'Good for', text: (l) => l.goodFor },
    ],
    [sensor],
  )

  const visibleRows = rows.filter((r) => !diffOnly || new Set(lenses.map(r.text)).size > 1)
  const hireLenses = hire.map((id) => LENSES.find((l) => l.id === id)!)
  const perDay = hireLenses.reduce((n, l) => n + l.day, 0)
  const today = new Date().toISOString().slice(0, 10)

  const axisMax = Math.max(10, Math.ceil(subject * 2))
  const scale = 1.25 // px per mm for the size drawing
  const longest = Math.max(...lenses.map((l) => l.length), 40)

  const request = (e: FormEvent) => {
    e.preventDefault()
    if (!from) return setFromErr('Choose the day you want to collect the kit')
    if (from < today) return setFromErr('Choose today or a later date')
    setFromErr('')
    setRequested(true)
  }

  return (
    <div className="gr">
      <header className="gr-header">
        <p className="gr-word">Glassroom</p>
        <p className="gr-tag">Lens hire for photographers and film crews</p>
        <a href="#gr-hire" className="gr-hire-link">
          Hire list <span>{hire.length}</span>
        </a>
      </header>

      <main className="gr-main">
        <section className="gr-intro">
          <h1>Which lens for the job?</h1>
          <p>
            Pick up to three. See what each one frames from the same spot, how much it keeps sharp, and what it costs to
            hire.
          </p>
        </section>

        <section className="gr-controls" aria-label="Comparison settings">
          <fieldset className="gr-lenses">
            <legend>Lenses <span>{picked.length} of {MAX}</span></legend>
            <div className="gr-chips">
              {LENSES.map((l) => {
                const on = picked.includes(l.id)
                const slot = picked.indexOf(l.id)
                return (
                  <button
                    key={l.id}
                    type="button"
                    className="gr-chip"
                    aria-pressed={on}
                    disabled={!on && full}
                    onClick={() => toggle(l.id)}
                    style={on ? { ['--c' as string]: SLOT_COLORS[slot] } : undefined}
                  >
                    <span className="gr-chip-f">{l.focal}mm</span>
                    <span className="gr-chip-m">
                      {l.maker} f/{l.aperture}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="gr-help" aria-live="polite">
              {full ? 'Three chosen. Remove one to try another.' : picked.length === 0 ? 'Choose a lens to start.' : '\u00a0'}
            </p>
          </fieldset>

          <div className="gr-settings">
            <div className="gr-seg" role="radiogroup" aria-label="Scene">
              <span className="gr-seg-label" aria-hidden="true">Scene</span>
              {SCENES.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={sceneId === s.id} onClick={() => { setSceneId(s.id); setSubject(s.subject) }}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="gr-seg" role="radiogroup" aria-label="Camera sensor">
              <span className="gr-seg-label" aria-hidden="true">Camera</span>
              {(Object.keys(SENSORS) as Sensor[]).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={sensor === k} onClick={() => setSensor(k)}>
                  {SENSORS[k].label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="gr-view" aria-labelledby="gr-view-h">
          <h2 id="gr-view-h" className="sr-only">Framing from the same spot</h2>
          <figure className="gr-scene">
            <div className="gr-scene-img">
              <img src={`${scene.img}.webp`} alt={scene.alt} />
              {lenses.map((l, i) => {
                const fr = Math.min(1, frameFraction(l, sensor))
                return (
                  <span key={l.id} className="gr-frame" style={{ ['--c' as string]: SLOT_COLORS[i], width: `${fr * 100}%`, height: `${fr * 100}%` }}>
                    <span className="gr-frame-tag">{l.focal}mm</span>
                  </span>
                )
              })}
            </div>
            <figcaption>
              Every frame is taken from the same spot. The photo shows what a 24mm lens sees on full frame
              {sensor === 'apsc' && '. On APS-C, the sensor crops each lens tighter'}.
            </figcaption>
          </figure>

          {lenses.length > 0 && (
            <ul className="gr-crops">
              {lenses.map((l, i) => {
                const fr = frameFraction(l, sensor)
                return (
                  <li key={l.id} style={{ ['--c' as string]: SLOT_COLORS[i] }}>
                    <div className="gr-crop">
                      <img src={`${scene.img}.webp`} alt="" style={{ width: `${100 / fr}%` }} />
                    </div>
                    <p>
                      <strong>{lensName(l)}</strong> sees {hfov(l, sensor).toFixed(0)}° across
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {lenses.length > 0 && (
          <>
            <section className="gr-block" aria-labelledby="gr-dof-h">
              <div className="gr-block-head">
                <h2 id="gr-dof-h">What stays sharp</h2>
                <label className="gr-range">
                  <span>Subject distance: <strong>{metres(subject)}</strong></span>
                  <input type="range" min={0.5} max={15} step={0.5} value={subject} onChange={(e) => setSubject(Number(e.target.value))} />
                </label>
              </div>
              <p className="gr-note">At each lens’s widest aperture, on {SENSORS[sensor].label.toLowerCase()}.</p>
              <div className="gr-dof">
                <div className="gr-dof-axis" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} style={{ left: `${(i / 5) * 100}%` }}>{Math.round((axisMax * i) / 5)} m</span>
                  ))}
                  <span className="gr-dof-subject" style={{ left: `${(subject / axisMax) * 100}%` }}>Subject</span>
                </div>
                {lenses.map((l, i) => {
                  const d = depthOfField(l, sensor, subject)
                  const left = (d.near / axisMax) * 100
                  const right = Math.min(100, (Math.min(d.far, axisMax) / axisMax) * 100)
                  return (
                    <div key={l.id} className="gr-dof-row" style={{ ['--c' as string]: SLOT_COLORS[i] }}>
                      <span className="gr-dof-name">{l.focal}mm f/{l.aperture}</span>
                      <span className="gr-dof-track">
                        <span className="gr-dof-bar" style={{ left: `${left}%`, width: `${Math.max(0.6, right - left)}%` }} />
                        <span className="gr-dof-mark" style={{ left: `${(subject / axisMax) * 100}%` }} />
                      </span>
                      <span className="gr-dof-text">
                        {metres(d.near)} to {metres(d.far)}
                        {d.far !== Infinity && <small> ({metres(d.depth)} deep)</small>}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="gr-block" aria-labelledby="gr-size-h">
              <h2 id="gr-size-h">Size and weight, to scale</h2>
              <div className="gr-sizes">
                {lenses.map((l, i) => (
                  <div key={l.id} className="gr-size" style={{ ['--c' as string]: SLOT_COLORS[i] }}>
                    <svg
                      viewBox={`0 0 ${longest * scale + 24} ${95 * scale}`}
                      role="img"
                      aria-label={`${lensName(l)}: ${l.length} mm long, ${l.diameter} mm across`}
                    >
                      <g transform={`translate(0 ${(95 * scale) / 2})`}>
                        <rect x={0} y={(-l.diameter * scale * 0.86) / 2} width={8} height={l.diameter * scale * 0.86} fill="#2a2d31" />
                        <rect x={8} y={(-l.diameter * scale) / 2} width={l.length * scale} height={l.diameter * scale} rx={3} fill="#1a1c1f" />
                        <rect x={8 + l.length * scale * 0.45} y={(-l.diameter * scale) / 2} width={l.length * scale * 0.28} height={l.diameter * scale} fill="#34383d" />
                        <rect x={8 + l.length * scale - 5} y={(-l.diameter * scale) / 2} width={5} height={l.diameter * scale} fill="var(--c)" />
                      </g>
                    </svg>
                    <p>
                      <strong>{l.weight} g</strong> {l.focal}mm, {l.length} mm long
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="gr-block" aria-labelledby="gr-spec-h">
              <div className="gr-block-head">
                <h2 id="gr-spec-h">Side by side</h2>
                <label className="gr-toggle">
                  <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />
                  <span>Only differences</span>
                </label>
              </div>
              <p className="gr-scroll-hint">Swipe the table sideways to see every lens.</p>
              <div className="gr-table-wrap" tabIndex={0} role="region" aria-label="Lens comparison table">
                <table className="gr-table">
                  <thead>
                    <tr>
                      <td />
                      {lenses.map((l, i) => (
                        <th key={l.id} scope="col" style={{ ['--c' as string]: SLOT_COLORS[i] }}>
                          {lensName(l)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((r) => {
                      const vals = r.value ? lenses.map(r.value) : []
                      const min = vals.length ? Math.min(...vals) : null
                      const unique = min !== null && vals.filter((v) => v === min).length === 1 && lenses.length > 1
                      return (
                        <tr key={r.label}>
                          <th scope="row">{r.label}</th>
                          {lenses.map((l) => {
                            const isBest = unique && r.value!(l) === min
                            return (
                              <td key={l.id} className={isBest ? 'is-best' : undefined}>
                                {r.text(l)}
                                {isBest && <span className="gr-best">{r.best}</span>}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                    <tr>
                      <th scope="row">Hire</th>
                      {lenses.map((l) => (
                        <td key={l.id}>
                          <button
                            type="button"
                            className="gr-btn-small"
                            aria-pressed={hire.includes(l.id)}
                            onClick={() => { setRequested(false); setHire((h) => (h.includes(l.id) ? h.filter((x) => x !== l.id) : [...h, l.id])) }}
                          >
                            {hire.includes(l.id) ? 'On your list' : 'Add to hire list'}
                            <span className="sr-only"> {lensName(l)}</span>
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              {diffOnly && visibleRows.length < rows.length && (
                <p className="gr-note">{rows.length - visibleRows.length} identical {rows.length - visibleRows.length === 1 ? 'row' : 'rows'} hidden.</p>
              )}
            </section>
          </>
        )}

        <section className="gr-block gr-hire" id="gr-hire" aria-labelledby="gr-hire-h">
          <h2 id="gr-hire-h">Hire list</h2>
          {hire.length === 0 ? (
            <p className="gr-note">Empty. Use Add to hire list in the table above.</p>
          ) : requested ? (
            <div className="gr-done" role="status">
              <p className="gr-done-title">Demo request ready</p>
              <p>
                {hireLenses.map(lensName).join(', ')} for {days} {days === 1 ? 'day' : 'days'} from {new Date(from + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, {gbp(perDay * days)}.
                A real build would check availability and confirm by email. Nothing was sent and nothing is booked.
              </p>
              <button type="button" className="gr-link" onClick={() => setRequested(false)}>Change the request</button>
            </div>
          ) : (
            <form className="gr-hire-form" onSubmit={request} noValidate>
              <ul>
                {hireLenses.map((l) => (
                  <li key={l.id}>
                    <span>{lensName(l)}</span>
                    <span>{gbp(l.day)} a day</span>
                    <button type="button" className="gr-link" onClick={() => setHire((h) => h.filter((x) => x !== l.id))}>
                      Remove<span className="sr-only"> {lensName(l)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="gr-hire-fields">
                <div>
                  <label htmlFor="gr-from">Collect on</label>
                  {fromErr && <p className="gr-err" id="gr-from-err">{fromErr}</p>}
                  <input id="gr-from" type="date" min={today} value={from} aria-invalid={!!fromErr || undefined} aria-describedby={fromErr ? 'gr-from-err' : undefined} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="gr-days">Days</label>
                  <input id="gr-days" type="number" min={1} max={14} value={days} onChange={(e) => setDays(Math.max(1, Math.min(14, Number(e.target.value) || 1)))} />
                </div>
                <p className="gr-total">
                  <span>Total</span> {gbp(perDay * days)}
                </p>
              </div>
              <button type="submit" className="gr-btn">Request hire</button>
              <p className="gr-note">Demo form. It checks your dates here and sends nothing.</p>
            </form>
          )}
        </section>
      </main>
      <footer className="gr-footer">Glassroom and its lenses are fictional. Specifications and rates are sample content; the optics maths is real.</footer>
    </div>
  )
}
