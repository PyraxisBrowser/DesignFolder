import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import '@fontsource/bowlby-one/latin-400.css'
import '@fontsource-variable/karla/wght.css'
import './fenn.css'
import { checkForm, isEmail } from '../../lib/form'
import { useReducedMotion } from '../../lib/hooks'
import { useTheme } from '../../lib/theme'
import Angle from './Angle'
import Book, { type Mode } from './Book'
import { CARD_FACTS, cardSheet } from './card'
import Shelf from './Shelf'
import { COVER, SPREADS } from './spreads'

const LAST = SPREADS.length
const STOPS = ['Cover', ...SPREADS.map((s) => s.title)]
const MODES: { id: Mode; name: string }[] = [
  { id: 'printed', name: 'Printed' },
  { id: 'dummy', name: 'White dummy' },
  { id: 'cut', name: 'Cutting lines' },
]
const clamp = (v: number) => Math.min(LAST, Math.max(0, v))
const look = (i: number) => (i === 0 ? COVER : SPREADS[i - 1])

/** Position in the book, with a move that takes longer the further it has to go. */
function usePages(reduced: boolean) {
  const [pos, setPos] = useState(reduced ? 1 : 0)
  const now = useRef(pos)
  const raf = useRef(0)
  const set = useCallback((v: number) => {
    cancelAnimationFrame(raf.current)
    setPos((now.current = clamp(v)))
  }, [])
  const go = useCallback(
    (to: number, ms = 1250) => {
      cancelAnimationFrame(raf.current)
      const from = now.current
      const end = clamp(to)
      const gap = Math.abs(end - from)
      if (reduced || gap < 0.002) return set(end)
      const time = ms * Math.sqrt(gap)
      const t0 = performance.now()
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / time)
        const e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2
        setPos((now.current = from + (end - from) * e))
        if (k < 1) raf.current = requestAnimationFrame(tick)
      }
      raf.current = requestAnimationFrame(tick)
    },
    [reduced, set],
  )
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return { pos, now, set, go }
}

function Hero({ pages, mode, onMode }: { pages: ReturnType<typeof usePages>; mode: Mode; onMode: (m: Mode) => void }) {
  const { pos, now, set, go } = pages
  const at = Math.round(pos)
  const spread = at > 0 ? SPREADS[at - 1] : null

  return (
    <section className="fn-hero" id="fn-book" aria-label="The book">
      <div className="fn-say">
        <h1>I make paper stand up</h1>
        <div className="fn-caption" aria-live="polite">
          {spread ? (
            <>
              <h2>{spread.title}</h2>
              <p className="fn-client">{spread.client}, {spread.year}</p>
              <p>{spread.text}</p>
              <p className="fn-count">{spread.pieces.length} pieces, {spread.pieces.length * 2} glue lines, nothing cut by hand.</p>
            </>
          ) : (
            <>
              <h2>Four jobs, one book</h2>
              <p>I’m Odile Fenn, a paper engineer. Publishers send me a flat idea and I send back something that opens.</p>
              <p className="fn-count">Drag the cover, or use the slider.</p>
            </>
          )}
        </div>
      </div>
      <Book
        pos={pos}
        mode={mode}
        onDrag={(by) => set(now.current + by)}
        onDrop={(v) => go(Math.round(now.current + v * 140), 900)}
      />
      <div className="fn-controls">
        <div className="fn-turn">
          <button type="button" onClick={() => go(Math.ceil(now.current - 0.01) - 1)} disabled={pos < 0.01} aria-label="Previous page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg></button>
          <input type="range" min={0} max={LAST} step={0.02} value={pos} onChange={(e) => set(+e.target.value)} aria-label="Turn the pages" aria-valuetext={Math.abs(pos - at) < 0.02 ? STOPS[at] : `Turning, near ${STOPS[at]}`} />
          <button type="button" onClick={() => go(Math.floor(now.current + 0.01) + 1)} disabled={pos > LAST - 0.01} aria-label="Next page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg></button>
        </div>
        <fieldset className="fn-modes">
          <legend>Show it as</legend>
          {MODES.map((m) => (
            <label key={m.id}><input type="radio" name="fn-mode" checked={mode === m.id} onChange={() => onMode(m.id)} /><span>{m.name}</span></label>
          ))}
        </fieldset>
      </div>
    </section>
  )
}

const STEPS = [
  { when: 'Week 1', what: 'Rough dummy', text: 'Printer paper, tape and a lot of swearing. You get a phone video of it opening, and we agree what stands up.' },
  { when: 'Weeks 2 to 4', what: 'White dummy', text: 'The real card, cut on my plotter, with no printing. This is the one to hand round the table. Two rounds of changes are included.' },
  { when: 'Weeks 5 to 8', what: 'Colour', text: 'Your illustrator gets templates with every fold, flap and hidden edge marked. I check each file against the dummy.' },
  { when: 'Week 9', what: 'Factory files', text: 'Cutting forms, an assembly order and a film of my hands doing it, so the first copy off the line matches the last one off my desk.' },
]

