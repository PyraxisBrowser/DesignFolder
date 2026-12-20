import { useState } from 'react'
import { Pop } from './Book'
import { MM, PAGE_H, PAGE_W, shut, type VFold } from './fold'
import type { Piece } from './spreads'

const W = 104
const FOLD_Y = 96

/** Will it fit? The sum every pop-up has to pass, as something to play with. */
export default function Angle() {
  const [a, setA] = useState(78)
  const [tall, setTall] = useState(318)
  const [open, setOpen] = useState(172)
  const fold: VFold = { kind: 'v', y: FOLD_Y, a, s: 1, w: W, h: tall }
  const piece: Piece = { name: 'Test', fold, half: { o: `M0 ${tall}H${W}V${tall * 0.42}L0 0Z`, ink: 'var(--pop)', d: <path d={`M0 ${tall}H${W}V${tall * 0.42}L0 0Z`} transform={`translate(0 ${tall * 0.18})`} fill="#000" opacity=".14" /> } }

  // Corners of one half with the book shut, then how far the worst of them misses the page.
  const pts = [[0, 0], [W, 0], [W, tall * 0.58], [0, tall]].map(([x, up]) => shut(fold, x, up))
  const over = Math.max(...pts.map(([o, l]) => Math.max(o - PAGE_W, Math.abs(l) - PAGE_H / 2))) * MM
  const fits = over <= -2
  const d = `M${pts.map(([o, l]) => `${o.toFixed(1)} ${(PAGE_H / 2 - l).toFixed(1)}`).join('L')}Z`
  const size = Math.round(tall * MM)

  return (
    <div className="fn-angle">
      <div className="fn-angle-stage" aria-hidden="true">
        <div className="fn-scene" style={{ transform: 'scale(var(--fit)) rotateX(54deg) rotateZ(-8deg)' }}>
          <div className="fn-plain is-left" />
          <div className="fn-plain is-right" style={{ transform: `rotateY(${-(180 - open)}deg)` }} />
          <Pop piece={piece} left={180} right={180 - open} id="fn-test" />
        </div>
      </div>
      <div className="fn-angle-side">
        <svg className="fn-plan" viewBox="-14 -70 344 520" role="img" aria-label={fits ? 'Plan of the shut book: the piece is inside the page' : 'Plan of the shut book: the piece sticks out past the page'}>
          <clipPath id="fn-plan-page"><rect width={PAGE_W} height={PAGE_H} /></clipPath>
          <rect className="fn-plan-page" width={PAGE_W} height={PAGE_H} />
          <path className="fn-plan-out" d={d} />
          <path className="fn-plan-in" d={d} clipPath="url(#fn-plan-page)" />
          <path className="fn-plan-spine" d={`M0 0V${PAGE_H}`} />
        </svg>
        <p className="fn-verdict" role="status" data-fits={fits}>
          {fits ? `It fits. ${size} mm tall when it’s open, and hidden when it’s shut.` : over <= 0 ? 'Too close to the edge. Leave 2 mm or the trim will catch it.' : `It sticks out of the shut book by ${Math.max(1, Math.round(over))} mm.`}
        </p>
      </div>
      <div className="fn-sliders">
        <label>Glue angle <output>{a}°</output><input type="range" min={25} max={85} value={a} onChange={(e) => setA(+e.target.value)} aria-valuetext={`${a} degrees`} /></label>
        <label>Height <output>{size} mm</output><input type="range" min={120} max={360} step={2} value={tall} onChange={(e) => setTall(+e.target.value)} aria-valuetext={`${size} millimetres`} /></label>
        <label>Open the book <output>{open}°</output><input type="range" min={4} max={180} value={open} onChange={(e) => setOpen(+e.target.value)} aria-valuetext={`${open} degrees`} /></label>
      </div>
    </div>
  )
}
