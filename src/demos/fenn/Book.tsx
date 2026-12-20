import { memo, useEffect, useRef, useState, type PointerEvent, type ReactElement } from 'react'
import { light, matrix, PAGE_H, PAGE_W, place, shadow, type Fold } from './fold'
import { SPREADS, type Half, type Piece, type Spread } from './spreads'

export type Mode = 'printed' | 'dummy' | 'cut'
const COUNT = SPREADS.length
const THICK = 5

const Art = memo(function Art({ half, fold, id }: { half: Half; fold: Fold; id: string }) {
  const { w, h } = fold
  return (
    <>
      <svg className="fn-art" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
        <clipPath id={id}><path d={half.o} /></clipPath>
        <path className="fn-shape" d={half.o} fill={half.ink} />
        <g className="fn-print" clipPath={`url(#${id})`}>{half.d}</g>
        <path className="fn-cut" d={half.o} />
        {fold.kind === 'v' ? <path className="fn-crease" d={`M0 0V${h}`} /> : <path className="fn-crease" d={`M0 0H${w}`} />}
      </svg>
      {half.glow && <svg className="fn-glow" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true"><g clipPath={`url(#${id})`}>{half.glow}</g></svg>}
    </>
  )
})
const Shade = memo(function Shade({ half, fold }: { half: Half; fold: Fold }) {
  return <svg viewBox={`0 0 ${fold.w} ${fold.h}`} width={fold.w} height={fold.h} aria-hidden="true"><path d={half.o} /></svg>
})

/** One pop-up piece: two halves and the shadows they throw. */
export function Pop({ piece, left, right, id }: { piece: Piece; left: number; right: number; id: string }) {
  const { fold } = piece
  const flat = Math.sin((((left - right) / 2) * Math.PI) / 180) ** 6
  return (
    <>
      {([-1, 1] as const).map((side) => {
        const half = side < 0 && piece.left ? piece.left : piece.half
        const p = place(fold, side, left, right)
        const size = { width: fold.w, height: fold.h }
        return [
          flat > 0.02 && <div key={`s${side}`} className="fn-shadow" style={{ ...size, transform: shadow(p, fold.h), opacity: flat }}><Shade half={half} fold={fold} /></div>,
          <div key={side} className="fn-piece" style={{ ...size, transform: matrix(p, fold.h), ['--lit' as string]: light(p).toFixed(3) }}>
            <Art half={half} fold={fold} id={`${id}${side < 0 ? 'l' : 'r'}`} />
          </div>,
        ]
      })}
    </>
  )
}

/** Where each piece is glued, drawn on the page. */
function Glue({ spread, side }: { spread: Spread; side: 1 | -1 }) {
  const d = spread.pieces
    .map(({ fold: f }) => {
      const x = (v: number) => (side > 0 ? v : PAGE_W - v).toFixed(1)
      const y = (v: number) => (PAGE_H / 2 - v).toFixed(1)
      if (f.kind === 'tent') return `M${x(f.out)} ${y(f.y)}V${y(f.y + f.w)}`
      const a = (f.a * Math.PI) / 180
      return `M${x(0)} ${y(f.y)}L${x(f.w * Math.sin(a))} ${y(f.y + f.s * f.w * Math.cos(a))}`
    })
    .join('')
  return <path className="fn-glue" d={d} />
}

const Page = memo(function Page({ spread, side }: { spread: Spread; side: 1 | -1 }) {
  return (
    <svg className="fn-page" viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} aria-hidden="true" style={{ ['--paper' as string]: spread.paper }}>
      <rect className="fn-paper" width={PAGE_W} height={PAGE_H} />
      <g className="fn-print">{side > 0 ? spread.right : spread.left}</g>
      <Glue spread={spread} side={side} />
    </svg>
  )
})

const Cover = memo(function Cover() {
  return (
    <svg className="fn-page" viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} aria-hidden="true">
      <rect width={PAGE_W} height={PAGE_H} fill="#e5214f" />
      <path d="M0 0H14V380H0Z" fill="#b4123a" />
      <path d="M157 330L52 206L157 60L262 206Z" fill="#ffb300" />
      <path d="M157 330L52 206L157 250Z" fill="#ff7a1a" />
      <path d="M157 330L262 206L157 250Z" fill="#d95700" />
      <path d="M157 60L52 206L157 250Z" fill="#ffd55a" />
      <text x="157" y="44" textAnchor="middle" fill="#fff">Odile Fenn</text>
    </svg>
  )
})

const scene = (tilt: number, turn: number, x: number, s: number) => `scale(${s}) rotateX(${tilt}deg) rotateZ(${turn}deg) translateX(${x}px)`

/** The book at any point between shut (0) and its last spread. */
export default function Book({ pos, mode, onDrag, onDrop }: { pos: number; mode: Mode; onDrag: (by: number) => void; onDrop: (speed: number) => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(1)
  const [turn, setTurn] = useState(-9)
  const drag = useRef<{ x: number; t: number; v: number } | null>(null)

  useEffect(() => {
    const el = stage.current!
    const ro = new ResizeObserver(() => setSize(Math.min(el.clientWidth / 715, el.clientHeight / 590)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    drag.current = { x: e.clientX, t: e.timeStamp, v: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) {
      if (e.pointerType === 'mouse') {
        const r = e.currentTarget.getBoundingClientRect()
        setTurn(-9 + ((e.clientX - r.left) / r.width - 0.5) * 16)
      }
      return
    }
    const by = -(e.clientX - d.x) / (PAGE_W * 1.8 * size)
    d.v = by / Math.max(1, e.timeStamp - d.t)
    d.x = e.clientX
    d.t = e.timeStamp
    onDrag(by)
  }
  const up = () => {
    if (drag.current) onDrop(drag.current.v)
    drag.current = null
  }

  /** Angle of each leaf above the right-hand side: 0 unturned, 180 turned. */
  const angle = (i: number) => 180 * Math.min(1, Math.max(0, pos - i))
  const leaves: ReactElement[] = []
  for (let i = 0; i <= COUNT; i++) {
    const z = -THICK * Math.max(0, i - pos, pos - 1 - i)
    leaves.push(
      <div key={i} className={`fn-leaf ${i === 0 || i === COUNT ? 'is-board' : ''}`} style={{ transform: `translateZ(${z}px) rotateY(${-(i === COUNT ? 0 : angle(i))}deg)` }}>
        <div className="fn-face">{i === 0 ? <Cover /> : <Page spread={SPREADS[i - 1]} side={1} />}</div>
        {i < COUNT && <div className="fn-face is-back"><Page spread={SPREADS[i]} side={-1} /></div>}
      </div>,
    )
  }

  return (
    <div className="fn-stage" ref={stage} data-mode={mode} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="fn-scene" style={{ transform: scene(50, turn, -PAGE_W * 0.5 * Math.max(0, 1 - pos), size) }}>
        <div className="fn-under" style={{ transform: `translateZ(${-THICK * (COUNT + 1)}px)`, left: -PAGE_W * Math.min(1, Math.max(0, pos)) - 12, right: -PAGE_W - 12 }} />
        {leaves}
        {SPREADS.map((s, k) => {
          const left = angle(k)
          const right = angle(k + 1)
          return left - right < 1.5 ? null : s.pieces.map((p) => <Pop key={s.id + p.name} id={`fn-${s.id}-${p.name.replace(/\W/g, '')}`} piece={p} left={left} right={right} />)
        })}
      </div>
    </div>
  )
}
