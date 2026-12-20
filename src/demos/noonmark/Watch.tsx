import { memo, useId } from 'react'
import type { SunDay } from './sun'

export type Strap = { id: string; name: string; color: string; stitch: string; note: string }
export const STRAPS: Strap[] = [
  { id: 'ink', name: 'Ink blue calf', color: '#22345a', stitch: '#8fa3c4', note: 'Smooth, darkens with wear' },
  { id: 'oxblood', name: 'Oxblood calf', color: '#5c1f24', stitch: '#c9898a', note: 'Waxed, shows its creases' },
  { id: 'moss', name: 'Moss canvas', color: '#4d5a3c', stitch: '#aab592', note: 'Waxed cotton, for wet weather' },
  { id: 'stone', name: 'Stone suede', color: '#a19a8c', stitch: '#e6e0d3', note: 'Soft from the first day' },
]

/** Minutes after midnight to degrees. Noon sits at the top. */
export const deg = (m: number) => ((m - 720) / 1440) * 360
const pt = (r: number, d: number) => {
  const a = ((d - 90) * Math.PI) / 180
  return `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`
}
function wedge(r: number, centre: number, half: number) {
  if (half >= 719.5) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`
  if (half <= 0.5) return ''
  const a = deg(centre - half)
  const b = deg(centre + half)
  return `M0 0L${pt(r, a)}A${r} ${r} 0 ${half > 360 ? 1 : 0} 1 ${pt(r, b)}Z`
}

const TICKS = Array.from({ length: 144 }, (_, i) => i * 10)

/** Radius 200 is the edge of the dial opening. */
export const Dial = memo(function Dial({ sun, plain = false }: { sun: SunDay; plain?: boolean }) {
  const id = useId()
  return (
    <g>
      <defs>
        <radialGradient id={`${id}n`} cx="0.42" cy="0.34" r="0.8">
          <stop offset="0" stopColor="#33486f" />
          <stop offset="1" stopColor="#152342" />
        </radialGradient>
        <radialGradient id={`${id}d`} gradientUnits="userSpaceOnUse" cx="-40" cy="-90" r="320">
          <stop offset="0" stopColor="#fdfcf4" />
          <stop offset="1" stopColor="#e6e4d3" />
        </radialGradient>
        <clipPath id={`${id}c`}><circle r="150" /></clipPath>
      </defs>
      <circle r="200" fill="#f4f3ea" />
      <circle r="152" fill={`url(#${id}n)`} />
      <g clipPath={`url(#${id}c)`}>
        <path d={wedge(152, sun.noon, sun.twilight)} fill="#7e98bd" />
        <path d={wedge(152, sun.noon, sun.day)} fill={`url(#${id}d)`} />
      </g>
      <circle r="152" fill="none" stroke="#16233d" strokeWidth="0.8" />
      <circle r="196.5" fill="none" stroke="#16233d" strokeWidth="0.5" />
      {TICKS.map((m) => {
        const hour = m % 60 === 0
        const half = m % 30 === 0
        return <path key={m} d={`M${pt(152, deg(m))}L${pt(hour ? 166 : half ? 161 : 157.5, deg(m))}`} stroke="#16233d" strokeWidth={hour ? 1.7 : half ? 0.9 : 0.55} />
      })}
      {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => {
        const [x, y] = pt(180.5, deg(h * 60)).split(' ')
        return (
          <text key={h} x={x} y={y} dy="0.35em" textAnchor="middle" fontSize={h % 6 === 0 ? 21 : 15.5} fontWeight={h % 6 === 0 ? 560 : 400} fill="#16233d" style={{ fontFeatureSettings: '"lnum"' }}>
            {h}
          </text>
        )
      })}
      {/* The noonmark: where the sun is highest today. */}
      <path d="M0 -153.5l-5.5 12h11z" fill="#b3261e" transform={`rotate(${deg(sun.noon)})`} />
      {!plain && (
        <text y={62} textAnchor="middle" fontSize="13.5" letterSpacing="0.4" fill={sun.day > 600 ? '#16233d' : '#dfe7f2'}>
          Noonmark
        </text>
      )}
    </g>
  )
})

