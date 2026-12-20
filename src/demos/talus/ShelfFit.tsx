import { useState } from 'react'
import { OVERALL } from './data'

const ROOM = { side: 2, back: 3, above: 20 } // cm of clearance we ask for
const MAX = { w: 120, d: 60, h: 60 }

export default function ShelfFit() {
  const [w, setW] = useState(80)
  const [d, setD] = useState(40)
  const [h, setH] = useState(45)
  const need = { w: OVERALL.w + ROOM.side * 2, d: OVERALL.d + ROOM.back, h: OVERALL.h + ROOM.above }
  const short = [
    w < need.w && `${need.w - w} cm more width`,
    d < need.d && `${need.d - d} cm more depth`,
    h < need.h && `${need.h - h} cm more height`,
  ].filter(Boolean) as string[]
  const ok = short.length === 0
  const sliders = [
    { label: 'Shelf width', v: w, set: setW, min: 40, max: MAX.w },
    { label: 'Shelf depth', v: d, set: setD, min: 25, max: MAX.d },
    { label: 'Space above', v: h, set: setH, min: 15, max: MAX.h },
  ]
  return (
    <div className="ta-fit">
      <div className="ta-fit-controls">
        {sliders.map((s) => (
          <label key={s.label} className="ta-range">
            <span>
              {s.label} <output>{s.v} cm</output>
            </span>
            <input type="range" min={s.min} max={s.max} value={s.v} onChange={(e) => s.set(Number(e.target.value))} />
          </label>
        ))}
        <p className={`ta-verdict ${ok ? 'is-ok' : ''}`} role="status">
          {ok ? `It fits, with ${h - OVERALL.h} cm above the platter to work in.` : `Too tight. You need ${short.join(' and ')}.`}
        </p>
      </div>
      <div className="ta-fit-views">
        <figure>
          <svg viewBox="-64 -66 128 72" role="img" aria-label={`Front view: a ${OVERALL.w} cm wide record player on a ${w} cm shelf`}>
            <rect className="ta-shelf" x={-w / 2} y={0} width={w} height={2.4} />
            <rect className={`ta-space ${h < need.h || w < need.w ? 'is-bad' : ''}`} x={-w / 2} y={-h} width={w} height={h} />
            <g className="ta-elev">
              <rect x={-23} y={-8} width={46} height={6} rx={0.6} />
              <rect x={-21.5} y={-10.8} width={30} height={2.4} rx={0.3} />
              <rect x={-21} y={-11.4} width={29} height={0.5} />
              <path d="M11 -8V-14.5M14 -14.5H-4" />
              <path d="M-19.5 -2l.8 2h2.6l.8 -2zM15.3 -2l.8 2h2.6l.8 -2z" />
            </g>
          </svg>
          <figcaption>From the front</figcaption>
        </figure>
        <figure>
          <svg viewBox="-64 -4 128 68" role="img" aria-label={`Top view: a ${OVERALL.d} cm deep record player on a ${d} cm deep shelf`}>
            <path className="ta-wall" d="M-62 0H62" />
            <rect className={`ta-space ${d < need.d || w < need.w ? 'is-bad' : ''}`} x={-w / 2} y={0} width={w} height={d} />
            <g className="ta-elev" transform={`translate(0 ${ROOM.back + OVERALL.d / 2})`}>
              <rect x={-23} y={-18} width={46} height={36} rx={3} />
              <circle cx={-6.5} r={15} />
              <circle cx={-6.5} r={5} />
              <circle cx={11.1} cy={-12.1} r={2.6} />
              <path d="M11.1 -12.1L10.6 10.8" />
            </g>
          </svg>
          <figcaption>From above, wall at the top</figcaption>
        </figure>
      </div>
    </div>
  )
}
