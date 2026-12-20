import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../lib/hooks'
import { OPENER, SERIES, WALK } from './data'
import Pic from './Pic'
import Viewer from './Viewer'

/** Everything on the wall, the opening picture included. */
const WALL = [{ ph: OPENER, series: SERIES[1] }, ...WALK]

/** Where the visitor had got to, so that coming back from a series returns them there. */
let lastX = 0

type Mark = { left: number; width: number; top: number; height: number }

export default function Walk({ theme }: { theme: string }) {
  const scroller = useRef<HTMLDivElement>(null)
  const pan = useRef<HTMLSpanElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const target = useRef<number | null>(null)
  const raf = useRef(0)
  const reduced = useReducedMotion()
  const [marks, setMarks] = useState<Mark[]>([])
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState<number | null>(null)

  const sync = useCallback(() => {
    const el = scroller.current
    if (!el) return
    lastX = el.scrollLeft
    const max = el.scrollWidth - el.clientWidth
    const share = el.clientWidth / el.scrollWidth
    if (pan.current) {
      pan.current.style.width = `${share * 100}%`
      pan.current.style.left = `${(el.scrollLeft / el.scrollWidth) * 100}%`
    }
    if (range.current) range.current.value = String(max > 0 ? Math.round((el.scrollLeft / max) * 1000) : 0)
    const mid = el.scrollLeft + el.clientWidth / 2
    let best = 0
    let gap = Infinity
    el.querySelectorAll<HTMLElement>('.tm-hang, .tm-open').forEach((f, i) => {
      const d = Math.abs(f.offsetLeft + f.offsetWidth / 2 - mid)
      if (d < gap) {
        gap = d
        best = i
      }
    })
    setAt(best)
  }, [])

  // The map underneath is measured from the wall itself.
  useLayoutEffect(() => {
    const el = scroller.current!
    const measure = () => {
      const w = el.scrollWidth
      const h = el.clientHeight
      setMarks(
        [...el.querySelectorAll<HTMLElement>('.tm-hang, .tm-open')].map((f) => {
          const img = f.querySelector('img')!
          return { left: f.offsetLeft / w, width: f.offsetWidth / w, top: Math.max(0, img.offsetTop / h), height: Math.min(1, img.offsetHeight / h) }
        }),
      )
      sync()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()
    el.scrollLeft = lastX
    return () => ro.disconnect()
  }, [sync])

  const glide = useCallback(
    (x: number) => {
      const el = scroller.current!
      const to = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, x))
      if (reduced) {
        el.scrollLeft = to
        return
      }
      const running = target.current !== null
      target.current = to
      if (running) return
      let pos = el.scrollLeft
      const step = () => {
        if (target.current === null) return
        pos += (target.current - pos) * 0.11
        if (Math.abs(target.current - pos) < 0.6) {
          el.scrollLeft = target.current
          target.current = null
          return
        }
        el.scrollLeft = pos
        raf.current = requestAnimationFrame(step)
      }
      raf.current = requestAnimationFrame(step)
    },
    [reduced],
  )
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  // This page is exactly one screen tall, so an ordinary mouse wheel has nothing else to do. It walks.
  useEffect(() => {
    const el = scroller.current!
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        target.current = null
        return
      }
      if (document.documentElement.scrollHeight > innerHeight + 60) return
      e.preventDefault()
      const px = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY
      glide((target.current ?? el.scrollLeft) + px * 1.3)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [glide])

  // Left and right step from one picture to the next, wherever the focus is.
  useEffect(() => {
    if (open !== null) return
    const onKey = (e: KeyboardEvent) => {
      const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (!way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest('input, select, textarea, dialog, [role="dialog"]')) return
      const el = scroller.current!
      const half = el.clientWidth / 2
      const mid = (target.current ?? el.scrollLeft) + half
      const centres = [...el.querySelectorAll<HTMLElement>('.tm-hang, .tm-open')].map((f) => f.offsetLeft + f.offsetWidth / 2)
      const next = way > 0 ? centres.find((c) => c > mid + 4) : centres.filter((c) => c < mid - 4).pop()
      e.preventDefault()
      glide(next === undefined ? (way > 0 ? el.scrollWidth : 0) : next - half)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [glide, open])

  // Drag with a mouse. Touch already scrolls by itself.
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const onDown = (e: React.PointerEvent) => {
    target.current = null
    if (e.pointerType !== 'mouse' || e.button) return
    drag.current = { x: e.clientX, left: scroller.current!.scrollLeft, moved: false }
  }
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      if (Math.abs(e.clientX - d.x) > 5) d.moved = true
      if (d.moved) scroller.current!.scrollLeft = d.left - (e.clientX - d.x)
    }
    const up = () => setTimeout(() => (drag.current = null))
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [])

  const toSeries = (slug: string) => {
    const el = scroller.current!.querySelector<HTMLElement>(`[data-series="${slug}"]`)
    if (el) glide(el.offsetLeft - Math.min(80, innerWidth * 0.06))
  }

  let n = -1
  return (
    <main className="tm-walk">
      <div className="tm-wall">
        <div className="tm-scroll" ref={scroller} onScroll={sync} onPointerDown={onDown}>
          <div className="tm-track">
            <div className="tm-open" style={{ ['--h' as string]: OPENER.h, ['--r' as string]: OPENER.ratio }}>
              <img src={`/img/folio/${OPENER.id}.webp`} alt={OPENER.alt} draggable={false} />
              <h1>Tove Marsh photographs the horizon</h1>
            </div>
            <div className="tm-start">
              <p>
                Every picture here hangs so that its horizon meets the next one. It’s a single line, {WALK.length + 1} photographs long.{' '}
                <span className="tm-hint-mouse">Scroll, drag or use the arrow keys to walk along it.</span>
                <span className="tm-hint-touch">Swipe to walk along it.</span>
              </p>
            </div>
            {SERIES.map((se) => (
              <Fragment key={se.slug}>
                <div className="tm-sign" data-series={se.slug}>
                  <p>{se.line}</p>
                  <Link to={`/tove/${se.slug}`} draggable={false}>{se.title}, {se.years}</Link>
                </div>
                {WALK.filter((w) => w.series === se).map(({ ph }) => {
                  const i = ++n
                  return (
                    <button
                      key={ph.id}
                      type="button"
                      className="tm-hang"
                      aria-label={`Open photograph: ${ph.caption}`}
                      onClick={() => !drag.current?.moved && setOpen(i)}
                      onFocus={(e) => {
                        if (!e.currentTarget.matches(':focus-visible')) return
                        const el = scroller.current!
                        glide(e.currentTarget.offsetLeft + e.currentTarget.offsetWidth / 2 - el.clientWidth / 2)
                      }}
                    >
                      <Pic ph={ph} eager={i < 1} sizes="(max-width: 700px) 125vw, 70vw" />
                    </button>
                  )
                })}
              </Fragment>
            ))}
            <div className="tm-end">
              <p>That’s as far as it goes for now.</p>
              <Link to="/tove/about" draggable={false}>About Tove, prints and commissions</Link>
              <button type="button" onClick={() => glide(0)}>Walk back to the start</button>
            </div>
          </div>
        </div>
      </div>

      <div className="tm-foot">
        <p className="tm-now" aria-hidden="true">
          {WALL[at].ph.caption}
          <span>{WALL[at].series.title}</span>
        </p>
        <div className="tm-map">
          <div className="tm-map-strip">
            {marks.map((m, i) => (
              <i key={i} className={i === at ? 'is-at' : undefined} style={{ left: `${m.left * 100}%`, width: `${m.width * 100}%`, top: `${m.top * 100}%`, height: `${m.height * 100}%` }} />
            ))}
            <span className="tm-map-pan" ref={pan} />
            <input
              ref={range}
              type="range"
              min={0}
              max={1000}
              defaultValue={0}
              aria-label="Position along the walk"
              aria-valuetext={`${WALL[at].series.title}: ${WALL[at].ph.caption}`}
              onChange={(e) => {
                const el = scroller.current!
                target.current = null
                el.scrollLeft = (Number(e.target.value) / 1000) * (el.scrollWidth - el.clientWidth)
              }}
            />
          </div>
        </div>
        <nav className="tm-jump" aria-label="Jump to a series">
          {SERIES.map((se) => (
            <button key={se.slug} type="button" aria-current={at > 0 && WALL[at].series === se ? 'true' : undefined} onClick={() => toSeries(se.slug)}>{se.title}</button>
          ))}
        </nav>
      </div>
      <Viewer photos={WALK.map((w) => w.ph)} index={open} onIndex={setOpen} title="The walk" theme={theme} />
    </main>
  )
}
