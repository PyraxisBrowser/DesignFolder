import type { Seed } from './data'
import { MONTHS } from './data'

/** Turns a set of months into runs, wrapping over the new year: [10,11,1,2] → "Oct–Feb". */
export const monthRuns = (months: number[]) => {
  const set = new Set(months)
  if (!set.size) return ''
  if (set.size === 12) return 'all year'
  const prev = (m: number) => (m === 1 ? 12 : m - 1)
  const next = (m: number) => (m === 12 ? 1 : m + 1)
  const starts = [...set].filter((m) => !set.has(prev(m))).sort((x, y) => x - y)
  return starts
    .map((s) => {
      let e = s
      while (set.has(next(e))) e = next(e)
      return s === e ? MONTHS[s - 1] : `${MONTHS[s - 1]}–${MONTHS[e - 1]}`
    })
    .join(', ')
}
const range = monthRuns

function hash(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

function Motif({ seed }: { seed: Seed }) {
  const [a, b] = seed.art
  const cx = 100
  const cy = 156
  switch (seed.motif) {
    case 'tomato':
      return (
        <g>
          <ellipse cx={cx} cy={cy + 6} rx={52} ry={46} fill={a} />
          <ellipse cx={cx - 18} cy={cy - 8} rx={12} ry={7} fill="#fff" opacity={0.18} transform={`rotate(-30 ${cx - 18} ${cy - 8})`} />
          {[0, 72, 144, 216, 288].map((r) => (
            <path key={r} d={`M${cx} ${cy - 38} q 8 -14 22 -12 q -10 6 -22 12z`} fill={b} transform={`rotate(${r} ${cx} ${cy - 38})`} />
          ))}
          <rect x={cx - 2} y={cy - 58} width={4} height={16} rx={2} fill={b} />
        </g>
      )
    case 'rings':
      return (
        <g>
          {[54, 45, 36, 27, 18, 9].map((r, i) => (
            <circle key={r} cx={cx} cy={cy} r={r} fill={i % 2 ? b : a} />
          ))}
        </g>
      )
    case 'pod':
      return (
        <g>
          <path d={`M${cx - 58} ${cy + 30} C ${cx - 30} ${cy - 10}, ${cx + 20} ${cy - 40}, ${cx + 58} ${cy - 44} C ${cx + 30} ${cy - 20}, ${cx - 10} ${cy + 30}, ${cx - 58} ${cy + 30}z`} fill={a} />
          {[-34, -14, 6, 26].map((dx, i) => (
            <ellipse key={dx} cx={cx + dx} cy={cy + 14 - i * 15} rx={8} ry={6} fill="#fff" opacity={0.16} />
          ))}
          <g transform={`translate(${cx + 30} ${cy + 26})`}>
            {[0, 120, 240].map((r) => (
              <ellipse key={r} cx={0} cy={-10} rx={7} ry={11} fill={b} transform={`rotate(${r})`} />
            ))}
            <circle r={4} fill="#fff" opacity={0.8} />
          </g>
        </g>
      )
    case 'vine':
      return (
        <g>
          <path d={`M${cx - 60} ${cy + 10} C ${cx - 30} ${cy - 30}, ${cx + 30} ${cy - 30}, ${cx + 60} ${cy + 10} C ${cx + 30} ${cy + 34}, ${cx - 30} ${cy + 34}, ${cx - 60} ${cy + 10}z`} fill={a} />
          <path d={`M${cx - 50} ${cy + 8} C ${cx - 25} ${cy - 14}, ${cx + 25} ${cy - 14}, ${cx + 50} ${cy + 8} C ${cx + 25} ${cy + 20}, ${cx - 25} ${cy + 20}, ${cx - 50} ${cy + 8}z`} fill={b} />
          {[-32, -16, 0, 16, 32].map((dx) => (
            <circle key={dx} cx={cx + dx} cy={cy + 6} r={7.5} fill={a} />
          ))}
          <path d={`M${cx + 54} ${cy - 2} c 10 -20 -8 -34 -18 -24 c -8 8 4 16 10 8`} fill="none" stroke={a} strokeWidth={3} strokeLinecap="round" />
        </g>
      )
    case 'root':
      return (
        <g>
          {[-22, -8, 6, 20].map((dx, i) => (
            <path key={dx} d={`M${cx} ${cy - 22} q ${dx * 0.8} -16 ${dx * 1.3} -30`} stroke={b} strokeWidth={6.5 - i * 0.5} fill="none" strokeLinecap="round" />
          ))}
          <circle cx={cx} cy={cy + 12} r={40} fill={a} />
          {[-14, 0, 14, 26].map((dy) => (
            <path key={dy} d={`M${cx - 30} ${cy + 12 + dy} q 6 3 12 0`} stroke="#fff" strokeOpacity={0.35} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          ))}
          <path d={`M${cx} ${cy + 52} q 2 10 -2 16`} stroke={a} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      )
    case 'squash':
      return (
        <g>
          <path d={`M${cx} ${cy - 44} C ${cx + 26} ${cy - 44}, ${cx + 58} ${cy + 10}, ${cx + 46} ${cy + 36} C ${cx + 34} ${cy + 58}, ${cx - 34} ${cy + 58}, ${cx - 46} ${cy + 36} C ${cx - 58} ${cy + 10}, ${cx - 26} ${cy - 44}, ${cx} ${cy - 44}z`} fill={a} />
          {[-22, 0, 22].map((dx) => (
            <path key={dx} d={`M${cx + dx * 0.3} ${cy - 40} Q ${cx + dx * 1.6} ${cy + 10} ${cx + dx} ${cy + 50}`} stroke="#000" strokeOpacity={0.14} strokeWidth={3} fill="none" />
          ))}
          <path d={`M${cx - 4} ${cy - 42} q 2 -16 12 -20`} stroke={b} strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
      )
    case 'chilli':
      return (
        <g>
          {[
            [-22, -8, -12],
            [20, 4, 14],
          ].map(([dx, dy, rot]) => (
            <g key={dx} transform={`translate(${cx + dx} ${cy + dy}) rotate(${rot})`}>
              <path d="M -14 -34 C -18 0, -8 30, 2 52 C 10 30, 18 0, 14 -34 Z" fill={a} />
              <path d="M -8 -30 C -10 -6, -6 16, -2 30" stroke="#fff" strokeOpacity={0.3} strokeWidth={3} fill="none" strokeLinecap="round" />
              <path d="M -16 -36 q 16 -8 32 0" stroke={b} strokeWidth={7} fill="none" strokeLinecap="round" />
              <path d="M 0 -40 q 2 -10 10 -14" stroke={b} strokeWidth={4} fill="none" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )
    case 'leaf': {
      const n = 7 + (hash(seed.slug) % 3)
      return (
        <g>
          {Array.from({ length: n }, (_, i) => (
            <ellipse key={i} cx={cx} cy={cy - 28} rx={17} ry={32} fill={i % 2 ? b : a} transform={`rotate(${(360 / n) * i} ${cx} ${cy})`} />
          ))}
          <circle cx={cx} cy={cy} r={12} fill={a} />
        </g>
      )
    }
    case 'flower': {
      const n = 5 + (hash(seed.slug) % 4) * 2
      return (
        <g>
          <path d={`M${cx} ${cy + 20} q -4 30 6 46`} stroke={seed.art[1] === '#4f7a3a' ? b : '#4f7a2c'} strokeWidth={4} fill="none" strokeLinecap="round" />
          {Array.from({ length: n }, (_, i) => (
            <ellipse key={i} cx={cx} cy={cy - 26} rx={11} ry={26} fill={a} stroke="#000" strokeOpacity={0.08} transform={`rotate(${(360 / n) * i} ${cx} ${cy})`} />
          ))}
          <circle cx={cx} cy={cy} r={13} fill={b} />
        </g>
      )
    }
  }
}

export default function Packet({ seed, className, title }: { seed: Seed; className?: string; title?: boolean }) {
  const sow = range([...seed.sowIndoors, ...seed.sowOutdoors].sort((x, y) => x - y))
  const id = `pk-${seed.slug}`
  return (
    <svg
      viewBox="0 0 200 280"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title ? `${seed.crop} ${seed.variety} seed packet` : undefined}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={id}>
          <rect x="0" y="0" width="200" height="280" rx="3" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="200" height="280" fill={seed.ground} />
        <rect width="200" height="16" fill="#000" opacity={0.12} />
        <path d="M0 16 h200" stroke="#000" strokeOpacity={0.18} strokeDasharray="2 3" />
        <text x="16" y="40" fill={seed.ink} fontFamily="'Bricolage Grotesque Variable', sans-serif" fontSize="10" fontWeight="700" letterSpacing="1.2" style={{ fontStretch: '75%' }}>
          FURROW SEED CO.
        </text>
        <text x="184" y="40" textAnchor="end" fill={seed.ink} fontFamily="'Bricolage Grotesque Variable', sans-serif" fontSize="10" fontWeight="500" opacity={0.85}>
          {seed.category}
        </text>
        <text x="16" y="72" fill={seed.ink} fontFamily="'Young Serif', serif" fontSize={seed.crop.length > 11 ? 23 : 28}>
          {seed.crop}
        </text>
        <text x="16" y="92" fill={seed.ink} fontFamily="'Bricolage Grotesque Variable', sans-serif" fontSize="15" fontWeight="600" style={{ fontStretch: '80%' }}>
          ‘{seed.variety}’
        </text>
        <circle cx="100" cy="156" r="64" fill="#fff" opacity={0.16} />
        <Motif seed={seed} />
        <path d="M16 236 h168" stroke={seed.ink} strokeOpacity={0.4} />
        <text x="16" y="256" fill={seed.ink} fontFamily="'Bricolage Grotesque Variable', sans-serif" fontSize="11" fontWeight="600">
          Sow {sow}
        </text>
        <text x="184" y="256" textAnchor="end" fill={seed.ink} fontFamily="'Bricolage Grotesque Variable', sans-serif" fontSize="11" opacity={0.85}>
          {sow.length > 14 ? '' : 'c. '}{seed.seeds} seeds
        </text>
      </g>
    </svg>
  )
}
