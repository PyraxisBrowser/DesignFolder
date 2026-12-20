import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import '@fontsource-variable/newsreader/opsz'
import '@fontsource-variable/newsreader/opsz-italic'
import '@fontsource/shrikhand/400.css'
import '@fontsource-variable/bricolage-grotesque/wght'
import './talus.css'
import { checkForm, isEmail } from '../../lib/form'
import { useReducedMotion, useStored } from '../../lib/hooks'
import ArmLab from './ArmLab'
import { RecordAudio } from './audio'
import { COPY } from './copy'
import {
  ARMS,
  CARTRIDGE_PRICE,
  OVERALL,
  PARTS,
  PLINTH,
  STONES,
  eur,
  stoneById,
  totalWeight,
  type ArmId,
  type PartId,
  type Side,
  type Speed,
  type StoneId,
  type Theme,
} from './data'
import Knock from './Knock'
import { TurntableScene, type ShotId } from './scene'
import ShelfFit from './ShelfFit'

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const sessionStore = () => sessionStorage

export default function Talus() {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<TurntableScene | null>(null)
  const audioRef = useRef<RecordAudio | null>(null)
  const labelRefs = useRef<Partial<Record<PartId, HTMLSpanElement | null>>>({})
  const reduced = useReducedMotion()
  const [gl, setGl] = useState(webglAvailable)

  const [theme, setTheme] = useStored<Theme>(
    'talus-theme',
    matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    (v) => v === 'light' || v === 'dark',
  )
  const [side, setSideState] = useStored<Side>('talus-side', 'a', (v) => v === 'a' || v === 'b', sessionStore)
  const [stone, setStone] = useState<StoneId>('verde')
  const [arm, setArm] = useState<ArmId>('steel')
  const [cartridge, setCartridge] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(33)
  const [part, setPart] = useState(-1)
  const [form, setForm] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [reserved, setReserved] = useState<string | null>(null)

  const t = COPY[side]
  const s = stoneById(stone)
  const weight = totalWeight(s)
  const total = s.price + ARMS.find((a) => a.id === arm)!.price + (cartridge ? CARTRIDGE_PRICE : 0)

  // 3D scene. Labels are drawn with the page fonts, so wait for those first.
  useEffect(() => {
    if (!gl || !canvasRef.current) return
    let scene: TurntableScene | null = null
    let gone = false
    const fonts = ['300 40px "Newsreader Variable"', 'italic 400 40px "Newsreader Variable"', '40px Shrikhand']
    Promise.allSettled(fonts.map((f) => document.fonts.load(f))).then(() => {
      if (gone || !canvasRef.current) return
      try {
        scene = new TurntableScene(canvasRef.current, { theme, side, reduced })
      } catch {
        setGl(false)
        return
      }
      scene.setStone(stone)
      scene.setArm(arm)
      scene.onProject = (id, x, y) => {
        const el = labelRefs.current[id]
        if (el) el.style.transform = `translate(${x}px, ${y}px)`
      }
      sceneRef.current = scene
      rootRef.current?.classList.add('is-ready')
      window.dispatchEvent(new Event('scroll'))
      if (import.meta.env.DEV) (window as unknown as { __talus: TurntableScene }).__talus = scene
    })
    return () => {
      gone = true
      scene?.dispose()
      sceneRef.current = null
    }
    // The scene is built once; the effects below keep it in step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl])

  useEffect(() => sceneRef.current?.setStone(stone), [stone])
  useEffect(() => sceneRef.current?.setArm(arm), [arm])
  useEffect(() => sceneRef.current?.setTheme(theme), [theme])
  useEffect(() => {
    sceneRef.current?.setPlaying(playing, speed)
    audioRef.current?.setSpeed(speed)
  }, [playing, speed])
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.reduced = reduced
  }, [reduced])
  useEffect(() => () => audioRef.current?.stop(), [])

  const togglePlay = () => {
    if (playing) {
      audioRef.current?.stop()
      audioRef.current = null
    } else audioRef.current = new RecordAudio(side, speed)
    setPlaying(!playing)
  }

  // Turning the record over changes the length of the page. Keep the reader where they were.
  const hold = useRef<{ el: Element; top: number } | null>(null)
  const setSide = (next: Side) => {
    if (next === side) return
    const mid = innerHeight / 2
    const el = [...rootRef.current!.querySelectorAll('section')].find((x) => {
      const r = x.getBoundingClientRect()
      return r.top <= mid && r.bottom >= mid
    })
    if (el) hold.current = { el, top: el.getBoundingClientRect().top }
    setSideState(next)
    sceneRef.current?.setSide(next)
    audioRef.current?.setSide(next)
  }
  useLayoutEffect(() => {
    const h = hold.current
    hold.current = null
    if (h) window.scrollBy({ top: h.el.getBoundingClientRect().top - h.top, behavior: 'instant' })
  }, [side])

  // Scrolling moves the camera. The page itself scrolls natively; only the picture follows.
  const onScroll = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const mid = innerHeight / 2
    const stops = [...root.querySelectorAll<HTMLElement>('[data-shot]')].map((el) => {
      const r = el.getBoundingClientRect()
      return { id: el.dataset.shot as ShotId, top: r.top, bottom: r.bottom }
    })
    const scene = sceneRef.current
    let placed = false
    for (let i = 0; i < stops.length && !placed; i++) {
      const a = stops[i]
      const b = stops[i + 1]
      if (mid < a.bottom || !b) {
        scene?.setShot(a.id, a.id, 0)
        placed = true
      } else if (mid < b.top) {
        // Between two scenes the stage is mostly hidden. Move while nobody is looking.
        scene?.setShot(a.id, b.id, (mid - a.bottom) / Math.max(1, b.top - a.bottom))
        placed = true
      }
    }
    const parts = root.querySelector<HTMLElement>('#ta-parts')
    if (parts) {
      const r = parts.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
      const entering = r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.5
      scene?.setExplode(entering ? Math.min(1, p / 0.16) * Math.min(1, (1 - p) / 0.08) : 0)
      const inRange = p > 0.12 && p < 0.96 && entering
      setPart(inRange ? Math.min(PARTS.length - 1, Math.floor(((p - 0.12) / 0.8) * PARTS.length)) : -1)
    }
    if (scene) {
      const covered = [...root.querySelectorAll<HTMLElement>('.ta-flat')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.top <= 0 && r.bottom >= innerHeight
      })
      scene.visible = !covered
    }
  }, [])
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(onScroll)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [onScroll])

  // Drag to turn
  const drag = useRef<{ x: number; id: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, id: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return
    sceneRef.current?.rotateBy(-(e.clientX - drag.current.x) * 0.007, true)
    drag.current.x = e.clientX
  }
  const endDrag = () => {
    drag.current = null
  }
  const onStageKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') sceneRef.current?.rotateBy(0.35)
    else if (e.key === 'ArrowRight') sceneRef.current?.rotateBy(-0.35)
    else return
    e.preventDefault()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = checkForm(
      {
        name: !form.name.trim() && 'Enter your name',
        email: !isEmail(form.email) && 'Enter an email address like name@example.com',
      },
      (k) => `ta-${k}`,
    )
    setErrors(errs)
    if (!Object.keys(errs).length) setReserved(form.name.trim())
  }

  const player = (
    <div className="ta-player">
      <button type="button" className="ta-btn ta-play" onClick={togglePlay} aria-pressed={playing}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          {playing ? <path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" /> : <path d="M5 3.2v13.6L17 10z" />}
        </svg>
        {playing ? 'Lift the needle' : `Play side ${side.toUpperCase()}`}
      </button>
      <fieldset className="ta-seg">
        <legend className="sr-only">Speed</legend>
        {([33, 45] as const).map((v) => (
          <label key={v} className={speed === v ? 'is-on' : undefined}>
            <input type="radio" name="ta-speed" checked={speed === v} onChange={() => setSpeed(v)} />
            {v === 33 ? '33⅓' : '45'}
          </label>
        ))}
      </fieldset>
    </div>
  )

  return (
    <div className="ta" ref={rootRef} data-side={side} data-theme={theme}>
      <header className="ta-header">
        <a href="#ta-intro" className="ta-word">Talus</a>
        <nav aria-label="Sections">
          <a href="#ta-stone">Stone</a>
          <a href="#ta-parts">Parts</a>
          <a href="#ta-tracking">Arm</a>
          <a href="#ta-fit">Size</a>
        </nav>
        <div className="ta-tools">
          <fieldset className="ta-seg ta-sides">
            <legend className="sr-only">Side of the record. Changes the voice and look of the page.</legend>
            {(['a', 'b'] as const).map((v) => (
              <label key={v} className={side === v ? 'is-on' : undefined}>
                <input type="radio" name="ta-side" checked={side === v} onChange={() => setSide(v)} />
                Side {v.toUpperCase()}
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            role="switch"
            aria-checked={theme === 'dark'}
            className="ta-dark"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path className="ta-lamp" d="M8 3h8l4 9H4z" />
              <path d="M12 12v8M8 20.5h8" />
            </svg>
            <span className="ta-dark-word">Dark mode</span>
          </button>
          <a href="#ta-order" className="ta-cta">Order</a>
        </div>
      </header>

      <div className="ta-main">
        <div className="ta-stage">
          {gl ? (
            <div
              className="ta-canvas-wrap"
              tabIndex={0}
              role="img"
              aria-label={`Talus record player in ${s.name.toLowerCase()}, side ${side.toUpperCase()} up${playing ? ', playing' : ''}. Use the left and right arrow keys to turn it.`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={onStageKey}
            >
              <canvas ref={canvasRef} />
              {PARTS.map((p, i) => (
                <span key={p.id} ref={(el) => { labelRefs.current[p.id] = el }} className="ta-label" data-on={part === i} aria-hidden="true">
                  <span>{p.name}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="ta-nogl">Your browser can’t show the 3D model. Everything else on this page still works.</p>
          )}
        </div>

        <section id="ta-intro" data-shot="hero" className="ta-scene ta-intro">
          <div className="ta-col">
            <h1>Talus</h1>
            <p className="ta-lede">{t.lede}</p>
            <p>{t.intro}</p>
            {player}
            <p className="ta-small">Plays a short loop made in your browser. Drag the record player to turn it.</p>
          </div>
        </section>

        <section id="ta-mass" className="ta-flat" aria-labelledby="ta-mass-h">
          <div className="ta-two">
            <div>
              <h2 id="ta-mass-h">{t.knockTitle}</h2>
              {t.knock.map((p) => <p key={p}>{p}</p>)}
            </div>
            <Knock stone={stone} label={t.knockButton} />
          </div>
        </section>

        <section id="ta-stone" data-shot="stone" className="ta-scene is-right" aria-labelledby="ta-stone-h">
          <div className="ta-col">
            <h2 id="ta-stone-h">{t.stoneTitle}</h2>
            <fieldset className="ta-stones">
              <legend className="sr-only">Stone</legend>
              {STONES.map((x) => (
                <label key={x.id} className={stone === x.id ? 'is-on' : undefined}>
                  <input type="radio" name="stone" value={x.id} checked={stone === x.id} onChange={() => setStone(x.id)} />
                  <span className="ta-swatch" style={{ background: x.swatch }} aria-hidden="true" />
                  {x.name}
                </label>
              ))}
            </fieldset>
            <p aria-live="polite">{s.description[side]}</p>
            <dl className="ta-facts">
              <div><dt>Quarried in</dt><dd>{s.origin}</dd></div>
              <div><dt>Whole player weighs</dt><dd>{weight.toFixed(1)} kg</dd></div>
              <div><dt>Made to order in</dt><dd>{s.leadWeeks} weeks</dd></div>
              <div><dt>Price</dt><dd>{eur(s.price)}</dd></div>
            </dl>
          </div>
        </section>

        <section id="ta-parts" data-shot="parts" className="ta-scene ta-parts" aria-labelledby="ta-parts-h">
          <div className="ta-col">
            <h2 id="ta-parts-h">{t.partsTitle}</h2>
            <p>{t.parts}</p>
            <dl>
              {PARTS.map((p, i) => (
                <div key={p.id} data-on={part === i}>
                  <dt>{p.name}</dt>
                  <dd>{p[side]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="ta-tracking" className="ta-flat" aria-labelledby="ta-arm-h">
          <div className="ta-head">
            <h2 id="ta-arm-h">{t.armTitle}</h2>
            <div>{t.arm.map((p) => <p key={p}>{p}</p>)}</div>
          </div>
          <ArmLab speed={speed} />
        </section>

        <section id="ta-flip" data-shot="flip" className="ta-scene ta-flip" aria-labelledby="ta-flip-h">
          <div className="ta-col">
            <h2 id="ta-flip-h" aria-live="polite">{t.flipTitle}</h2>
            <div className="ta-flip-foot">
              <p>{t.flip}</p>
              <button type="button" className="ta-btn ta-flip-btn" onClick={() => setSide(side === 'a' ? 'b' : 'a')}>
                {t.flipButton}
              </button>
            </div>
          </div>
        </section>

        <section id="ta-fit" className="ta-flat" aria-labelledby="ta-fit-h">
          <div className="ta-head">
            <h2 id="ta-fit-h">{t.fitTitle}</h2>
            <div>
              <p>{t.fit}</p>
              <p>
                Talus is {OVERALL.w} cm wide, {OVERALL.d} cm deep and {OVERALL.h} cm tall with the arm parked. The slab alone is {PLINTH.h} cm
                thick, so check the shelf can carry {Math.ceil(weight)} kg.
              </p>
            </div>
          </div>
          <ShelfFit />
        </section>

        <section id="ta-order" data-shot="order" className="ta-scene is-right" aria-labelledby="ta-order-h">
          <div className="ta-col">
            <h2 id="ta-order-h">{t.orderTitle}</h2>
            {reserved ? (
              <div className="ta-done" role="status" tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })}>
                <p className="ta-lede">Order preview for {reserved}</p>
                <p>
                  Talus in {s.name.toLowerCase()}, {arm === 'steel' ? 'satin steel' : 'black'} arm,{' '}
                  {cartridge ? 'cartridge fitted' : 'no cartridge'}: {eur(total)}. A real order would be ready in {s.leadWeeks} weeks.
                </p>
                <p>This is a demo. Nothing was sent, ordered or charged.</p>
                <button type="button" className="ta-btn" onClick={() => setReserved(null)}>Change the order</button>
              </div>
            ) : (
              <>
                <p>{t.order}</p>
                <form className="ta-form" onSubmit={submit} noValidate>
                  <fieldset className="ta-stones">
                    <legend>Stone</legend>
                    {STONES.map((x) => (
                      <label key={x.id} className={stone === x.id ? 'is-on' : undefined}>
                        <input type="radio" name="order-stone" checked={stone === x.id} onChange={() => setStone(x.id)} />
                        <span className="ta-swatch" style={{ background: x.swatch }} aria-hidden="true" />
                        {x.name}
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className="ta-stones">
                    <legend>Arm</legend>
                    {ARMS.map((x) => (
                      <label key={x.id} className={arm === x.id ? 'is-on' : undefined}>
                        <input type="radio" name="order-arm" checked={arm === x.id} onChange={() => setArm(x.id)} />
                        <span className="ta-swatch" style={{ background: x.color }} aria-hidden="true" />
                        {x.name}{x.price ? `, ${eur(x.price)}` : ''}
                      </label>
                    ))}
                  </fieldset>
                  <label className="ta-check">
                    <input type="checkbox" checked={cartridge} onChange={(e) => setCartridge(e.target.checked)} />
                    <span>Fit and align a cartridge, {eur(CARTRIDGE_PRICE)}</span>
                  </label>
                  <div className="ta-fields">
                    {(['name', 'email'] as const).map((k) => (
                      <div key={k} className="ta-field">
                        <label htmlFor={`ta-${k}`}>{k === 'name' ? 'Name' : 'Email'}</label>
                        <input
                          id={`ta-${k}`}
                          type={k === 'email' ? 'email' : 'text'}
                          autoComplete={k}
                          value={form[k]}
                          aria-invalid={!!errors[k] || undefined}
                          aria-describedby={errors[k] ? `ta-${k}-err` : undefined}
                          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                        />
                        {errors[k] && <p className="ta-err-msg" id={`ta-${k}-err`}>{errors[k]}</p>}
                      </div>
                    ))}
                  </div>
                  <div className="ta-total">
                    <p aria-live="polite">
                      <strong>{eur(total)}</strong>
                      <span>{weight.toFixed(1)} kg, ready in {s.leadWeeks} weeks</span>
                    </p>
                    <button type="submit" className="ta-btn">Order Talus</button>
                  </div>
                  <p className="ta-small">Demo form. It checks your entries here and sends nothing.</p>
                </form>
              </>
            )}
          </div>
        </section>
      </div>

      <footer className="ta-footer">
        <p>Talus is a fictional product. The needle geometry and weights are worked out from real formulas.</p>
      </footer>
    </div>
  )
}
