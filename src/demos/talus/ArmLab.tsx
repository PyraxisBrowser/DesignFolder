import { useRef, useState } from 'react'
import { ARM, armAngle, grooveSpeed, trackingError, type Speed } from './data'

// Plan view, millimetres. Spindle at the origin, pivot up and to the right.
const PIVOT_DIR = (-34 * Math.PI) / 180
const PX = ARM.d * Math.cos(PIVOT_DIR)
const PY = ARM.d * Math.sin(PIVOT_DIR)

function needleAt(r: number) {
  const toSpindle = Math.atan2(-PY, -PX)
  const a = toSpindle - armAngle(r)
  return { a, x: PX + ARM.L * Math.cos(a), y: PY + ARM.L * Math.sin(a) }
}

const curve = (() => {
  let d = ''
  for (let r = ARM.outer; r >= ARM.inner; r -= 2) {
    const x = ((ARM.outer - r) / (ARM.outer - ARM.inner)) * 400
    d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(60 - trackingError(r) * 22).toFixed(2)}`
  }
  return d
})()

export default function ArmLab({ speed }: { speed: Speed }) {
  const [r, setR] = useState(132)
  const svg = useRef<SVGSVGElement>(null)
  const n = needleAt(r)
  const err = trackingError(r)
  const square = Math.abs(err) < 0.06
  const deg = (n.a * 180) / Math.PI
  const offset = (ARM.offset * 180) / Math.PI

  const follow = (e: React.PointerEvent) => {
    const el = svg.current!
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM()!.inverse())
    setR(Math.round(Math.min(ARM.outer, Math.max(ARM.inner, Math.hypot(p.x, p.y)))))
  }

  return (
    <div className="ta-arm">
      <svg
        ref={svg}
        className="ta-arm-plan"
        viewBox="-160 -165 400 330"
        aria-hidden="true"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          follow(e)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && follow(e)}
      >
        <circle r={150} className="ta-disc" />
        {[138, 126, 114, 102, 90, 78].map((x) => (
          <circle key={x} r={x} className="ta-groove" />
        ))}
        {ARM.nulls.map((x) => (
          <circle key={x} r={x} className="ta-null" />
        ))}
        <circle r={50} className="ta-disc-label" />
        <circle r={3.6} className="ta-hole" />
        <path className="ta-arc" d={`M${needleAt(ARM.outer).x} ${needleAt(ARM.outer).y} A${ARM.L} ${ARM.L} 0 0 1 ${needleAt(ARM.inner).x} ${needleAt(ARM.inner).y}`} />
        <circle r={r} className="ta-now" />
        <g transform={`translate(${PX} ${PY}) rotate(${deg})`}>
          <path className="ta-tube" d={`M-44 0H${ARM.L - 18}`} />
          <rect className="ta-weight" x={-54} y={-15} width={26} height={30} rx={3} />
          <g transform={`translate(${ARM.L} 0) rotate(${offset})`}>
            <rect className="ta-shell" x={-34} y={-8} width={42} height={16} rx={3} />
            <path className="ta-axis" d="M-58 0H58" />
            <circle r={3} className="ta-tip" />
          </g>
        </g>
        <circle cx={PX} cy={PY} r={17} className="ta-weight" />
        <circle cx={PX} cy={PY} r={5} className="ta-hole" />
        <circle cx={n.x} cy={n.y} r={22} className="ta-grab" />
      </svg>

      <div className="ta-arm-side">
        <label className="ta-range">
          <span>Needle position</span>
          <input
            type="range"
            min={0}
            max={ARM.outer - ARM.inner}
            value={ARM.outer - r}
            onChange={(e) => setR(ARM.outer - Number(e.target.value))}
            aria-valuetext={`${r} millimetres from the centre, ${Math.abs(err).toFixed(1)} degrees off square`}
          />
          <span className="ta-range-ends" aria-hidden="true">
            <span>First groove</span>
            <span>Last groove</span>
          </span>
        </label>
        <svg viewBox="0 0 400 90" className="ta-err" role="img" aria-label="Tracking error across the record. It starts near two degrees, crosses zero twice and stays small to the end.">
          <path className="ta-zero" d="M0 60H400" />
          <path className="ta-err-line" d={curve} />
          <circle className="ta-err-dot" cx={((ARM.outer - r) / (ARM.outer - ARM.inner)) * 400} cy={60 - err * 22} r={6} />
        </svg>
        <dl className="ta-facts" aria-live="off">
          <div>
            <dt>Off square by</dt>
            <dd>{square ? 'Nothing. Dead on.' : `${Math.abs(err).toFixed(1)}°`}</dd>
          </div>
          <div>
            <dt>Distance from centre</dt>
            <dd>{r} mm</dd>
          </div>
          <div>
            <dt>Groove passing the needle</dt>
            <dd>{(grooveSpeed(r, speed) * 100).toFixed(0)} cm a second</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
