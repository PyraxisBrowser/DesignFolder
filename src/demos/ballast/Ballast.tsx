import { useRef, useState, type CSSProperties, type FormEvent } from 'react'
import '@fontsource-variable/archivo/wdth.css'
import './ballast.css'
import { checkForm } from '../../lib/form'
import { useReducedMotion } from '../../lib/hooks'
import type { DanceId } from './dances'
import Kinetic, { type Troupe } from './Kinetic'

const COLOURS = [
  { id: 'pink', name: 'Red on pink', paper: '#ffa3cb', ink: '#990018' },
  { id: 'blue', name: 'Ice on blue', paper: '#0b36e8', ink: '#c4e8ff' },
  { id: 'yellow', name: 'Plum on yellow', paper: '#ffd21a', ink: '#6a0b45' },
  { id: 'orange', name: 'Aubergine on orange', paper: '#ff6a2b', ink: '#2b0a3f' },
  { id: 'green', name: 'Mint on green', paper: '#07583a', ink: '#bff3c6' },
] as const
type Colour = (typeof COLOURS)[number]
const colour = (id: Colour['id']) => COLOURS.find((c) => c.id === id)!
const paint = (c: Colour) => ({ ['--paper' as string]: c.paper, ['--ink' as string]: c.ink }) as CSSProperties

type Piece = { id: Exclude<DanceId, 'breath'>; title: string; colour: Colour['id']; rule: string; text: string; facts: string }
const PIECES: Piece[] = [
  {
    id: 'undertow',
    title: 'Undertow',
    colour: 'blue',
    rule: 'Heads go one way. Feet go the other.',
    text: 'Nine dancers walk into a current that only exists below the knee. It takes forty minutes to cross the stage and nobody arrives where they were aiming.',
    facts: '40 minutes, nine dancers, two cellos',
  },
  {
    id: 'canon',
    title: 'Canon',
    colour: 'yellow',
    rule: 'Everyone gets the same four counts. Nobody gets them at the same time.',
    text: 'One phrase, learned by five people and started one beat apart. By the third pass you stop watching dancers and start watching the gap between them.',
    facts: '25 minutes, five dancers, a metronome',
  },
  {
    id: 'deadfall',
    title: 'Deadfall',
    colour: 'orange',
    rule: 'You may fall once. Use it well.',
    text: 'Everyone in the piece falls a single time, full weight, on to a bare floor. You will know it’s coming. You will not know who.',
    facts: '55 minutes, eight dancers, no music',
  },
  {
    id: 'hold',
    title: 'Hold',
    colour: 'green',
    rule: 'One carries. The rest make room.',
    text: 'A single lift, passed around the company and never put down. Some nights it’s over in twenty minutes. The longest so far ran past the last bus.',
    facts: '20 minutes or more, nine dancers, one lift',
  },
]

const DATES = [
  { id: 'a', day: 'Fri 5 Feb', year: '2027', city: 'Glasgow', venue: 'The Carding Shed', piece: 'undertow' },
  { id: 'b', day: 'Sat 6 Feb', year: '2027', city: 'Glasgow', venue: 'The Carding Shed', piece: 'deadfall' },
  { id: 'c', day: 'Thu 18 Feb', year: '2027', city: 'Leeds', venue: 'Number Nine Dock', piece: 'canon' },
  { id: 'd', day: 'Fri 5 Mar', year: '2027', city: 'Ghent', venue: 'Zaal Noord', piece: 'hold' },
  { id: 'e', day: 'Sat 6 Mar', year: '2027', city: 'Ghent', venue: 'Zaal Noord', piece: 'undertow' },
  { id: 'f', day: 'Sat 20 Mar', year: '2027', city: 'Porto', venue: 'Armazém Seis', piece: 'deadfall' },
] as const

function Hold({ title }: { title: string }) {
  const [seats, setSeats] = useState(2)
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const [done, setDone] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = checkForm({ name: !name.trim() && 'Enter a name for the door list' }, () => 'ba-name')
    setError(errs.name)
    if (!errs.name) setDone(true)
  }
  if (done)
    return (
      <div className="ba-hold" role="status">
        <p><b>{name.trim()}, {seats} {seats === 1 ? 'seat' : 'seats'}, {title}.</b> This was a demo. No seats are held and the name goes nowhere.</p>
      </div>
    )
  return (
    <form className="ba-hold" onSubmit={submit} noValidate>
      <div className="ba-count" role="group" aria-label="Seats">
        <button type="button" onClick={() => setSeats(Math.max(1, seats - 1))} disabled={seats === 1} aria-label="One seat fewer">−</button>
        <output aria-live="polite">{seats} {seats === 1 ? 'seat' : 'seats'}</output>
        <button type="button" onClick={() => setSeats(Math.min(6, seats + 1))} disabled={seats === 6} aria-label="One seat more">+</button>
      </div>
      <div className="ba-field">
        <label htmlFor="ba-name">Name for the door</label>
        <input id="ba-name" value={name} autoFocus autoComplete="name" aria-invalid={!!error || undefined} aria-describedby={error ? 'ba-name-err' : undefined} onChange={(e) => setName(e.target.value)} />
        {error && <p id="ba-name-err">{error}</p>}
      </div>
      <button className="ba-btn" type="submit">Hold {seats} {seats === 1 ? 'seat' : 'seats'}</button>
      <p className="ba-small">Demo. Nothing is reserved or paid for.</p>
    </form>
  )
}

