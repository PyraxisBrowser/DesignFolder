import { useMemo } from 'react'
import { WHEEL, bike, rider, type ExtraId, type Pt } from './fit'

const P = (p: Pt) => `${p[0].toFixed(1)} ${(-p[1]).toFixed(1)}`
const line = (...ps: Pt[]) => `M${ps.map(P).join('L')}`
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

type Props = {
  height: number
  inseam: number
  frame: string
  ink: string
  extras?: ExtraId[]
  /** crank angle in degrees; falls as the bike goes forwards */
  crank?: number
  showRider?: boolean
  measure?: boolean
  className?: string
  label?: string
}

function Wheel({ at, turn, ink }: { at: Pt; turn: number; ink: string }) {
  return (
    <g transform={`translate(${P(at)}) rotate(${turn})`}>
      <circle r={WHEEL - 16} fill="none" stroke={ink} strokeWidth={32} />
      <circle r={WHEEL - 38} fill="none" stroke="#fff" strokeWidth={13} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        const b = a + (i % 2 ? 0.24 : -0.24)
        return <path key={i} d={`M${Math.cos(b) * 26} ${Math.sin(b) * 26}L${Math.cos(a) * (WHEEL - 44)} ${Math.sin(a) * (WHEEL - 44)}`} stroke={ink} strokeWidth={2.6} strokeOpacity={0.75} />
      })}
      <circle r={30} fill={ink} />
    </g>
  )
}

