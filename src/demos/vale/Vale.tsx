import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import '@fontsource-variable/familjen-grotesk/wght.css'
import './vale.css'
import { checkForm, isEmail } from '../../lib/form'
import { useReducedMotion, useStored } from '../../lib/hooks'
import { ThemeSwitch, useTheme } from '../../lib/theme'
import Halls from './Halls'
import { Buses, Clinic, Curve, Lifts, Sum } from './Models'

type Time = 1 | 2 | 3
const TIMES: { id: Time; long: string; short: string }[] = [
  { id: 1, long: 'One minute', short: '1 min' },
  { id: 2, long: 'Five minutes', short: '5 min' },
  { id: 3, long: 'As long as it takes', short: 'All of it' },
]
/** Words a minute, for the estimate under the question. */
const PACE = 230

/** Content that only appears when there is time for it. It stays in the page so it can open smoothly. */
function If({ time, min, children }: { time: Time; min: Time; children: ReactNode }) {
  const on = time >= min
  return <div className="vl-if" data-on={on} inert={!on}><div>{children}</div></div>
}

function TimeChoice({ time, onTime, name, short }: { time: Time; onTime: (t: Time) => void; name: string; short?: boolean }) {
  return (
    <fieldset className={short ? 'vl-time is-small' : 'vl-time'}>
      <legend>How long have you got?</legend>
      {TIMES.map((t) => (
        <label key={t.id}><input type="radio" name={name} checked={time === t.id} onChange={() => onTime(t.id)} aria-label={t.long} /><span>{short ? t.short : t.long}</span></label>
      ))}
    </fieldset>
  )
}

/** Where you are in the page, as a place in a line. */
function Place({ time }: { time: Time }) {
  const [at, setAt] = useState({ n: 1, i: 0 })
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const all = [...document.querySelectorAll<HTMLElement>('[data-turn]')].filter((e) => !e.closest('[data-on="false"]'))
      let i = 0
      all.forEach((e, k) => e.getBoundingClientRect().top < innerHeight * 0.55 && (i = k))
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 120) i = all.length - 1
      setAt((p) => (p.n === all.length && p.i === i ? p : { n: all.length, i }))
    }
    const on = () => (raf ||= requestAnimationFrame(read))
    read()
    const t = setTimeout(read, 700)
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t)
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
    }
  }, [time])
  const ahead = at.n - 1 - at.i
  return (
    <p className="vl-place">
      <svg viewBox={`0 0 ${at.n * 20 + 6} 22`} style={{ width: at.n * 20 + 6 }} aria-hidden="true">
        {Array.from({ length: at.n }, (_, k) => (
          <g key={k} className={k < at.i ? 'is-done' : k === at.i ? 'is-you' : ''} transform={`translate(${13 + k * 20} 11)`}><ellipse rx="6.4" ry="9.4" /><circle r="4" /></g>
        ))}
      </svg>
      <span>{ahead === 0 ? 'You’re at the front' : `${ahead} ahead of you`}</span>
    </p>
  )
}

type Field = 'name' | 'email' | 'queue'
function Contact() {
  const [v, setV] = useState({ name: '', email: '', queue: '' })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [sent, setSent] = useState(false)
  const done = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (sent) done.current?.focus()
  }, [sent])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = checkForm<Field>(
      { queue: v.queue.trim().length < 4 && 'Tell me where people wait.', name: !v.name.trim() && 'Add your name.', email: !isEmail(v.email) && 'Add an email address, like sam@council.gov.' },
      (k) => `vl-${k}`,
    )
    setErrors(bad)
    if (!Object.keys(bad).length) setSent(true)
  }
  const field = (k: Field) => ({
    id: `vl-${k}`,
    value: v[k],
    onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }),
    'aria-invalid': !!errors[k],
    'aria-describedby': errors[k] ? `vl-${k}-e` : undefined,
  })
  const err = (k: Field) => errors[k] && <small id={`vl-${k}-e`}>{errors[k]}</small>
  if (sent)
    return (
      <div className="vl-form">
        <p className="vl-sent" ref={done} tabIndex={-1}>You’re next, {v.name.trim().split(' ')[0]}.</p>
        <p>This is a demo, so nothing was sent. A real site would pass your note about “{v.queue.trim().slice(0, 60)}” to Idris.</p>
        <button type="button" className="vl-btn" onClick={() => setSent(false)}>Change the note</button>
      </div>
    )
  return (
    <form className="vl-form" onSubmit={submit} noValidate>
      <label htmlFor="vl-queue">Where do people wait?<input {...field('queue')} placeholder="The passport desk, mostly on Mondays" />{err('queue')}</label>
      <label htmlFor="vl-name">Your name<input {...field('name')} autoComplete="name" />{err('name')}</label>
      <label htmlFor="vl-email">Email<input {...field('email')} type="email" autoComplete="email" />{err('email')}</label>
      <button type="submit" className="vl-btn">Join the queue</button>
      <p className="vl-note">Demo form. It checks your entries here and sends nothing.</p>
    </form>
  )
}

