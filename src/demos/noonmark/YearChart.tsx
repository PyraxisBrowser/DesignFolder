import { useMemo, useRef } from 'react'
import { clock, dayName, duration, sunFor, type City } from './sun'

const W = 1095 // three units a day
const H = 480 // three minutes a unit

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]

/** Daylight for every day of the year, midnight to midnight. Doubles as the date picker. */
export default function YearChart({ city, day, onDay }: { city: City; day: number; onDay: (d: number) => void }) {
  const ref = useRef<SVGSVGElement>(null)
  const { light, dusk, noon } = useMemo(() => {
    const bar = (half: 'day' | 'twilight') => {
      let d = ''
      for (let i = 0; i < 365; i++) {
        const s = sunFor(city, i)
        if (s[half] <= 0) continue
        const a = s.noon - s[half]
        const b = s.noon + s[half]
        const col = (from: number, to: number) => {
          d += `M${i * 3} ${(from / 3).toFixed(1)}V${(to / 3).toFixed(1)}h3.2V${(from / 3).toFixed(1)}z`
        }
        // clock time can carry daylight past midnight
        col(Math.max(0, a), Math.min(1440, b))
        if (b > 1440) col(0, b - 1440)
        if (a < 0) col(1440 + a, 1440)
      }
      return d
    }
    let n = ''
    for (let i = 0; i < 365; i++) n += `${i ? 'L' : 'M'}${i * 3 + 1.5} ${(sunFor(city, i).noon / 3).toFixed(2)}`
    return { light: bar('day'), dusk: bar('twilight'), noon: n }
  }, [city])
  const s = sunFor(city, day)

  const pick = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    onDay(Math.min(364, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * 365 - 0.5))))
  }
  return (
    <div className="nm-year">
      <div className="nm-year-plot">
        <div className="nm-hours" aria-hidden="true">
          {[0, 6, 12, 18, 24].map((h) => <span key={h} style={{ top: `${(h / 24) * 100}%` }}>{h}</span>)}
        </div>
        <svg
          ref={ref}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            pick(e)
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && pick(e)}
        >
          <rect width={W} height={H} fill="#1d2d4e" />
          <path d={dusk} fill="#7e98bd" />
          <path d={light} fill="#f4f2e2" />
          {STARTS.slice(1).map((d) => <path key={d} d={`M${d * 3} 0V${H}`} stroke="#16233d" strokeOpacity="0.18" vectorEffect="non-scaling-stroke" />)}
          <path d={noon} fill="none" stroke="#b3261e" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d={`M${day * 3 + 1.5} 0V${H}`} stroke="#b3261e" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="nm-year-flag" style={{ left: `${((day + 0.5) / 365) * 100}%` }} aria-hidden="true">
          <i data-edge={day < 40 ? 'start' : day > 325 ? 'end' : undefined}>{dayName(day)}</i>
        </span>
      </div>
      <div className="nm-months" aria-hidden="true">
        {MONTHS.map((m, i) => (
          <span key={m} style={{ left: `${(STARTS[i] / 365) * 100}%` }}>
            {m.slice(0, 1)}<b>{m.slice(1, 3)}</b>
          </span>
        ))}
      </div>
      <input
        type="range"
        className="nm-range"
        aria-label="Day of the year"
        min={0}
        max={364}
        value={day}
        onChange={(e) => onDay(Number(e.target.value))}
        aria-valuetext={`${dayName(day)}, ${duration(s.day * 2)} of daylight, sun highest at ${clock(s.noon)}`}
      />
    </div>
  )
}
