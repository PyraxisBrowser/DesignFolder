import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/hooks'
import { CITIES, clock, dayName, duration, sunFor, type City } from './sun'
import type { Strap } from './Watch'
import { CHAPTERS, Works, type PartName } from './works'

type Props = { city: City; onCity: (id: string) => void; day: number; minutes: number; strap: Strap; engraving: string; dark: boolean }

const TITLES = ['The watch', 'The glass', 'The hand', 'The night', 'The year', 'The movement', 'The back', 'All of it', 'Together']
const LABELS: Partial<Record<PartName, string>> = { crystal: 'Glass', bezel: 'Bezel', hand: 'Hand', ring: 'Dial', fans: 'Night', disc: 'Day', cam: 'Year', works: 'Movement', case: 'Case', back: 'Back' }

const canDraw = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

/** The watch taken apart, one scroll at a time. The page scrolls normally; the watch follows it. */
export default function Story({ city, onCity, day, minutes, strap, engraving, dark }: Props) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const works = useRef<Works | null>(null)
  const date = useRef<HTMLParagraphElement>(null)
  const tags = useRef<Partial<Record<PartName, HTMLSpanElement | null>>>({})
  const reduced = useReducedMotion()
  const [gl, setGl] = useState(canDraw)
  const [ready, setReady] = useState(false)
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const cityRef = useRef(city)
  cityRef.current = city

  const year = useMemo(() => {
    const d = Array.from({ length: 365 }, (_, i) => sunFor(city, i).day * 2)
    return { max: Math.max(...d), min: Math.min(...d) }
  }, [city])
  const sun = sunFor(city, day)
  const fromNoon = Math.abs(((minutes - sun.noon + 2160) % 1440) - 720)
  const up = fromNoon < sun.day
  const even = year.max - year.min < 45

  useEffect(() => {
    if (!gl || !canvas.current) return
    let w: Works | null = null
    let gone = false
    const stage = canvas.current.parentElement!
    let ro: ResizeObserver | null = null
    let io: IntersectionObserver | null = null
    const faces = ['400 40px "Ysabeau Office Variable"', '560 40px "Ysabeau Office Variable"']
    Promise.allSettled(faces.map((f) => document.fonts.load(f, '24°N'))).then(() => {
      if (gone || !canvas.current) return
      try {
        w = new Works(canvas.current, { city, day, minutes, reduced, dark, strap: strap.color, engraving })
      } catch {
        setGl(false)
        return
      }
      works.current = w
      if (import.meta.env.DEV) (window as unknown as { __works: Works }).__works = w
      w.onFrame = (_, d, labels) => {
        if (date.current) date.current.textContent = `${dayName(d)}, ${duration(sunFor(cityRef.current, d).day * 2)} of daylight`
        labels.forEach((l, i) => {
          const el = tags.current[l.name]
          if (!el) return
          el.style.opacity = String(l.seen)
          const below = i % 2 === 1 && l.name !== 'back' && l.name !== 'bezel'
          el.style.transform = `translate(${l.x.toFixed(1)}px, ${(below ? l.foot : l.top).toFixed(1)}px)`
          el.dataset.side = below ? 'below' : 'above'
        })
      }
      ro = new ResizeObserver(() => w?.resize(stage.clientWidth, stage.clientHeight))
      ro.observe(stage)
      w.resize(stage.clientWidth, stage.clientHeight)
      io = new IntersectionObserver(([e]) => w?.setRunning(e.isIntersecting))
      io.observe(stage)
      setReady(true)
      window.dispatchEvent(new Event('scroll'))
    })
    return () => {
      gone = true
      ro?.disconnect()
      io?.disconnect()
      w?.dispose()
      works.current = null
    }
    // Built once. The effects below keep it in step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl])

  useEffect(() => works.current?.setCity(city), [city])
  useEffect(() => works.current?.setDay(day), [day])
  useEffect(() => works.current?.setMinutes(minutes), [minutes])
  useEffect(() => works.current?.setStrap(strap.color), [strap])
  useEffect(() => works.current?.setEngraving(engraving), [engraving])
  useEffect(() => works.current?.setDark(dark), [dark])
  useEffect(() => {
    if (works.current) works.current.reduced = reduced
  }, [reduced])

  // Scroll position becomes a chapter. Each chapter is one equal length of page.
  const span = () => {
    const r = root.current!.getBoundingClientRect()
    return { top: r.top + scrollY, step: (r.height - innerHeight) / (CHAPTERS - 1) }
  }
  useEffect(() => {
    if (!gl) return
    const on = () => {
      if (!root.current) return
      const { top, step } = span()
      const p = Math.min(CHAPTERS - 1, Math.max(0, (scrollY - top) / step))
      setAt(Math.round(p))
      const w = works.current
      if (w) {
        w.target = p
        if (w.reduced) w.settle()
      }
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [gl])

  const go = useCallback(
    (i: number) => {
      const { top, step } = span()
      window.scrollTo({ top: top + step * i, behavior: reduced ? 'instant' : 'smooth' })
    },
    [reduced],
  )

  // Play scrolls the page at a steady pace. Touching anything hands it straight back.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const { top, step } = span()
    const end = top + step * (CHAPTERS - 1)
    let y = scrollY >= end - 4 || scrollY < top ? top : scrollY
    const run = (now: number) => {
      y += (Math.min(60, now - last) / 1000) * (step / 4.6)
      last = now
      window.scrollTo({ top: y, behavior: 'instant' })
      if (y >= end) setPlaying(false)
      else raf = requestAnimationFrame(run)
    }
    raf = requestAnimationFrame(run)
    const stop = () => setPlaying(false)
    const events = ['wheel', 'touchmove', 'keydown'] as const
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    return () => {
      cancelAnimationFrame(raf)
      events.forEach((e) => window.removeEventListener(e, stop))
    }
  }, [playing])

  const copy = [
    <>
      <h2>Now take it apart</h2>
      <p>It’s {clock(minutes)} in {city.name}, and the hand is on the {up ? 'pale' : 'blue'} part of the dial, because the sun is {up ? 'up' : 'down'}. Here’s how a small steel case knows that.</p>
    </>,
    <><h2>First, the glass</h2><p>A shallow dome of sapphire and the ring that holds it down. Its whole job is to keep the rain out.</p></>,
    <><h2>One hand</h2><p>It goes round once a day, the way the sun does. At noon it points straight up and at midnight straight down. There was never a second one.</p></>,
    <>
      <h2>Two fans make the night</h2>
      <p>Under the dial are sixteen thin blue leaves, eight to a side. They open out from midnight. {even ? `In ${city.name} they hardly move all year.` : 'In winter they spread, and by midsummer they’ve almost folded away.'}</p>
      <p className="nm-date" ref={date}>{dayName(day)}, {duration(sun.day * 2)} of daylight</p>
    </>,
    <>
      <h2>This is {city.name}</h2>
      <p>
        {even
          ? 'This wheel turns once a year, and its edge is the length of every day. Here it’s almost a perfect circle, because the days hardly change.'
          : `This wheel turns once a year. From its centre to its edge is the length of each day, ${year.min < 1 ? 'cut right to the hub in midwinter, when there’s none at all, up' : `from ${duration(year.min)}`} to ${year.max > 1439 ? 'all twenty-four hours' : duration(year.max)}.`}{' '}
        A ruby rides on it and moves the fans.
      </p>
      <label className="nm-select">
        <span>Cut it for somewhere else</span>
        <select value={city.id} onChange={(e) => onCity(e.target.value)} onFocus={() => at !== 4 && go(4)}>
          {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
    </>,
    <><h2>Something has to count</h2><p>You wind the spring. The spring pushes the wheels, and the balance lets them past one tooth at a time. Wind it in the morning and it counts for three days.</p></>,
    <><h2>Round the back</h2><p>Your coordinates go on the steel, so whoever wears it after you knows where it’s right.</p></>,
    <><h2>Everything, in order</h2><p>Glass outside, then the hour, the night and the year. Behind them all, the spring you wind in the morning.</p></>,
    <><h2>And back together</h2><p>It’s {clock(minutes)} in {city.name}. It didn’t lose a minute.</p></>,
  ]

  if (!gl)
    return (
      <section className="nm-story is-flat" aria-label="Inside the watch">
        <img src="/img/noonmark-parts.webp" alt="The watch taken apart in a line: glass, bezel, hand, dial, night leaves, day disc, year wheel, movement, case and back" width={1600} height={900} loading="lazy" />
        <div>{copy.map((c, i) => <div key={i}>{c}</div>)}</div>
      </section>
    )

  return (
    <section className={`nm-story ${ready ? 'is-ready' : ''}`} ref={root} aria-label="Inside the watch" style={{ ['--n' as string]: CHAPTERS }}>
      <div className="nm-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="nm-tags" aria-hidden="true">
          {(Object.keys(LABELS) as PartName[]).map((k) => (
            <span key={k} ref={(el) => { tags.current[k] = el }}><b>{LABELS[k]}</b></span>
          ))}
        </div>
        <div className="nm-chapters">
          {copy.map((c, i) => (
            <div key={i} className={`nm-chapter ${i === at ? 'is-on' : ''} ${i === 7 ? 'is-wide' : ''}`}>{c}</div>
          ))}
        </div>
        <div className="nm-controls">
          <nav aria-label="Parts of the watch">
            {TITLES.map((t, i) => (
              <button key={t} type="button" aria-label={t} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)}><span>{t}</span></button>
            ))}
          </nav>
          {!reduced && (
            <button type="button" className="nm-play" onClick={() => setPlaying(!playing)}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d={playing ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M4 2.5 13 8l-9 5.5Z'} /></svg>
              {playing ? 'Pause' : 'Play it through'}
            </button>
          )}
          <a href="#nm-year">Skip this part</a>
        </div>
      </div>
    </section>
  )
}
