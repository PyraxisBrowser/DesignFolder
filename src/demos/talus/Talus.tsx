import { useEffect, useRef, useState, type FormEvent } from 'react'
import '@fontsource-variable/newsreader/opsz'
import '@fontsource-variable/newsreader/opsz-italic'
import './talus.css'
import { LampScene } from './scene'
import { LEVELS, PARTS, STONES, eur, weightFor, type LightLevel, type PartId, type StoneId } from './data'


function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function Talus() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<LampScene | null>(null)
  const labelRefs = useRef<Partial<Record<PartId, HTMLSpanElement | null>>>({})
  const [stone, setStone] = useState<StoneId>('travertine')
  const [level, setLevel] = useState<LightLevel>(0)
  const [shot, setShot] = useState(0)
  const [gl] = useState(webglAvailable)
  const [form, setForm] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [reserved, setReserved] = useState<null | { name: string; stone: StoneId }>(null)
  const copyRef = useRef<HTMLDivElement>(null)

  const s = STONES.find((x) => x.id === stone)!
  const weight = weightFor(s)

  // 3D scene lifecycle
  useEffect(() => {
    if (!gl || !canvasRef.current) return
    const scene = new LampScene(canvasRef.current)
    scene.onProject = (id, x, y, visible) => {
      const el = labelRefs.current[id]
      if (!el) return
      el.style.transform = `translate(${x}px, ${y}px)`
      el.dataset.visible = String(visible)
    }
    sceneRef.current = scene
    if (import.meta.env.DEV) (window as unknown as { __talus: LampScene }).__talus = scene
    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [gl])

  useEffect(() => sceneRef.current?.setStone(stone), [stone])
  useEffect(() => sceneRef.current?.setLevel(level), [level])
  useEffect(() => sceneRef.current?.setShot(shot), [shot])

  // Each copy section drives a camera shot as it crosses the middle of the viewport
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setShot(Number((e.target as HTMLElement).dataset.shot))
        }
      },
      { rootMargin: '-48% 0px -48% 0px' },
    )
    copyRef.current?.querySelectorAll('[data-shot]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Drag to turn
  const drag = useRef<{ x: number; id: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, id: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || drag.current.id !== e.pointerId) return
    const dx = e.clientX - drag.current.x
    drag.current.x = e.clientX
    sceneRef.current?.rotateBy(-dx * 0.008, true)
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') sceneRef.current?.rotateBy(0.35)
    else if (e.key === 'ArrowRight') sceneRef.current?.rotateBy(-0.35)
    else return
    e.preventDefault()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!form.name.trim()) errs.name = 'Enter your name'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = 'Enter an email address like name@example.com'
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.getElementById(errs.name ? 'ta-name' : 'ta-email')?.focus()
      return
    }
    setReserved({ name: form.name.trim(), stone })
  }

  const lit = level > 0
  const stageLabel = `Talus lamp in ${s.name.toLowerCase()}, light ${lit ? LEVELS[level].label.toLowerCase() : 'off'}. Use the left and right arrow keys to turn it.`

  return (
    <div className={`ta ${lit ? 'is-lit' : ''}`} data-level={level}>
      <header className="ta-header">
        <a href="#ta-intro" className="ta-word">Talus</a>
        <nav aria-label="Sections">
          <a href="#ta-stone">Stone</a>
          <a href="#ta-light">Light</a>
          <a href="#ta-anatomy">Anatomy</a>
        </nav>
        <a href="#ta-reserve" className="ta-cta">Reserve</a>
      </header>

      <div className="ta-layout">
        <div className="ta-stage">
          {gl ? (
            <div
              className="ta-canvas-wrap"
              tabIndex={0}
              role="img"
              aria-label={stageLabel}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onKeyDown}
            >
              <canvas ref={canvasRef} />
              {PARTS.map((p) => (
                <span key={p.id} ref={(el) => { labelRefs.current[p.id] = el }} className="ta-label" data-visible="false" aria-hidden="true">
                  <span>{p.name}</span>
                </span>
              ))}
            </div>
          ) : (
            <div className="ta-nogl">
              <p>Your browser can’t show the 3D lamp. Everything else on this page still works.</p>
            </div>
          )}
          {gl && <p className="ta-hint" aria-hidden="true">Drag to turn</p>}
        </div>

        <div className="ta-copy" ref={copyRef}>
          <section id="ta-intro" data-shot={0} className="ta-sec ta-intro">
            <h1>Talus</h1>
            <p className="ta-lede">A table lamp turned from one block of stone.</p>
            <p>
              The base is cut on a lathe from a single piece of travertine, basalt or green marble, then honed by hand. An
              opal glass shade sits on a steel stem. Touch the ring at its foot to dim it.
            </p>
            <p className="ta-price">
              {eur(STONES[0].price)} to {eur(STONES[2].price)}, made in batches of twelve.
            </p>
          </section>

          <section id="ta-stone" data-shot={1} className="ta-sec" aria-labelledby="ta-stone-h">
            <h2 id="ta-stone-h">Choose the stone</h2>
            <fieldset className="ta-stones">
              <legend className="sr-only">Stone</legend>
              {STONES.map((x) => (
                <label key={x.id} className={stone === x.id ? 'is-on' : undefined}>
                  <input type="radio" name="stone" value={x.id} checked={stone === x.id} onChange={() => setStone(x.id)} />
                  <span className="ta-swatch" style={{ background: x.swatch }} aria-hidden="true" />
                  <span>{x.name}</span>
                </label>
              ))}
            </fieldset>
            <p className="ta-stone-desc" aria-live="polite">{s.description}</p>
            <dl className="ta-facts">
              <div><dt>Quarried in</dt><dd>{s.origin}</dd></div>
              <div><dt>Weight</dt><dd>{weight.toFixed(1)} kg</dd></div>
              <div><dt>Made to order in</dt><dd>{s.leadWeeks} weeks</dd></div>
              <div><dt>Price</dt><dd>{eur(s.price)}</dd></div>
            </dl>
          </section>

          <section id="ta-light" data-shot={2} className="ta-sec" aria-labelledby="ta-light-h">
            <h2 id="ta-light-h">Low light, warm colour</h2>
            <p>
              At full brightness Talus gives about as much light as an old 40-watt bulb, at 2700 kelvin. At its lowest it
              is a glow for the end of the evening.
            </p>
            <div className="ta-levels" role="radiogroup" aria-label="Lamp brightness">
              {LEVELS.map((l) => (
                <button
                  key={l.level}
                  type="button"
                  role="radio"
                  aria-checked={level === l.level}
                  onClick={() => setLevel(l.level)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault()
                      setLevel(((level + 1) % 4) as LightLevel)
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault()
                      setLevel(((level + 3) % 4) as LightLevel)
                    }
                  }}
                  tabIndex={level === l.level ? 0 : -1}
                >
                  <span className="ta-pip" aria-hidden="true">
                    {[1, 2, 3].map((i) => <i key={i} className={i <= l.level ? 'on' : undefined} />)}
                  </span>
                  {l.label}
                </button>
              ))}
            </div>
          </section>

          <section id="ta-anatomy" data-shot={3} className="ta-sec" aria-labelledby="ta-anat-h">
            <h2 id="ta-anat-h">Five parts, held by threads</h2>
            <p>Nothing is glued. Every part unscrews, so the glass, the bulb and the cable can be replaced in decades to come.</p>
            <dl className="ta-parts">
              {PARTS.map((p) => (
                <div key={p.id}>
                  <dt>{p.name}</dt>
                  <dd>{p.detail}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section id="ta-reserve" data-shot={4} className="ta-sec ta-reserve" aria-labelledby="ta-res-h">
            <h2 id="ta-res-h">Reserve a lamp</h2>
            <dl className="ta-specs">
              <div><dt>Height</dt><dd>48 cm</dd></div>
              <div><dt>Shade</dt><dd>26 cm across</dd></div>
              <div><dt>Base</dt><dd>16 cm across</dd></div>
              <div><dt>Weight</dt><dd>{weight.toFixed(1)} kg in {s.name.toLowerCase()}</dd></div>
              <div><dt>Cable</dt><dd>2.5 m braided cotton</dd></div>
              <div><dt>Bulb</dt><dd>E14 LED, 2700 K, included</dd></div>
            </dl>

            {reserved ? (
              <div className="ta-done" role="status">
                <p className="ta-done-title">Reservation preview for {reserved.name}</p>
                <p>
                  Talus in {STONES.find((x) => x.id === reserved.stone)!.name.toLowerCase()},{' '}
                  {eur(STONES.find((x) => x.id === reserved.stone)!.price)}. In a real build, this is where the deposit and
                  a confirmation email would follow. This is a demo: nothing was sent and nothing was charged.
                </p>
                <button type="button" className="ta-link" onClick={() => setReserved(null)}>Change the reservation</button>
              </div>
            ) : (
              <form className="ta-form" onSubmit={submit} noValidate>
                <div className="ta-field">
                  <label htmlFor="ta-name">Name</label>
                  {errors.name && <p className="ta-err" id="ta-name-err">{errors.name}</p>}
                  <input id="ta-name" autoComplete="name" value={form.name} aria-invalid={!!errors.name || undefined} aria-describedby={errors.name ? 'ta-name-err' : undefined} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="ta-field">
                  <label htmlFor="ta-email">Email</label>
                  {errors.email && <p className="ta-err" id="ta-email-err">{errors.email}</p>}
                  <input id="ta-email" type="email" autoComplete="email" value={form.email} aria-invalid={!!errors.email || undefined} aria-describedby={errors.email ? 'ta-email-err' : undefined} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="ta-field">
                  <label htmlFor="ta-stone-select">Stone</label>
                  <select id="ta-stone-select" value={stone} onChange={(e) => setStone(e.target.value as StoneId)}>
                    {STONES.map((x) => <option key={x.id} value={x.id}>{x.name}, {eur(x.price)}</option>)}
                  </select>
                </div>
                <button type="submit" className="ta-submit">Reserve, {eur(s.price)}</button>
                <p className="ta-note">Demo form. It checks your entries here and sends nothing.</p>
              </form>
            )}
          </section>
        </div>
      </div>

      <footer className="ta-footer">
        <p>Talus is a fictional product, designed to show a single-object website.</p>
      </footer>
    </div>
  )
}