/** A bike drawn from its measurements, with the rider it was measured for. */
export default function BikeDrawing({ height, inseam, frame, ink, extras = [], crank = -35, showRider = true, measure, className, label }: Props) {
  const b = useMemo(() => bike(height, inseam), [height, inseam])
  const r = rider(b, height, inseam, crank)
  const has = (id: ExtraId) => extras.includes(id)
  const wheelTurn = -crank * (46 / 19)
  const tube = { fill: 'none', stroke: frame, strokeWidth: 36, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  const stay = { ...tube, strokeWidth: 20 }
  const ground = WHEEL
  const rackY = WHEEL + 52
  const crown: Pt = lerp(b.headBottom, b.headTop, -0.06)
  const forkMid: Pt = [crown[0] + (b.front[0] - crown[0]) * 0.52 - 6, crown[1] * 0.46]

  const skin = '#b9764f'
  const leg = (f: typeof r.near, far: boolean) => (
    <g opacity={1}>
      <path d={line(r.hip, f.knee, f.ankle)} fill="none" stroke={far ? '#39435c' : '#4c5a7c'} strokeWidth={far ? 84 : 92} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${P([f.ankle[0] - 34, f.ankle[1] + 14])}L${P([f.ankle[0] - 30, f.ankle[1] - 44])}Q${P([f.ankle[0] + 60, f.ankle[1] - 52])} ${P([f.ankle[0] + 146, f.ankle[1] - 62])}Q${P([f.ankle[0] + 120, f.ankle[1] - 14])} ${P([f.ankle[0] + 34, f.ankle[1] + 14])}Z`} fill={far ? '#d9d2c4' : '#fffaf0'} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
    </g>
  )
  const crankArm = (f: typeof r.near) => (
    <g>
      <path d={line(b.bb, f.pedal)} stroke="#9aa1a6" strokeWidth={19} strokeLinecap="round" />
      <path d={line([f.pedal[0] - 44, f.pedal[1]], [f.pedal[0] + 44, f.pedal[1]])} stroke={ink} strokeWidth={17} strokeLinecap="round" />
    </g>
  )

  return (
    <svg className={className} viewBox="-470 -1800 2010 2180" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={`M-470 ${ground}H1540`} stroke={ink} strokeWidth={8} />
      {showRider && leg(r.far, true)}
      {crankArm(r.far)}
      {has('bags') && <path d={`M-196 ${-rackY + 10}h330l-22 330q-6 34 -40 34h-206q-34 0 -40 -34z`} fill={ink} opacity={0.5} />}
      <Wheel at={b.rear} turn={wheelTurn} ink={ink} />
      <Wheel at={b.front} turn={wheelTurn} ink={ink} />
      {has('guards') && (
        <g fill="none" stroke={frame} strokeWidth={17} strokeLinecap="round">
          <path d={`M${(WHEEL + 22) * Math.cos(2.95)} ${(-WHEEL - 22) * Math.sin(2.95)}A${WHEEL + 22} ${WHEEL + 22} 0 0 1 ${(WHEEL + 22) * Math.cos(0.12)} ${(-WHEEL - 22) * Math.sin(0.12)}`} />
          <path transform={`translate(${P(b.front)})`} d={`M${(WHEEL + 22) * Math.cos(-2.72)} ${(-WHEEL - 22) * Math.sin(-2.72)}A${WHEEL + 22} ${WHEEL + 22} 0 0 1 ${(WHEEL + 22) * Math.cos(1.0)} ${(-WHEEL - 22) * Math.sin(1.0)}`} />
        </g>
      )}

      {/* belt */}
      <path d={`M${P([b.bb[0], b.bb[1] + 88])}L${P([0, 40])}M${P([b.bb[0], b.bb[1] - 88])}L${P([0, -40])}`} stroke={ink} strokeWidth={10} />
      {/* frame */}
      <path d={line(b.rear, b.bb)} {...stay} />
      <path d={line(b.rear, lerp(b.bb, b.seatTop, 0.86))} {...stay} />
      <path d={`M${P(crown)}Q${P(forkMid)} ${P(b.front)}`} {...tube} strokeWidth={26} />
      <path d={line(b.seatTop, b.saddle)} stroke="#9aa1a6" strokeWidth={26} />
      <path d={line(b.bb, b.seatTop)} {...tube} />
      <path d={line(b.bb, lerp(b.headBottom, b.headTop, 0.22))} {...tube} strokeWidth={42} />
      <path d={line(lerp(b.bb, b.seatTop, 0.7), lerp(b.headBottom, b.headTop, 0.76))} {...tube} />
      <path d={line(b.headBottom, b.headTop)} {...tube} strokeWidth={46} strokeLinecap="butt" />
      <path d={line(b.headTop, b.stem)} stroke="#9aa1a6" strokeWidth={28} strokeLinecap="round" />
      <path d={`M${P(b.stem)}Q${P([b.stem[0] + 62, b.stem[1] + 66])} ${P([b.grip[0] + 60, b.grip[1]])}L${P([b.grip[0] - 34, b.grip[1] - 8])}`} fill="none" stroke="#9aa1a6" strokeWidth={22} strokeLinecap="round" />
      <path d={line([b.grip[0] + 30, b.grip[1]], [b.grip[0] - 60, b.grip[1] - 10])} stroke={ink} strokeWidth={34} strokeLinecap="round" />
      {/* saddle */}
      <path d={`M${P([b.saddle[0] - 120, b.saddle[1] + 22])}Q${P([b.saddle[0] - 60, b.saddle[1] + 34])} ${P([b.saddle[0] + 150, b.saddle[1] + 12])}Q${P([b.saddle[0] + 150, b.saddle[1] - 16])} ${P([b.saddle[0] + 60, b.saddle[1] - 18])}Q${P([b.saddle[0] - 20, b.saddle[1] - 70])} ${P([b.saddle[0] - 110, b.saddle[1] - 44])}Z`} fill={ink} />
      {/* rear rack */}
      <path d={`M-210 ${-rackY}H${b.bb[0] - 250 + 60}M-120 ${-rackY}L0 0M70 ${-rackY}L0 0`} stroke={ink} strokeWidth={14} fill="none" strokeLinecap="round" />
      {has('bags') && (
        <g>
          <path d={`M-226 ${-rackY - 8}h330l-22 340q-6 34 -40 34h-206q-34 0 -40 -34z`} fill={ink} />
          <path d={`M-226 ${-rackY - 8}h330l-6 74h-318z`} fill={frame} />
          <path d={`M-80 ${-rackY + 92}v120`} stroke="#fff" strokeWidth={10} strokeDasharray="22 14" />
        </g>
      )}
      {has('child') && (
        <g strokeLinejoin="round">
          <path d={`M-232 ${-rackY - 20}q-60 -200 -52 -420q2 -44 46 -40q46 4 44 46l-8 250l200 16q40 4 36 44l-6 104z`} fill="#fffaf0" stroke={ink} strokeWidth={12} />
          <path d={`M-20 ${-rackY - 44}l70 230q8 26 34 22l62 -8`} fill="none" stroke="#fffaf0" strokeWidth={54} strokeLinecap="round" />
          <path d={`M-20 ${-rackY - 44}l70 230q8 26 34 22l62 -8`} fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
          <path d={`M-190 ${-rackY - 130}l150 -40`} stroke={frame} strokeWidth={30} strokeLinecap="round" />
        </g>
      )}
      {has('lock') && (
        <g>
          <path d="M-116 -250a78 78 0 0 1 156 0v44" fill="none" stroke={ink} strokeWidth={30} transform="translate(38 -10)" strokeLinecap="round" />
          <rect x={-112} y={-240} width={64} height={86} rx={12} fill={ink} />
        </g>
      )}
      {has('crate') && (
        <g transform={`translate(${b.headTop[0] + 86} ${-b.headTop[1] + 4})`}>
          <path d="M-60 60L60 130M-40 190L130 190" stroke={ink} strokeWidth={18} strokeLinecap="round" />
          <path d="M-10 -120H400L372 130H18Z" fill="#d29a5a" stroke={ink} strokeWidth={12} strokeLinejoin="round" />
          <path d="M-4 -38H392M6 46H382" stroke={ink} strokeWidth={10} />
          <path d="M60 -126q20 -120 80 -110q-6 60 -30 112M150 -126q60 -150 130 -110q-20 70 -60 110" fill="#4c9a52" stroke={ink} strokeWidth={8} strokeLinejoin="round" />
          <circle cx={318} cy={-146} r={46} fill="#f2684a" stroke={ink} strokeWidth={8} />
        </g>
      )}
      {/* chainring */}
      <circle cx={b.bb[0]} cy={-b.bb[1]} r={92} fill={ink} />
      <circle cx={b.bb[0]} cy={-b.bb[1]} r={64} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={8} strokeDasharray="42 25" transform={`rotate(${-crank} ${b.bb[0]} ${-b.bb[1]})`} />

      {showRider && (
        <g>
          {leg(r.near, false)}
          <path d={line(r.hip, r.shoulder)} stroke="#fffaf0" strokeWidth={188} strokeLinecap="round" />
          <path d={line(lerp(r.hip, r.shoulder, -0.06), lerp(r.hip, r.shoulder, 1.02))} stroke={frame} strokeWidth={170} strokeLinecap="round" />
          <path d={line(lerp(r.shoulder, r.head, -0.1), r.head)} stroke={skin} strokeWidth={76} strokeLinecap="round" />
          <circle cx={r.head[0] + 14} cy={-r.head[1] - 34} r={r.headR} fill={skin} />
          <path d={`M${r.head[0] - r.headR - 8} ${-r.head[1] - 36}a${r.headR + 18} ${r.headR + 16} 0 0 1 ${r.headR * 2 + 56} -6q4 18 -18 18z`} fill="#fffaf0" stroke={ink} strokeWidth={8} strokeLinejoin="round" />
          <path d={line(r.shoulder, r.elbow, r.hand)} fill="none" stroke="#fffaf0" strokeWidth={74} strokeLinecap="round" strokeLinejoin="round" />
          <path d={line(r.shoulder, r.elbow, lerp(r.elbow, r.hand, 0.82))} fill="none" stroke={frame} strokeWidth={60} strokeLinecap="round" strokeLinejoin="round" />
          <path d={line(lerp(r.elbow, r.hand, 0.86), r.hand)} stroke={skin} strokeWidth={52} strokeLinecap="round" />
        </g>
      )}
      {crankArm(r.near)}

      {measure && (
        <g className="du-measure" stroke={ink} strokeWidth={6} fill="none">
          <path d={`M-340 ${-b.saddle[1] - 24}V${ground}M-370 ${-b.saddle[1] - 24}h60M${-310} ${-b.saddle[1] - 24}H${b.saddle[0] - 150}`} strokeDasharray="none" />
          <path d={`M0 ${ground + 70}H${b.front[0]}M0 ${ground + 40}v60M${b.front[0]} ${ground + 40}v60`} />
          <text transform={`translate(-372 ${(ground - b.saddle[1]) / 2}) rotate(-90)`} fill={ink} stroke="none" fontSize={62} textAnchor="middle">
            {Math.round((b.saddle[1] + WHEEL) / 10)} cm to the saddle
          </text>
          <text x={b.front[0] / 2} y={ground + 150} fill={ink} stroke="none" fontSize={62} textAnchor="middle">
            {Math.round(b.front[0] / 10)} cm
          </text>
        </g>
      )}
    </svg>
  )
}