export default function Vale() {
  const reduced = useReducedMotion()
  const [theme, setTheme] = useTheme('vale')
  const [time, setTime] = useStored<Time>('vale-time', 2, (x) => x === 1 || x === 2 || x === 3)
  const main = useRef<HTMLDivElement>(null)
  const [words, setWords] = useState(0)

  // Counted from the page itself, so the promise about time is true.
  useLayoutEffect(() => {
    let n = 0
    main.current!.querySelectorAll<HTMLElement>('[data-read]').forEach((e) => {
      if (!e.closest('[data-on="false"]')) n += e.textContent!.trim().split(/\s+/).length
    })
    setWords(n)
  }, [time])

  // Keep the reader where they were when the page above them changes length.
  const change = (t: Time) => {
    const anchor = [...document.querySelectorAll<HTMLElement>('[data-turn]')].find((e) => e.getBoundingClientRect().bottom > 80 && !e.closest('[data-on="false"]'))
    const y = anchor?.getBoundingClientRect().top ?? 0
    setTime(t)
    if (!anchor || scrollY < 200) return
    const until = performance.now() + (reduced ? 50 : 520)
    const hold = () => {
      const d = anchor.getBoundingClientRect().top - y
      if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' })
      if (performance.now() < until) requestAnimationFrame(hold)
    }
    requestAnimationFrame(hold)
  }
  const spell = Math.max(1, Math.round(words / PACE))

  return (
    <div className="vl" data-theme={theme} ref={main}>
      <header className="vl-top">
        <a href="#vl-start" className="vl-name">Idris Vale</a>
        <nav aria-label="Idris Vale"><a href="#vl-work">Work</a><a href="#vl-contact">Contact</a></nav>
        <ThemeSwitch theme={theme} onTheme={setTheme} className="vl-theme" />
      </header>

      <div className="vl-bar">
        <Place time={time} />
        <TimeChoice time={time} onTime={change} name="vl-time-bar" short />
      </div>

      <section className="vl-hero" id="vl-start" data-turn>
        <div data-read>
          <h1>I make waiting shorter</h1>
          <p>I’m Idris Vale. I design how people queue: at counters, at bus stops, outside lifts and in clinics. Usually nobody has to work any faster.</p>
        </div>
        <div className="vl-ask">
          <TimeChoice time={time} onTime={change} name="vl-time" />
          <p aria-live="polite">The page is now {words} words, {spell === 1 ? 'about a minute' : `about ${spell} minutes`} of reading.{time === 2 ? ' The rest is for trying the models.' : time === 3 ? ' Plus however long you play with the models.' : ''}</p>
        </div>
      </section>

      <section className="vl-sec vl-show" data-turn>
        <div className="vl-intro" data-read>
          <h2>Same people, same desks</h2>
          <p>Both halls get the same people at the same moment. Sharing one line hardly changes the average wait. It changes the worst one, and nobody gets overtaken.</p>
        </div>
        <Halls />
        <If time={time} min={3}>
          <div className="vl-text" data-read>
            <p>If it’s fairer, why isn’t it everywhere? Because one line looks long. People see forty heads and turn round at the door, even though it moves four times as fast. So the job is rarely the line itself. It’s the sign at the entrance that says how many minutes, and making sure that sign is right.</p>
          </div>
        </If>
      </section>

      <div id="vl-work">
        <article className="vl-sec vl-job is-a" data-turn>
          <div className="vl-intro" data-read>
            <h2>The 14 that came in threes</h2>
            <p>For Corran Transit, 2025. Five buses, no new drivers. Holding some of them for a minute stopped them all arriving together.</p>
          </div>
          <If time={time} min={2}>
            <div className="vl-text" data-read>
              <p>A bus that’s slightly late finds more people at the next stop, so it gets later. The one behind finds fewer, so it catches up. Nobody is doing anything wrong, and within an hour you have a convoy.</p>
              <p>The fix sounds backwards: some buses have to wait. I marked four stops where a driver checks the gap ahead and, if it’s short, sits for a moment. The hard part was explaining that to a full bus, so we put the reason on a screen behind the driver.</p>
            </div>
            <Buses />
          </If>
          <If time={time} min={3}>
            <div className="vl-text is-aside" data-read>
              <h3>What I got wrong</h3>
              <p>My first version held buses at seven stops. The gaps were beautiful and the passengers were furious. Four stops gave us nearly all of the benefit for half the sitting still. I now test every plan from a seat as well as from above.</p>
            </div>
          </If>
        </article>

        <article className="vl-sec vl-job is-b" data-turn>
          <div className="vl-intro" data-read>
            <h2>Three lifts, twelve floors</h2>
            <p>For the Alder Building, 2024. The landlord had a quote for a fourth lift. We changed the signs in the lobby.</p>
          </div>
          <If time={time} min={2}>
            <div className="vl-text" data-read>
              <p>At ten to nine, ten people get into a lift and press eight different buttons. Everyone going to twelve watches the doors open on three, four, five and seven.</p>
              <p>So each lift took four floors, shown on a sign above the door. Some people wait a little longer to get in and nearly everyone arrives sooner, because the lift stops less and is back for the next group earlier.</p>
            </div>
            <Lifts />
          </If>
          <If time={time} min={3}>
            <div className="vl-text is-aside" data-read>
              <h3>What I got wrong</h3>
              <p>I forgot about the café on the second floor. At half past ten everyone wants the same lift, and it was the wrong one. The signs now change at ten o’clock, when all three lifts go back to stopping anywhere.</p>
            </div>
          </If>
        </article>

        <article className="vl-sec vl-job is-c" data-turn>
          <div className="vl-intro" data-read>
            <h2>Nobody is ill at nine exactly</h2>
            <p>For Pell Road Clinic, 2023. Eighteen blood tests, one nurse, and a letter telling everybody to come at the same time.</p>
          </div>
          <If time={time} min={2}>
            <div className="vl-text" data-read>
              <p>Booking everyone at nine means the nurse never waits, so on the clinic’s own measure it was perfect. It cost patients well over an hour each. Spread them out too far and the room is calm, but the nurse spends more than an hour alone.</p>
              <p>Two at nine and then one every eleven minutes is close to the sweet spot. The second person is there in case the first is quick.</p>
            </div>
            <Clinic />
          </If>
          <If time={time} min={3}>
            <div className="vl-text is-aside" data-read>
              <h3>What I got wrong</h3>
              <p>I assumed people would come on time if we gave them a time. Older patients came by the one bus that stops outside, forty minutes early. We kept the slots and put the chairs somewhere with a window.</p>
            </div>
          </If>
        </article>
      </div>

      <If time={time} min={2}>
        <section className="vl-sec vl-sums" data-turn>
          <div className="vl-intro" data-read>
            <h2>Something to use in your next queue</h2>
            <p>Count the people ahead. Count how many get served in a minute. Divide. It’s called Little’s law, it was proved in 1961, and it works on almost any line you’ll ever stand in.</p>
          </div>
          <Sum />
        </section>
      </If>

      <If time={time} min={3}>
        <section className="vl-sec" data-turn>
          <div className="vl-intro" data-read>
            <h2>The last ten percent is where it breaks</h2>
            <p>Managers like desks to be busy. But random arrivals need slack, and the wait doesn’t rise in step with the work. It creeps, and then it leaps.</p>
          </div>
          <Curve />
        </section>
        <section className="vl-sec" data-turn>
          <div className="vl-intro" data-read>
            <h2>Waiting is mostly a feeling</h2>
            <p>David Maister wrote the best paper on this in 1985. I reread it every January. Three of his points have saved me more minutes than any model.</p>
          </div>
          <div className="vl-points" data-read>
            <div><h3>Not knowing is the long part</h3><p>Ten minutes with a sign saying ten is shorter than seven minutes with no sign. If I can only change one thing, it’s the sign.</p></div>
            <div><h3>Empty time is slow</h3><p>Give people the form while they queue, not when they reach the desk. The wait shrinks at both ends: they have something to do, and the desk has less.</p></div>
            <div><h3>Unfair is worse than long</h3><p>People forgive a long line. They don’t forgive watching somebody else walk past it. If a line has an express lane, say out loud who it’s for and why.</p></div>
          </div>
        </section>
      </If>

      <If time={time} min={2}>
        <section className="vl-sec vl-life" data-turn>
          <div className="vl-intro" data-read>
            <h2>Before this</h2>
            <p>I’ve stood on both sides of the counter, which helps.</p>
          </div>
          <ul data-read>
            <li><strong>2022 to now</strong><span>Independent, with transit agencies, hospitals and landlords</span></li>
            <li><strong>2017 to 2022</strong><span>Service planner, Corran Transit, then head of stops and stations</span></li>
            <li><strong>2014 to 2017</strong><span>Operations research, Meridian Airports</span></li>
            <li><strong>2012 to 2014</strong><span>MSc in operations research, with evenings on a supermarket till</span></li>
          </ul>
          <If time={time} min={3}>
            <div className="vl-text" data-read>
              <h3>How I work with people</h3>
              <p>I start with two days of standing there with a clicker. Then I build a model small enough to run in a meeting, so the people who know the place can tell me where it’s wrong. We try the cheapest change first, usually with tape on the floor, and measure for a fortnight. You keep the model, the numbers and the tape.</p>
              <p>I take on about six projects a year and I’m open to the right full-time job: a transit agency, a health service, or anyone with a door that too many people want to use at once.</p>
            </div>
          </If>
        </section>
      </If>

      <section className="vl-sec vl-contact" id="vl-contact" data-turn>
        <div className="vl-intro" data-read>
          <h2>Got a queue?</h2>
          <p>Tell me where it is. I answer in the order things arrive, usually the same day.</p>
        </div>
        <Contact />
      </section>

      <footer className="vl-foot"><p>Idris Vale and the clients are fictional. The simulations are real and run in your browser.</p></footer>
    </div>
  )
}