export default function Ballast() {
  const still = useReducedMotion()
  const [open, setOpen] = useState<string | null>(null)
  const [name, setName] = useState('YOUR NAME')
  const [dance, setDance] = useState<Piece['id']>('undertow')
  const [look, setLook] = useState<Colour['id']>('yellow')
  const [moment, setMoment] = useState(2)
  const [saved, setSaved] = useState(false)
  const poster = useRef<Troupe>(null)
  const hero = colour('pink')
  const lookNow = colour(look)

  const save = () => {
    const c = document.createElement('canvas')
    c.width = 1600
    c.height = 2000
    const g = c.getContext('2d')!
    g.fillStyle = lookNow.paper
    g.fillRect(0, 0, c.width, c.height)
    poster.current!.draw(g, 64, 64, 1472, 1700, lookNow.ink)
    g.font = '700 46px "Archivo Variable"'
    g.textBaseline = 'alphabetic'
    g.fillText(PIECES.find((p) => p.id === dance)!.rule, 64, 1856)
    g.fillText('Ballast', 64, 1920)
    c.toBlob((b) => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = `ballast-${(name.trim() || 'poster').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      setSaved(true)
    }, 'image/png')
  }

  return (
    <div className="ba">
      <section className="ba-hero" style={paint(hero)}>
        <h1 className="ba-sr">Ballast</h1>
        <Kinetic text="Ballast" dance="breath" ink={hero.ink} still={still} />
        <div className="ba-intro">
          <p>A dance company about weight: who has it, who gives it up, and what happens to everyone else.</p>
          <nav aria-label="Ballast">
            <a href="#ba-season">Season</a>
            <a href="#ba-poster">Your poster</a>
            <a href="#ba-dates">Dates</a>
          </nav>
        </div>
      </section>

      <div id="ba-season">
        {PIECES.map((p) => {
          const c = colour(p.colour)
          return (
            <section key={p.id} className={`ba-piece is-${p.id}`} style={paint(c)} aria-labelledby={`ba-${p.id}`}>
              <Kinetic text={p.title} dance={p.id} ink={c.ink} still={still} />
              <div className="ba-words">
                <h2 id={`ba-${p.id}`}><span className="ba-sr">{p.title}. </span>{p.rule}</h2>
                <div>
                  <p>{p.text}</p>
                  <p>{p.facts}</p>
                </div>
              </div>
            </section>
          )
        })}
      </div>

      <section className="ba-maker" id="ba-poster" style={paint(lookNow)} aria-labelledby="ba-maker-h">
        <div className="ba-sheet">
          <Kinetic text={name.trim() || '?'} dance={dance} ink={lookNow.ink} still={still} moment={still ? moment : undefined} troupe={poster} label={`Shift the weight in ${name.trim() || 'your poster'}`} />
          <p>{PIECES.find((p) => p.id === dance)!.rule}<br />Ballast</p>
        </div>
        <div className="ba-controls">
          <h2 id="ba-maker-h">Put your name on it</h2>
          <div className="ba-field">
            <label htmlFor="ba-text">Your name, or your company’s</label>
            <input
              id="ba-text"
              value={name}
              maxLength={16}
              autoComplete="off"
              spellCheck={false}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                setName(e.target.value.toUpperCase())
                setSaved(false)
              }}
            />
          </div>
          <fieldset>
            <legend>Dance</legend>
            {PIECES.map((p) => (
              <label key={p.id} className={p.id === dance ? 'is-on' : undefined}>
                <input type="radio" name="ba-dance" checked={p.id === dance} onChange={() => setDance(p.id)} />
                {p.title}
              </label>
            ))}
          </fieldset>
          <fieldset className="ba-looks">
            <legend>Colour</legend>
            {COLOURS.map((c) => (
              <label key={c.id} className={c.id === look ? 'is-on' : undefined} style={{ background: c.paper, color: c.ink }}>
                <input type="radio" name="ba-look" aria-label={c.name} checked={c.id === look} onChange={() => setLook(c.id)} />
                <span aria-hidden="true">B</span>
              </label>
            ))}
          </fieldset>
          {still && (
            <div className="ba-field">
              <label htmlFor="ba-moment">Moment in the dance</label>
              <input id="ba-moment" type="range" min={0} max={12} step={0.1} value={moment} onChange={(e) => setMoment(Number(e.target.value))} />
            </div>
          )}
          <button type="button" className="ba-btn" onClick={save}>Save the poster</button>
          <p className="ba-small" aria-live="polite">{saved ? 'Saved to your downloads, exactly as it stood when you pressed.' : 'A PNG, made in your browser. Nothing is uploaded.'}</p>
        </div>
      </section>

      <section className="ba-dates" id="ba-dates" style={paint(hero)} aria-labelledby="ba-dates-h">
        <h2 id="ba-dates-h">Be in the room</h2>
        <ul>
          {DATES.map((d) => {
            const p = PIECES.find((x) => x.id === d.piece)!
            return (
              <li key={d.id} className={open === d.id ? 'is-open' : undefined}>
                <time>{d.day}</time>
                <strong>{d.city}</strong>
                <span>{d.venue}</span>
                <em>{p.title}</em>
                <button type="button" className="ba-btn" aria-expanded={open === d.id} aria-label={`Hold seats for ${p.title}, ${d.city}, ${d.day}`} onClick={() => setOpen(open === d.id ? null : d.id)}>
                  {open === d.id ? 'Close' : 'Hold seats'}
                </button>
                {open === d.id && <Hold title={`${p.title} in ${d.city}, ${d.day}`} />}
              </li>
            )
          })}
        </ul>
        <p className="ba-small">Ballast, its pieces and its venues are made up. All dates are in 2027.</p>
      </section>
    </div>
  )
}
