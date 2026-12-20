import { useState, type CSSProperties, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import '@fontsource-variable/ibm-plex-sans/wdth'
import './glassroom.css'
import { ThemeSwitch, useTheme } from '../../lib/theme'
import Hire from './Hire'
import {
  LENSES, SCENES, SENSORS, depthOfField, frameFraction, gbp, hfov, lensName, metres, stops,
  type Lens, type Sensor,
} from './lenses'

const lensById = (id: string) => LENSES.find((l) => l.id === id)
const START = ['o35', 'k50', 'h85']

/** A measured row. `than` puts the difference from the first lens into words. */
type Row = {
  label: string
  hint?: string
  value: (l: Lens) => number
  text: (l: Lens) => string
  than: (l: Lens, first: Lens) => string
  win: string
}
const more = (n: number, unit: (x: number) => string, up: string, down: string) => `${unit(Math.abs(n))} ${n > 0 ? up : down}`
const stopWords = (n: number) => {
  const r = Math.round(Math.abs(n) * 3) / 3
  const whole = Math.floor(r + 0.01)
  const frac = r - whole > 0.5 ? '⅔' : r - whole > 0.2 ? '⅓' : ''
  return `${whole || ''}${frac} ${whole > 1 || (whole === 1 && frac) ? 'stops' : whole ? 'stop' : 'of a stop'}`
}

const ROWS: Row[] = [
  { label: 'Widest aperture', hint: 'Lower lets in more light', value: (l) => l.aperture, text: (l) => `f/${l.aperture}`, than: (l, f) => `${stopWords(stops(f.aperture, l.aperture))} ${l.aperture > f.aperture ? 'darker' : 'brighter'}`, win: 'Brightest' },
  { label: 'Weight', value: (l) => l.weight, text: (l) => `${l.weight} g`, than: (l, f) => more(l.weight - f.weight, (n) => `${n} g`, 'heavier', 'lighter'), win: 'Lightest' },
  { label: 'Closest focus', hint: 'How near you can stand', value: (l) => l.minFocus, text: (l) => metres(l.minFocus), than: (l, f) => more(l.minFocus - f.minFocus, metres, 'further back', 'nearer'), win: 'Focuses closest' },
  { label: 'Filter thread', value: (l) => l.filter, text: (l) => `${l.filter} mm`, than: (l, f) => more(l.filter - f.filter, (n) => `${n} mm`, 'wider', 'narrower'), win: '' },
]

export default function Glassroom() {
  const [theme, setTheme] = useTheme('glassroom')
  // The comparison is kept in the address, so it can be bookmarked or sent to someone.
  // The router updates a beat late, so the page reads its own copy and the controls never flicker.
  const [address, setAddress] = useSearchParams()
  const [params, setParams] = useState(address)
  const asked = (params.get('lenses') ?? '').split('.').filter((id, i, a) => lensById(id) && a.indexOf(id) === i).slice(0, 3)
  const ids = asked.length >= 2 ? asked : START
  const scene = SCENES.find((s) => s.id === params.get('scene')) ?? SCENES[0]
  const sensor: Sensor = params.get('camera') === 'apsc' ? 'apsc' : 'ff'
  const put = (next: Record<string, string>) => {
    const q = new URLSearchParams(params)
    for (const k in next) q.set(k, next[k])
    setParams(q)
    setAddress(q, { replace: true, preventScrollReset: true })
  }
  const setIds = (next: string[]) => put({ lenses: next.join('.') })

  const [subject, setSubject] = useState<number>(scene.subject)
  const [same, setSame] = useState(false)
  const [right, setRight] = useState(1)
  const [days, setDays] = useState(3)
  const [hire, setHire] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  const lenses = ids.map((id) => lensById(id)!)
  const first = lenses[0]
  const other = Math.min(right, lenses.length - 1)
  const toggleHire = (id: string) => setHire((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id]))

  const best = (value: (l: Lens) => number) => {
    const v = lenses.map(value)
    const min = Math.min(...v)
    return v.filter((x) => x === min).length === 1 ? lenses[v.indexOf(min)].id : null
  }
  const wins = (l: Lens) => {
    const out: string[] = []
    if (best((x) => x.focal) === l.id) out.push('Widest view')
    if (best((x) => -x.focal) === l.id) out.push('Tightest view')
    for (const r of ROWS) if (r.win && best(r.value) === l.id) out.push(r.win)
    if (best((x) => x.length) === l.id) out.push('Shortest')
    if (best((x) => x.day) === l.id) out.push('Cheapest')
    return out
  }

  const base = depthOfField(first, sensor, subject)
  const axis = Math.max(10, Math.ceil(subject * 2))
  const rows = ROWS.filter((r) => !same || new Set(lenses.map(r.value)).size > 1)
  const hidden = ROWS.length - rows.length

  /** One line of the comparison: a label, then one cell per lens in the same order as the heads. */
  const line = (key: string, label: ReactNode, cell: (l: Lens, i: number) => ReactNode, className = '') => (
    <div className={`gr-row ${className}`} role="row" key={key}>
      <div className="gr-label" role="rowheader">{label}</div>
      {lenses.map((l, i) => (
        <div key={l.id} role="cell" className="gr-cell" data-off={i > 0 && i !== other ? '' : undefined} style={{ '--c': l.color } as CSSProperties}>
          {cell(l, i)}
        </div>
      ))}
    </div>
  )

  const copy = async () => {
    const url = new URL(location.href)
    url.searchParams.set('lenses', ids.join('.'))
    url.searchParams.set('scene', scene.id)
    url.searchParams.set('camera', sensor)
    try {
      await navigator.clipboard.writeText(url.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      put({ lenses: ids.join('.'), scene: scene.id, camera: sensor })
    }
  }

  return (
    <div className="gr" data-theme={theme} style={{ '--n': lenses.length } as CSSProperties}>
      <header className="gr-top">
        <p className="gr-word">Glassroom</p>
        <p className="gr-tag">Lens hire</p>
        <a href="#gr-hire" className="gr-listlink">Hire list <span>{hire.length}</span></a>
        <ThemeSwitch theme={theme} onTheme={setTheme} className="gr-theme" />
      </header>

      <main>
        <div className="gr-bar">
          <h1>Lenses, side by side</h1>
          <div className="gr-sets">
            <fieldset className="gr-seg">
              <legend>Scene</legend>
              {SCENES.map((s) => (
                <label key={s.id}>
                  <input type="radio" name="gr-scene" checked={scene.id === s.id} onChange={() => { put({ scene: s.id }); setSubject(s.subject) }} />
                  <span>{s.label}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="gr-seg">
              <legend>Camera</legend>
              {(Object.keys(SENSORS) as Sensor[]).map((k) => (
                <label key={k}>
                  <input type="radio" name="gr-sensor" checked={sensor === k} onChange={() => put({ camera: k })} />
                  <span>{SENSORS[k].label}</span>
                </label>
              ))}
            </fieldset>
            <label className="gr-same">
              <input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} />
              <span>Only what differs{same && ` (${hidden} hidden)`}</span>
            </label>
          </div>
        </div>

        <div className="gr-grid" role="table" aria-label={`Comparing ${lenses.map(lensName).join(', ')}`}>
          <div className="gr-row gr-heads" role="row">
            <div className="gr-label" role="columnheader">
              <p>Differences are measured from the first lens.</p>
              <button type="button" className="gr-link" onClick={copy}>{copied ? 'Link copied' : 'Copy a link to this'}</button>
              {lenses.length < 3 && (
                <button type="button" className="gr-link" onClick={() => setIds([...ids, LENSES.find((l) => !ids.includes(l.id))!.id])}>Add a third lens</button>
              )}
            </div>
            {lenses.map((l, i) => (
              <div key={l.id} role="columnheader" className="gr-head" data-off={i > 0 && i !== other ? '' : undefined} style={{ '--c': l.color } as CSSProperties}>
                <label className="gr-pick">
                  <span className="gr-mm" aria-hidden="true">{l.focal}<small>mm</small></span>
                  <span className="gr-maker" aria-hidden="true">{l.maker} f/{l.aperture}</span>
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
                  <select aria-label={i ? `Lens ${i + 1}` : 'First lens, the one the others are measured from'} value={l.id} onChange={(e) => setIds(ids.map((x, k) => (k === i ? e.target.value : x)))}>
                    {LENSES.map((o) => (
                      <option key={o.id} value={o.id} disabled={o.id !== l.id && ids.includes(o.id)}>{lensName(o)}, {gbp(o.day)} a day</option>
                    ))}
                  </select>
                </label>
                <div className="gr-headacts">
                  {i > 0 && <button type="button" onClick={() => { setIds([l.id, ...ids.filter((x) => x !== l.id)]); setRight(1) }}>Put first<span className="sr-only">: {lensName(l)}</span></button>}
                  {lenses.length > 2 && <button type="button" className="gr-remove" onClick={() => { setIds(ids.filter((x) => x !== l.id)); setRight(1) }}>Remove<span className="sr-only"> {lensName(l)}</span></button>}
                </div>
              </div>
            ))}
            {/* Phones show two at a time: the first lens stays, this swaps the second. */}
            <div className="gr-swap">
              {lenses.length > 2 ? (
                <>
                  <span>Against</span>
                  {lenses.slice(1).map((l, k) => (
                    <button key={l.id} type="button" aria-pressed={other === k + 1} onClick={() => setRight(k + 1)} style={{ '--c': l.color } as CSSProperties}>{l.focal}mm {l.maker}</button>
                  ))}
                </>
              ) : (
                <button type="button" onClick={() => { setIds([...ids, LENSES.find((l) => !ids.includes(l.id))!.id]); setRight(2) }}>Add a third lens</button>
              )}
            </div>
          </div>

          {line(
            'frame',
            <><h2>What it frames</h2><p>All from the same spot. Outlines show what the tighter lenses would keep.</p></>,
            (l, i) => {
              const fr = Math.min(1, frameFraction(l, sensor))
              return (
                <>
                  <div className="gr-shot">
                    <img src={`${scene.img}.webp`} alt={i === 0 ? `${scene.alt}, framed by the ${lensName(l)}` : `The same view, framed by the ${lensName(l)}`} style={{ width: `${100 / fr}%` }} />
                    {lenses.filter((o) => frameFraction(o, sensor) < fr - 0.001).map((o) => {
                      const k = `${(frameFraction(o, sensor) / fr) * 100}%`
                      return <i key={o.id} style={{ '--c': o.color, width: k, height: k } as CSSProperties}><b>{o.focal}mm</b></i>
                    })}
                  </div>
                  <p className="gr-val">{hfov(l, sensor).toFixed(0)}° across</p>
                  {i > 0 && <p className="gr-than">{(() => {
                    const k = frameFraction(l, sensor) / frameFraction(first, sensor)
                    return Math.abs(k - 1) < 0.01 ? 'Same view' : k < 1 ? `Things look ${(1 / k).toFixed(1)}× bigger` : `Sees ${k.toFixed(1)}× as much across`
                  })()}</p>}
                </>
              )
            },
            'gr-frames',
          )}

          {line(
            'wins',
            <><h2>Best at</h2><p>Out of these {lenses.length === 2 ? 'two' : 'three'}.</p></>,
            (l) => {
              const w = wins(l)
              return w.length ? <ul className="gr-wins">{w.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="gr-than">Nothing outright. It sits in the middle.</p>
            },
          )}

          {line(
            'sharp',
            <>
              <h2>What stays sharp</h2>
              <p>Wide open, focused on someone</p>
              <label className="gr-dist">
                <strong>{metres(subject)}</strong> away
                <input type="range" min={0.5} max={15} step={0.5} value={subject} onChange={(e) => setSubject(Number(e.target.value))} aria-label="Distance to the subject" aria-valuetext={metres(subject)} />
              </label>
            </>,
            (l, i) => {
              const d = depthOfField(l, sensor, subject)
              const far = Math.min(d.far, axis)
              return (
                <>
                  <div className="gr-depth" aria-hidden="true">
                    {[0, 0.25, 0.5, 0.75, 1].map((k) => <span key={k} style={{ bottom: `${k * 100}%` }}>{Number((axis * k).toFixed(1))} m</span>)}
                    <i className={d.far > axis ? 'is-open' : undefined} style={{ bottom: `${(d.near / axis) * 100}%`, height: `max(3px, ${((far - d.near) / axis) * 100}%)` }} />
                    <em style={{ bottom: `${(subject / axis) * 100}%` }} />
                  </div>
                  <p className="gr-val">{d.far === Infinity ? `From ${metres(d.near)} on` : `${metres(d.depth)} deep`}</p>
                  <p className="gr-than">{d.far === Infinity ? 'Everything beyond is sharp' : `${metres(d.near)} to ${metres(d.far)}`}</p>
                  {i > 0 && d.far !== Infinity && base.far !== Infinity && (
                    <p className="gr-than">{Math.abs(d.depth / base.depth - 1) < 0.03 ? 'About the same' : d.depth < base.depth ? `${(base.depth / d.depth).toFixed(1)}× shallower` : `${(d.depth / base.depth).toFixed(1)}× deeper`}</p>
                  )}
                </>
              )
            },
            'gr-sharp',
          )}

          {line(
            'size',
            <><h2>Size in the bag</h2><p>Drawn to one scale, beside a drinks can.</p></>,
            (l, i) => (
              <>
                <Body l={l} />
                <p className="gr-val">{l.length} × {l.diameter} mm</p>
                {i > 0 && <p className="gr-than">{l.length === first.length ? 'Same length' : more(l.length - first.length, (n) => `${n} mm`, 'longer', 'shorter')}</p>}
              </>
            ),
            'gr-size',
          )}

          {rows.map((r) => {
            const max = Math.max(...lenses.map(r.value))
            const top = r.win ? best(r.value) : null
            return line(
              r.label,
              <><h2>{r.label}</h2>{r.hint && <p>{r.hint}</p>}</>,
              (l, i) => (
                <>
                  <p className="gr-val">{r.text(l)}{top === l.id && <span className="gr-best">{r.win}</span>}</p>
                  <span className="gr-meter" aria-hidden="true"><i style={{ width: `${(r.value(l) / max) * 100}%` }} /></span>
                  {i > 0 && <p className="gr-than">{r.value(l) === r.value(first) ? 'Same' : r.than(l, first)}</p>}
                </>
              ),
            )
          })}

          {line('good', <h2>Made for</h2>, (l) => <p className="gr-good">{l.goodFor}</p>)}

          {line(
            'cost',
            <>
              <h2>Cost to hire</h2>
              <div className="gr-days">
                <button type="button" aria-label="One day fewer" disabled={days <= 1} onClick={() => setDays(days - 1)}>−</button>
                <span aria-live="polite">{days} {days === 1 ? 'day' : 'days'}</span>
                <button type="button" aria-label="One day more" disabled={days >= 14} onClick={() => setDays(days + 1)}>+</button>
              </div>
            </>,
            (l, i) => (
              <>
                <p className="gr-val gr-price">{gbp(l.day * days)}</p>
                <p className="gr-than">{gbp(l.day)} a day{i > 0 && l.day !== first.day && `, ${gbp(Math.abs(l.day - first.day) * days)} ${l.day > first.day ? 'more' : 'less'} in all`}</p>
                <button type="button" className="gr-add" aria-pressed={hire.includes(l.id)} onClick={() => toggleHire(l.id)}>
                  {hire.includes(l.id) ? 'On your list' : 'Add to hire list'}<span className="sr-only">: {lensName(l)}</span>
                </button>
              </>
            ),
            'gr-cost',
          )}
        </div>

        <Hire lenses={hire.map((id) => lensById(id)!)} days={days} onDays={setDays} onRemove={toggleHire} />
      </main>
      <footer className="gr-foot">Glassroom and its lenses are fictional, with sample specifications and rates. The optics are calculated.</footer>
    </div>
  )
}

/** A lens standing on its mount, next to a 330 ml can (66 × 115 mm). */
function Body({ l }: { l: Lens }) {
  const { diameter: d, length: h, color } = l
  const x = -d / 2
  return (
    <svg className="gr-body" viewBox="-60 -122 190 130" role="img" aria-label={`${l.length} mm tall and ${l.diameter} mm wide`}>
      <path className="gr-floor" d="M-60 0H130" />
      <path className="gr-can" d="M64 -4V-104L70 -113H118L124 -104V-4L119 0H69ZM64 -104H124M64 -4H124" />
      <rect x={x + d * 0.08} y={-5} width={d * 0.84} height={5} className="gr-metal" />
      <rect x={x} y={-h} width={d} height={h - 5} rx="2.5" className="gr-barrel" />
      <rect x={x} y={-5 - (h - 5) * 0.72} width={d} height={(h - 5) * 0.36} className="gr-ring" />
      {Array.from({ length: Math.floor(d / 4) - 1 }, (_, k) => <path key={k} className="gr-rib" d={`M${x + 4 + k * 4} ${-5 - (h - 5) * 0.7}v${(h - 5) * 0.32}`} />)}
      <rect x={x} y={-h + Math.min(4, h * 0.1)} width={d} height={Math.max(2, h * 0.035)} fill={color} />
    </svg>
  )
}