export function Hand({ minutes }: { minutes: number }) {
  return (
    <g transform={`rotate(${deg(minutes)})`}>
      <path d="M-2.6 34L-1.1 -147L0 -156L1.1 -147L2.6 34Z" fill="#0a1226" opacity="0.2" transform="translate(2.5 4)" />
      <path d="M-2.9 34L-1.2 -147L0 -157L1.2 -147L2.9 34Z" fill="#b3261e" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7" />
      <path d="M0 34L0 -157L1.2 -147L2.9 34Z" fill="#7d1610" />
      <circle r="7.5" fill="#d9dee3" stroke="#16233d" strokeWidth="0.6" />
      <circle r="2.2" fill="#5f6b78" />
    </g>
  )
}

/** The whole watch, strap running off the top and bottom. Drawn to 39 mm = 468 units. */
export default function Watch({ sun, minutes, strap = STRAPS[0], className }: { sun: SunDay; minutes: number; strap?: Strap; className?: string }) {
  const id = useId()
  const stitches = (y0: number, y1: number, x0: number, x1: number) =>
    [-1, 1].map((s) => <path key={s} d={`M${s * x0} ${y0}L${s * x1} ${y1}`} stroke={strap.stitch} strokeWidth="2.2" strokeDasharray="9 6" strokeLinecap="round" />)
  return (
    <svg className={className} viewBox="-270 -560 540 1120" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.35" />
          <stop offset="0.18" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fafcfd" />
          <stop offset="0.28" stopColor="#b9c2c9" />
          <stop offset="0.5" stopColor="#e9eef1" />
          <stop offset="0.74" stopColor="#8b969f" />
          <stop offset="1" stopColor="#d4dbe0" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f8fafb" />
          <stop offset="0.4" stopColor="#9aa5ae" />
          <stop offset="1" stopColor="#dfe5e9" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.03" />
          <stop offset="0.43" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}f`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="10" dy="16" stdDeviation="14" floodColor="#16233d" floodOpacity="0.35" />
        </filter>
      </defs>
      <g filter={`url(#${id}f)`}>
        {[-1, 1].map((s) => (
          <g key={s} transform={`scale(1 ${s})`}>
            <path d="M-112 190L-98 620H98L112 190Z" fill={strap.color} />
            <path d="M-112 190L-98 620H98L112 190Z" fill={`url(#${id}s)`} />
            {stitches(262, 620, 98, 86)}
            <path d="M-97 262H97" stroke={strap.stitch} strokeWidth="2.2" strokeDasharray="9 6" strokeLinecap="round" />
          </g>
        ))}
        {/* lugs */}
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => (
          <path key={`${x}${y}`} transform={`scale(${x} ${y})`} d="M116 150C122 200 122 238 130 262C134 274 152 272 154 258C158 226 168 190 190 132Z" fill={`url(#${id}m)`} stroke="#6c7780" strokeWidth="0.8" />
        ))}
        {/* crown */}
        <rect x="230" y="-17" width="24" height="34" rx="4" fill={`url(#${id}m)`} stroke="#6c7780" strokeWidth="0.8" />
        {[-11, -5.5, 0, 5.5, 11].map((y) => <path key={y} d={`M232 ${y}H253`} stroke="#6c7780" strokeWidth="1.2" />)}
        <circle r="234" fill={`url(#${id}m)`} stroke="#6c7780" strokeWidth="0.8" />
      </g>
      <circle r="224" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1" />
      <circle r="216" fill={`url(#${id}b)`} />
      <circle r="205" fill="#2a3647" />
      <g>
        <Dial sun={sun} />
        <circle r="200" fill="none" stroke="#0a1226" strokeOpacity="0.28" strokeWidth="7" />
        <Hand minutes={minutes} />
        <circle r="203" fill={`url(#${id}g)`} />
      </g>
    </svg>
  )
}