type Field = 'name' | 'email' | 'idea'
function Write() {
  const [v, setV] = useState({ name: '', email: '', kind: 'Book', idea: '' })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [sent, setSent] = useState(false)
  const done = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (sent) done.current?.focus()
  }, [sent])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = checkForm<Field>(
      { name: !v.name.trim() && 'Add your name.', email: !isEmail(v.email) && 'Add an email address, like ana@publisher.com.', idea: v.idea.trim().length < 8 && 'Say a little about what it is.' },
      (k) => `fn-${k}`,
    )
    setErrors(bad)
    if (!Object.keys(bad).length) setSent(true)
  }
  const field = (k: Field) => ({
    id: `fn-${k}`,
    value: v[k],
    onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }),
    'aria-invalid': !!errors[k],
    'aria-describedby': errors[k] ? `fn-${k}-e` : undefined,
  })
  const err = (k: Field) => errors[k] && <small className="fn-err" id={`fn-${k}-e`}>{errors[k]}</small>

  if (sent)
    return (
      <div className="fn-form fn-sent">
        <h3 ref={done} tabIndex={-1}>That would be on my desk now, {v.name.trim().split(' ')[0]}</h3>
        <p>This is a demo, so nothing was sent. On a real site Odile would get your note about the {v.kind.toLowerCase()} and answer within two working days.</p>
        <button type="button" className="fn-btn" onClick={() => setSent(false)}>Change the note</button>
      </div>
    )
  return (
    <form className="fn-form" onSubmit={submit} noValidate>
      <label htmlFor="fn-name">Your name<input {...field('name')} autoComplete="name" />{err('name')}</label>
      <label htmlFor="fn-email">Email<input {...field('email')} type="email" autoComplete="email" />{err('email')}</label>
      <label htmlFor="fn-kind">What is it?<select id="fn-kind" value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })}>{['Book', 'Invitation', 'Packaging', 'Window display', 'Something else'].map((k) => <option key={k}>{k}</option>)}</select></label>
      <label htmlFor="fn-idea">What should stand up?<textarea {...field('idea')} rows={4} placeholder="A whale, and a very small boat." />{err('idea')}</label>
      <button type="submit" className="fn-btn">Send the note</button>
      <p className="fn-small">Demo form. It checks your entries here and sends nothing.</p>
    </form>
  )
}

export default function Fenn() {
  const reduced = useReducedMotion()
  const [theme, setTheme] = useTheme('fenn')
  const [mode, setMode] = useState<Mode>('printed')
  const pages = usePages(reduced)
  const { pos, go } = pages
  const dark = theme === 'dark'

  // The book opens itself once, so nobody has to guess that it can.
  useEffect(() => {
    const t = setTimeout(() => go(1, 2100), 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The table changes colour as a page passes upright, so the words are readable wherever it stops.
  const near = look(Math.round(pos))

  const toBook = (n: number) => {
    document.getElementById('fn-book')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
    go(n)
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([cardSheet()], { type: 'image/svg+xml' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'odile-fenn-owl-card.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="fn" data-theme={theme} style={{ '--table': near.table, '--on': near.ink, '--pop': near.pop } as CSSProperties}>
      <header className="fn-top">
        <a href="#fn-book" className="fn-name">Odile Fenn</a>
        <nav aria-label="Odile Fenn">
          <a href="#fn-fit">How it fits</a>
          <a href="#fn-shelf">All work</a>
          <a href="#fn-make">Make one</a>
          <a href="#fn-hire">Hire me</a>
        </nav>
        <button type="button" role="switch" aria-checked={dark} className="fn-lamp" onClick={() => setTheme(dark ? 'light' : 'dark')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l4 10H3Z" /><path d="M12 13v7M7 21h10" /></svg>
          Lamp off
        </button>
      </header>

      <Hero pages={pages} mode={mode} onMode={setMode} />

      <section className="fn-sec fn-fit" id="fn-fit">
        <div className="fn-head">
          <h2>Anyone can make it stand up. It has to lie down again.</h2>
          <p>A pop-up is glued at an angle, and the angle decides where it goes when the book shuts. Change it and see if this one still fits.</p>
        </div>
        <Angle />
      </section>

      <section className="fn-sec fn-all" id="fn-shelf">
        <h2>Everything on the shelf</h2>
        <Shelf onSpread={toBook} />
      </section>

      <section className="fn-sec fn-make" id="fn-make">
        <div className="fn-sheet" aria-hidden="true" dangerouslySetInnerHTML={{ __html: cardSheet().replace(/<style>[\s\S]*?<\/style>/, '').replace(/ width="210mm" height="297mm"/, '') }} />
        <div>
          <h2>Make one tonight</h2>
          <p>This is the owl from the last page, resized for a card. One sheet of stiff paper, scissors, a glue stick and about twenty minutes.</p>
          <p>It’s glued at {CARD_FACTS.angle}°, stands {CARD_FACTS.tall} mm tall and reaches {CARD_FACTS.reach} mm across a 90 mm page when it’s shut.</p>
          <button type="button" className="fn-btn" onClick={download}>Download the sheet (SVG, A4)</button>
        </div>
      </section>

      <section className="fn-sec fn-hire" id="fn-hire">
        <div>
          <h2>How long it takes</h2>
          <ol className="fn-steps">
            {STEPS.map((s) => (
              <li key={s.when}><span>{s.when}</span><div><h3>{s.what}</h3><p>{s.text}</p></div></li>
            ))}
          </ol>
        </div>
        <div>
          <h2>Tell me what it is</h2>
          <Write />
        </div>
      </section>

      <footer className="fn-foot">
        <p>Odile Fenn is a fictional paper engineer, and the clients are made up. The fold geometry is real, and so is the owl.</p>
      </footer>
    </div>
  )
}
