import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import '@fontsource-variable/big-shoulders-display/wght'
import '@fontsource-variable/atkinson-hyperlegible-next/wght'
import './lowband.css'
import { DAYS, MAX_F, MIN_F, STATIONS, byTime, clashes, endTime, isLight, type Station } from './stations'

const STEP = 0.1
const LOCK = 0.05
const REACH = 0.4
const PX_PER_MHZ = 120
const STATIC = '#b9b8b1'

const round = (f: number) => Math.round(f * 10) / 10
const clampF = (f: number) => Math.min(MAX_F, Math.max(MIN_F, f))

function nearest(f: number) {
  let best = STATIONS[0]
  for (const s of STATIONS) if (Math.abs(s.freq - f) < Math.abs(best.freq - f)) best = s
  return best
}

function mixHex(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(' ')})`
}

/** Generated audio: filtered static that fades as a sine tone comes in. Off until asked for. */
function useRadioSound(enabled: boolean, signal: number, tone: number) {
  const ctx = useRef<{ ac: AudioContext; noise: GainNode; osc: OscillatorNode; toneGain: GainNode } | null>(null)

  useEffect(() => {
    if (!enabled) {
      ctx.current?.ac.close()
      ctx.current = null
      return
    }
    const ac = new AudioContext()
    const len = ac.sampleRate * 2
    const buf = ac.createBuffer(1, len, ac.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = ac.createBufferSource()
    src.buffer = buf
    src.loop = true
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1800
    band.Q.value = 0.6
    const noise = ac.createGain()
    noise.gain.value = 0
    src.connect(band).connect(noise).connect(ac.destination)
    src.start()
    const osc = ac.createOscillator()
    osc.type = 'triangle'
    const toneGain = ac.createGain()
    toneGain.gain.value = 0
    osc.connect(toneGain).connect(ac.destination)
    osc.start()
    ctx.current = { ac, noise, osc, toneGain }
    return () => {
      ac.close()
      ctx.current = null
    }
  }, [enabled])

  useEffect(() => {
    const c = ctx.current
    if (!c) return
    const t = c.ac.currentTime
    c.noise.gain.setTargetAtTime((1 - signal) * 0.09, t, 0.05)
    c.toneGain.gain.setTargetAtTime(signal * signal * 0.07, t, 0.08)
    c.osc.frequency.setTargetAtTime(tone, t, 0.02)
  }, [signal, tone, enabled])
}

function StaticCanvas({ amount, still }: { amount: number; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const amountRef = useRef(amount)
  amountRef.current = amount
  const [resized, setResized] = useState(0)

  useEffect(() => {
    let t = 0
    const onResize = () => {
      clearTimeout(t)
      t = window.setTimeout(() => setResized((n) => n + 1), 200)
    }
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    const c = ref.current!
    // keep the noise grain square whatever shape the tuner is
    const box = c.getBoundingClientRect()
    c.width = 160
    c.height = Math.max(40, Math.min(400, Math.round((160 * box.height) / Math.max(1, box.width))))
    const g = c.getContext('2d')!
    const img = g.createImageData(c.width, c.height)
    let raf = 0
    let last = 0
    const draw = (t: number) => {
      if (t - last > 45 || still) {
        last = t
        const d = img.data
        for (let i = 0; i < d.length; i += 4) {
          // horizontal streaks read as radio interference rather than TV snow
          const v = Math.random() < 0.06 ? 255 : Math.random() * 200
          d[i] = d[i + 1] = d[i + 2] = v
          d[i + 3] = 255
        }
        g.putImageData(img, 0, 0)
      }
      if (!still && amountRef.current > 0.01) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [still, amount > 0.01, resized])

  return <canvas ref={ref} width={160} height={90} className="lb-static" style={{ opacity: amount * 0.55 }} aria-hidden="true" />
}

export default function Lowband() {
  const [freq, setFreq] = useState(91.2)
  const [sound, setSound] = useState(false)
  const [plan, setPlan] = useState<number[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('lowband-plan') || '[]')
    } catch {
      return []
    }
  })
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const dialRef = useRef<HTMLDivElement>(null)
  const settleRef = useRef<number | null>(null)

  useEffect(() => sessionStorage.setItem('lowband-plan', JSON.stringify(plan)), [plan])

  const near = nearest(freq)
  const dist = Math.abs(near.freq - freq)
  const signal = dist < LOCK ? 1 : Math.max(0, 1 - dist / REACH)
  const locked = dist < LOCK
  const tuned = signal > 0.35 ? near : null

  useRadioSound(sound, signal, near.tone)

  const bg = mixHex(STATIC, near.color, signal)
  const lightText = !isLight(near.color) && signal > 0.55
  const inPlan = (s: Station) => plan.includes(s.freq)
  const togglePlan = (s: Station) => setPlan((p) => (p.includes(s.freq) ? p.filter((f) => f !== s.freq) : [...p, s.freq]))

  // Gently pull onto a station when tuning stops close to it
  const settle = useCallback(() => {
    if (settleRef.current) clearTimeout(settleRef.current)
    settleRef.current = window.setTimeout(() => {
      setFreq((f) => {
        const n = nearest(f)
        return Math.abs(n.freq - f) <= 0.2 ? n.freq : f
      })
    }, 350)
  }, [])

  const tuneTo = useCallback(
    (f: number, snap = true) => {
      setFreq(clampF(round(f)))
      if (snap) settle()
    },
    [settle],
  )

  const seek = (dir: 1 | -1) => {
    const list = dir === 1 ? STATIONS.filter((s) => s.freq > freq + 0.01) : STATIONS.filter((s) => s.freq < freq - 0.01).reverse()
    const target = list[0] ?? (dir === 1 ? STATIONS[0] : STATIONS[STATIONS.length - 1])
    setFreq(target.freq)
  }

  // Wheel tuning needs a non-passive listener so the page doesn't scroll at the same time
  useEffect(() => {
    const el = dialRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      setFreq((f) => clampF(round(f + Math.sign(d) * STEP)))
      settle()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [settle])

  const drag = useRef<{ x: number; f: number; id: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, f: freq, id: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || drag.current.id !== e.pointerId) return
    tuneTo(drag.current.f - (e.clientX - drag.current.x) / PX_PER_MHZ, false)
  }
  const onPointerUp = () => {
    if (drag.current) settle()
    drag.current = null
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: 1, PageDown: -1 }
    if (e.key in map) setFreq((f) => clampF(round(f + map[e.key])))
    else if (e.key === 'Home') setFreq(MIN_F)
    else if (e.key === 'End') setFreq(MAX_F)
    else if (e.key === 'n' || e.key === 'N') seek(1)
    else if (e.key === 'p' || e.key === 'P') seek(-1)
    else return
    e.preventDefault()
  }

  const ticks = useMemo(() => {
    const out: { f: number; major: boolean; mid: boolean }[] = []
    for (let i = Math.round(MIN_F * 10); i <= Math.round(MAX_F * 10); i++) out.push({ f: i / 10, major: i % 10 === 0, mid: i % 5 === 0 })
    return out
  }, [])

  const planned = STATIONS.filter(inPlan).sort(byTime)
  const fText = freq.toFixed(1)
  const valueText = tuned ? `${fText} FM, ${tuned.name}${locked ? '' : ', weak signal'}` : `${fText} FM, static`

  return (
    <div className={`lb ${lightText ? 'is-dark' : ''}`} style={{ ['--bg' as string]: bg, ['--n' as string]: (1 - signal).toFixed(3) }}>
      <section className="lb-tuner" aria-label="Tuner">
        <StaticCanvas amount={1 - signal} still={reduced} />

        <header className="lb-top">
          <div>
            <h1 className="lb-word">Lowband Weekend</h1>
            <p className="lb-dates">21–23 May. Nine community stations, one dial.</p>
          </div>
          <div className="lb-top-actions">
            <button type="button" className="lb-pill" aria-pressed={sound} onClick={() => setSound((s) => !s)}>
              {sound ? 'Sound on' : 'Sound off'}
            </button>
            <a className="lb-pill" href="#lb-plan">
              Your plan<span className="lb-pill-n">{plan.length}</span>
            </a>
          </div>
        </header>

        <div className="lb-readout" aria-hidden="true">
          <span className="lb-num" data-text={fText}>{fText}</span>
          <span className="lb-fm">FM</span>
        </div>

        <div className="lb-station" aria-live="polite" style={{ opacity: tuned ? Math.min(1, (signal - 0.3) / 0.5) : 0 }}>
          {tuned && (
            <>
              <p className="lb-st-name">
                {tuned.name}
                {!locked && <span className="lb-weak"> weak signal, keep tuning</span>}
              </p>
              <h2 className="lb-st-show">{tuned.show}</h2>
              <p className="lb-st-when">
                {DAYS.find((d) => d.id === tuned.day)!.label}, {tuned.start} to {endTime(tuned)}
              </p>
              <p className="lb-st-blurb">{tuned.blurb}</p>
              <button type="button" className="lb-add" aria-pressed={inPlan(tuned)} onClick={() => togglePlan(tuned)}>
                {inPlan(tuned) ? 'In your plan. Remove' : 'Add to your plan'}
              </button>
            </>
          )}
        </div>
        {!tuned && (
          <p className="lb-hint">
            <span className="sr-only">{fText} FM. </span>Only static here. Drag the dial, scroll over it, or use the arrow keys.
          </p>
        )}

        <div className="lb-dial-wrap">
          <button type="button" className="lb-seek" onClick={() => seek(-1)} aria-label="Previous station">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg>
          </button>
          <div
            ref={dialRef}
            className="lb-dial"
            role="slider"
            tabIndex={0}
            aria-label="Tuning dial"
            aria-valuemin={MIN_F}
            aria-valuemax={MAX_F}
            aria-valuenow={freq}
            aria-valuetext={valueText}
            aria-describedby="lb-dial-help"
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="lb-scale" style={{ transform: `translateX(${-(freq - MIN_F) * PX_PER_MHZ}px)` }}>
              {ticks.map((t) => (
                <span key={t.f} className={`lb-tick ${t.major ? 'is-major' : t.mid ? 'is-mid' : ''}`} style={{ left: (t.f - MIN_F) * PX_PER_MHZ }}>
                  {t.major && <span className="lb-tick-label">{t.f.toFixed(0)}</span>}
                </span>
              ))}
              {STATIONS.map((s) => (
                <span key={s.freq} className="lb-mark" style={{ left: (s.freq - MIN_F) * PX_PER_MHZ, background: s.color }} />
              ))}
            </div>
            <span className="lb-needle" aria-hidden="true" />
          </div>
          <button type="button" className="lb-seek" onClick={() => seek(1)} aria-label="Next station">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
          </button>
          <p id="lb-dial-help" className="sr-only">
            Left and right arrows tune by 0.1. Page up and down tune by 1. N and P jump to the next or previous station.
          </p>
        </div>
      </section>

      <section className="lb-list" aria-labelledby="lb-list-h">
        <h2 id="lb-list-h">All nine stations</h2>
        <p className="lb-list-sub">The same programme without the dial.</p>
        <ul>
          {STATIONS.map((s) => (
            <li key={s.freq} style={{ ['--c' as string]: s.color }}>
              <span className="lb-li-f">{s.freq.toFixed(1)}</span>
              <span className="lb-li-main">
                <span className="lb-li-show">{s.show}</span>
                <span className="lb-li-meta">
                  {s.name}, {s.day} {s.start}–{endTime(s)}
                </span>
              </span>
              <span className="lb-li-actions">
                <button
                  type="button"
                  className="lb-ghost"
                  onClick={() => {
                    setFreq(s.freq)
                    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
                    dialRef.current?.focus({ preventScroll: true })
                  }}
                >
                  Tune in<span className="sr-only"> to {s.name}</span>
                </button>
                <button type="button" className="lb-ghost" aria-pressed={inPlan(s)} onClick={() => togglePlan(s)}>
                  {inPlan(s) ? 'Planned' : 'Plan'}
                  <span className="sr-only"> {s.show}</span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="lb-plan" id="lb-plan" aria-labelledby="lb-plan-h">
        <h2 id="lb-plan-h">Your listening plan</h2>
        {planned.length === 0 ? (
          <p className="lb-list-sub">Nothing planned yet. Tune to a station and add its show, or use Plan in the list above.</p>
        ) : (
          <div className="lb-days">
            {DAYS.map((d) => {
              const shows = planned.filter((s) => s.day === d.id)
              if (!shows.length) return null
              return (
                <div key={d.id} className="lb-day">
                  <h3>{d.label}</h3>
                  <ol>
                    {shows.map((s) => {
                      const clash = planned.find((o) => clashes(s, o))
                      return (
                        <li key={s.freq} style={{ ['--c' as string]: s.color }}>
                          <span className="lb-pl-time">
                            {s.start}–{endTime(s)}
                          </span>
                          <span className="lb-pl-show">
                            {s.show}
                            <small>
                              {s.name}, {s.freq.toFixed(1)} FM
                            </small>
                            {clash && <em className="lb-clash">Overlaps with {clash.show}</em>}
                          </span>
                          <button type="button" className="lb-ghost" onClick={() => togglePlan(s)}>
                            Remove<span className="sr-only"> {s.show}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              )
            })}
          </div>
        )}
        <p className="lb-foot">Lowband Weekend is fictional. The sound is generated in your browser, and your plan stays in this tab.</p>
      </section>
    </div>
  )
}
