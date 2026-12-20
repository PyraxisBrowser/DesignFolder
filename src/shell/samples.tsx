/**
 * The front page swatches. Each is a working scrap of its demo: `x` is the pointer's position
 * across the tile (0 to 1), or null when nobody's there.
 */
import { useMemo, type CSSProperties } from 'react'
import { useReducedMotion } from '../lib/hooks'
import Kinetic from '../demos/ballast/Kinetic'
import BikeDrawing from '../demos/dunnock/BikeDrawing'
import Book from '../demos/fenn/Book'
import { SPREADS } from '../demos/fenn/spreads'
import '../demos/fenn/fenn.css'
import Packet from '../demos/furrow/Packet'
import { seedBySlug } from '../demos/furrow/data'
import { END, css, skyAt, timeAt } from '../demos/moth/journey'
import WindowView from '../demos/moth/WindowView'
import { CITIES, clock, dayIndexIn, minutesNow, sunFor } from '../demos/noonmark/sun'
import Watch from '../demos/noonmark/Watch'
import { OPEN, SHUT, tideAt } from '../demos/slipway/yard'
import { photo, src } from '../demos/tove/data'
import { onDay, plus, SEASONS, seasonOn, weekday } from '../demos/weirlane/almanac'
import Building from '../demos/weirlane/Building'
import '../demos/weirlane/weirlane.css'

type Sample = (p: { x: number | null }) => React.JSX.Element

const Talus: Sample = ({ x }) => (
  <div className={`hf-talus ${x !== null && x > 0.5 ? 'is-b' : ''}`}>
    <img src="/img/talus-a.webp" alt="" width={900} height={656} />
    <img src="/img/talus-b.webp" alt="" width={900} height={656} />
  </div>
)

const Noonmark: Sample = ({ x }) => {
  const now = useMemo(() => new Date(), [])
  const city = CITIES[0]
  const m = x === null ? minutesNow(now, city.tz) : Math.round((x * 1439) / 5) * 5
  return (
    <>
      <Watch className="hf-watch" sun={sunFor(city, dayIndexIn(now, city.tz))} minutes={m} />
      <span className="hf-read">{clock(m)}</span>
    </>
  )
}

const Ballast: Sample = () => <Kinetic quiet text="Ballast" dance="breath" ink="#990018" still={useReducedMotion()} className="hf-ballast" />

const PACKETS = ['beetroot-chioggia', 'tomato-black-krim', 'nasturtium-empress-of-india'].map((s) => seedBySlug(s)!)
const Furrow: Sample = ({ x }) => (
  <div className="hf-furrow">
    {PACKETS.map((s, i) => (
      <div key={s.slug} style={{ ['--i' as string]: i - 1, ['--fan' as string]: x === null ? 1 : 1 + x * 0.9 }}>
        <Packet seed={s} />
      </div>
    ))}
  </div>
)

const Moth: Sample = ({ x }) => {
  const t = x === null ? 22 : x * END
  return (
    <div className="hf-moth" style={{ background: css(skyAt(t).wall) }}>
      <div><WindowView t={t} still={useReducedMotion()} /></div>
      <span className="hf-read">{timeAt(t)}</span>
    </div>
  )
}

const Dunnock: Sample = ({ x }) => {
  const h = x === null ? 172 : Math.round(150 + x * 50)
  return (
    <>
      <BikeDrawing className="hf-bike" height={h} inseam={h * 0.455} frame="#8c1d4f" ink="#3f0a24" extras={['guards', 'crate']} crank={-35 - (x ?? 0) * 200} />
      <span className="hf-read">{h} cm</span>
    </>
  )
}

const Glassroom: Sample = ({ x }) => {
  const mm = x === null ? 24 : Math.round(24 + x * 76)
  return (
    <>
      <div className={`hf-glass ${x === null ? '' : 'is-live'}`}>
        <img src="/img/lens/670-s.webp" alt="" style={{ transform: `scale(${mm / 24})` }} />
        <i style={{ inset: '15.7%', borderColor: '#79adff' }} />
        <i style={{ inset: '26%', borderColor: '#ff9cc6' }} />
        <i style={{ inset: '35.9%', borderColor: '#52d39a' }} />
      </div>
      <span className="hf-read">{mm} mm</span>
    </>
  )
}

const Lowband: Sample = ({ x }) => {
  const f = x === null ? 95.1 : 87.5 + x * 20.5
  return (
    <div className="hf-lowband">
      <span>{f.toFixed(1)}</span>
      <i style={{ backgroundPositionX: `50%, calc(50% - ${(f - 87.5) * 60}px), calc(50% - ${(f - 87.5) * 60}px)` }} />
    </div>
  )
}

/** Each picture hangs from its own horizon, so they all meet the same line. */
const HUNG = [['302', 0.9], ['14', 0.6], ['675', 0.84], ['728', 0.78], ['379', 0.92], ['483', 0.58]] as const
const Tove: Sample = ({ x }) => (
  <div className="hf-tove">
    <div style={{ transform: `translateX(${-(x ?? 0.2) * 20}%)` }}>
      {HUNG.map(([id, s]) => {
        const p = photo(id)
        return <img key={id} src={src(id, 's')} alt="" loading="lazy" style={{ height: `${s * 52}%`, aspectRatio: p.ratio, translate: `0 ${-p.h * 100}%` }} />
      })}
    </div>
  </div>
)

const NOTHING = () => {}
const Fenn: Sample = ({ x }) => {
  const pos = x === null ? 1 : 0.5 + x * 3.5
  return (
    <div className="fn hf-fenn" data-theme="light" inert style={{ background: SPREADS[Math.min(SPREADS.length, Math.max(1, Math.round(pos))) - 1].table }}>
      <Book pos={pos} mode="printed" onDrag={NOTHING} onDrop={NOTHING} />
    </div>
  )
}

/** One desk, and how the line behind it grows as the desk gets busier. */
const Vale: Sample = ({ x }) => {
  const busy = x === null ? 0.9 : 0.5 + x * 0.46
  const wait = (busy / (1 - busy)) * 1.5
  const line = Math.max(1, Math.round(busy ** 2 / (1 - busy)))
  return (
    <>
      <svg className="hf-vale" viewBox="0 0 300 190" preserveAspectRatio="xMidYMin meet">
        <path d="M18 20H52V58H18Z" fill="#2a1140" />
        {Array.from({ length: Math.min(24, line) }, (_, i) => {
          const row = Math.floor(i / 8)
          const col = row % 2 ? 7 - (i % 8) : i % 8
          return <circle key={i} cx={80 + col * 27} cy={39 + row * 36} r="11" fill={i === line - 1 ? '#ff6a13' : '#2a1140'} />
        })}
      </svg>
      <span className="hf-read">{Math.round(wait)} min wait</span>
    </>
  )
}

const WeirLane: Sample = ({ x }) => {
  const now = useMemo(() => new Date(), [])
  const ahead = x === null ? (onDay(now).length ? 0 : 1) : Math.min(6, Math.floor(x * 7))
  const day = plus(now, ahead)
  const s = SEASONS[seasonOn(now).id]
  return (
    <>
      <div className="wl hf-weir" data-theme="light" data-bright={s.on !== '#ffffff'} inert style={{ '--season': s.color, '--on-season': s.on, '--lead': s.lead } as CSSProperties}>
        <Building events={onDay(day)} room={null} onRoom={NOTHING} />
      </div>
      <span className="hf-read">{ahead ? weekday(day) : 'Today'}</span>
    </>
  )
}

const Slipway: Sample = ({ x }) => {
  const at = (k: number) => tideAt(0, OPEN - 60 + k * (SHUT - OPEN + 60))
  const y = (k: number) => 200 - at(k) * 24
  const k = Math.min(0.94, Math.max(0.06, x ?? 0.44))
  const FLOOR = 200 - 2.1 * 24
  const dry = y(k) > FLOOR
  const tilt = dry ? 13 : (Math.atan2(y(k + 0.02) - y(k - 0.02), 24) * 180) / Math.PI
  let d = 'M0 220V' + y(0)
  for (let i = 0; i <= 40; i++) d += `L${i * 15} ${y(i / 40).toFixed(1)}`
  return (
    <>
      <svg className="hf-slip" viewBox="0 0 600 220" preserveAspectRatio="xMidYMax slice">
        <path d={`${d}V220Z`} fill="#86c3e6" />
        <path d={`M0 220V${FLOOR}H600V220Z`} fill="#e6c478" />
        <path d={d.replace('M0 220V' + y(0), 'M0 ' + y(0))} fill="none" stroke="#17303d" strokeWidth="3" />
        <g transform={`translate(${k * 600} ${Math.min(y(k), FLOOR - 2)}) rotate(${tilt})`}>
          <path d="M-34 -9H38Q30 11 14 12H-22Q-33 8 -34 -9Z" fill="#17303d" />
          <path d="M2 -12V-60L30 -16ZM-3 -14V-54L-22 -16Z" fill="#b0117a" />
        </g>
      </svg>
      <span className="hf-read">{dry ? 'Dry. Come back later.' : `${at(k).toFixed(1)} m`}</span>
    </>
  )
}

export const SAMPLES: Record<string, Sample> = {
  talus: Talus,
  noonmark: Noonmark,
  ballast: Ballast,
  furrow: Furrow,
  moth: Moth,
  dunnock: Dunnock,
  glassroom: Glassroom,
  lowband: Lowband,
  tove: Tove,
  slipway: Slipway,
  fenn: Fenn,
  vale: Vale,
  weirlane: WeirLane,
}
