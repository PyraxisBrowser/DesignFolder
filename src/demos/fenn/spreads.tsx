import type { ReactElement } from 'react'
import type { Fold } from './fold'

/** One half of a piece, drawn flat. x runs out from the fold, y runs down to the glue line. */
export type Half = { o: string; ink: string; d?: ReactElement; glow?: ReactElement }
export type Piece = { name: string; fold: Fold; half: Half; left?: Half }
export type Spread = {
  id: string
  title: string
  client: string
  year: number
  text: string
  table: string
  ink: string
  paper: string
  pop: string
  left: ReactElement
  right: ReactElement
  pieces: Piece[]
}

// ------------------------------------------------------------------ drawing helpers

const n = (v: number) => +v.toFixed(1)
/** A steady random sequence, so the drawings never change. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/** A row of rolling crests. */
function waves(w: number, h: number, size: number, lift: number) {
  let p = `M0 ${h}V${lift}`
  for (let x = 0; x < w; x += size) p += `c${n(size * 0.3)} ${-lift * 0.9} ${n(size * 0.75)} ${-lift * 1.1} ${n(size * 0.82)} ${n(-lift * 0.1)}q${n(size * 0.02)} ${n(lift * 0.3)} ${n(size * 0.18)} ${n(lift * 0.1)}`
  return `${p}V${h}Z`
}
/** A long leaf from a point, at an angle clockwise from straight up. */
function leaf(x: number, y: number, angle: number, len: number, wide: number) {
  const r = (angle * Math.PI) / 180
  const [dx, dy] = [Math.sin(r), -Math.cos(r)]
  const tip = [x + dx * len, y + dy * len]
  const bow = (k: number) => [x + dx * len * 0.42 - dy * wide * k, y + dy * len * 0.42 + dx * wide * k]
  const [a, b] = [bow(1), bow(-1)]
  return `M${n(x)} ${n(y)}Q${n(a[0])} ${n(a[1])} ${n(tip[0])} ${n(tip[1])}Q${n(b[0])} ${n(b[1])} ${n(x)} ${n(y)}Z`
}
/** The right half of a flower, as one outline. */
function bloom(cy: number, R: number, petals: number, dip: number) {
  const pts: string[] = []
  for (let i = 0; i <= 90; i++) {
    const t = (i / 90) * Math.PI
    const r = R * (1 - dip + dip * Math.sqrt(Math.abs(Math.cos((petals * t) / 2))))
    pts.push(`${n(Math.sin(t) * r)} ${n(cy - Math.cos(t) * r)}`)
  }
  return pts
}
function windows(x0: number, y0: number, cols: number, rows: number, dx: number, dy: number, w: number, h: number, roll: () => number, lit = 0.5) {
  const on: string[] = []
  const off: string[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) (roll() < lit ? on : off).push(`M${n(x0 + c * dx)} ${n(y0 + r * dy)}h${w}v${h}h${-w}Z`)
  return { on: on.join(''), off: off.join('') }
}

// ------------------------------------------------------------------ the lighthouse

const towerAt = (y: number) => 34 + ((y - 84) * 8) / 130
const band = (a: number, b: number) => `M0 ${a}H${n(towerAt(a))}L${n(towerAt(b))} ${b}H0Z`

const sea: Spread = {
  id: 'low-water',
  title: 'Low Water',
  client: 'Picture book, Harrow & Sand',
  year: 2025,
  text: 'A lighthouse keeper who is frightened of the sea. The tower had to be the tallest thing I’ve ever put in a small book, so it folds down towards you with its feet in the surf.',
  table: '#0b8f8a',
  ink: '#ffffff',
  paper: '#bfeae2',
  pop: '#ff5a3c',
  left: <><path d="M0 230Q80 200 150 232T300 222V380H0Z" fill="#5cc7bf" /><path d="M0 300Q90 268 170 300T300 292V380H0Z" fill="#2aa7a0" /><circle cx="78" cy="78" r="5" fill="#fff" /><path d="M60 110q9-9 18 0q9-9 18 0M120 70q7-7 14 0q7-7 14 0" fill="none" stroke="#0b6f72" strokeWidth="3" /></>,
  right: <><path d="M0 222Q70 196 150 228T300 214V380H0Z" fill="#5cc7bf" /><path d="M0 292Q80 262 160 296T300 280V380H0Z" fill="#2aa7a0" /><path d="M210 96q8-8 16 0q8-8 16 0" fill="none" stroke="#0b6f72" strokeWidth="3" /></>,
  pieces: [
    {
      name: 'Beam',
      fold: { kind: 'v', y: 140, a: 79, s: 1, w: 208, h: 290 },
      half: {
        o: 'M0 290H24V104L206 130V6L24 50H0Z',
        ink: '#ffe27a',
        d: <path d="M0 290H24V104H0Z" fill="#8fd6cd" />,
        glow: <path d="M24 104L206 130V6L24 50Z" fill="#fff1a8" />,
      },
    },
    {
      name: 'Lighthouse',
      fold: { kind: 'v', y: 118, a: 66, s: 1, w: 120, h: 270 },
      half: {
        o: 'M0 270H118L106 248L88 244L74 228L54 226L42 214L34 84H44V74H29V42H34C30 24 14 18 4 16V4H0Z',
        ink: '#ffffff',
        d: (
          <>
            <path d={band(84, 112) + band(144, 176)} fill="#ff5a3c" />
            <path d="M0 42H34C30 24 14 18 4 16V4H0ZM0 74H44V84H0Z" fill="#14374a" />
            <path d="M0 42H29V74H0Z" fill="#ffd23e" />
            <path d="M9 42V74M19 42V74" stroke="#14374a" strokeWidth="2.5" />
            <path d="M15 122h10v14h-10ZM19 152h10v14h-10Z" fill="#14374a" />
            <path d="M0 214V190Q13 190 13 204V214Z" fill="#14374a" />
            <path d="M0 270H118L106 248L88 244L74 228L54 226L42 214H0Z" fill="#33475a" />
            <path d="M0 238L30 228L44 244L70 250L60 270H0Z" fill="#4d6377" />
          </>
        ),
        glow: <><path d="M0 44H28V72H0Z" fill="#fff6c9" /><path d="M15 122h10v14h-10ZM19 152h10v14h-10Z" fill="#ffd96a" /></>,
      },
    },
    {
      name: 'Far wave',
      fold: { kind: 'v', y: 60, a: 80, s: 1, w: 236, h: 74 },
      half: { o: waves(236, 74, 59, 26), ink: '#1fa39d', d: <path d={waves(236, 74, 59, 26)} transform="translate(0 20)" fill="#127f7d" /> },
    },
    {
      name: 'Near wave',
      fold: { kind: 'v', y: -12, a: 78, s: 1, w: 250, h: 62 },
      half: {
        o: `${waves(250, 62, 50, 22)}M118 24L112 4H176L166 26Z`,
        ink: '#0f7a80',
        d: <><path d="M112 4H176L166 26H118Z" fill="#ffd23e" /><path d="M112 4H176L174 9H114Z" fill="#ff5a3c" /><path d={waves(250, 62, 50, 22)} transform="translate(6 18)" fill="#0b5f68" /></>,
      },
      left: { o: waves(250, 62, 50, 22), ink: '#0f7a80', d: <path d={waves(250, 62, 50, 22)} transform="translate(6 18)" fill="#0b5f68" /> },
    },
    {
      name: 'Surf',
      fold: { kind: 'v', y: -120, a: 76, s: -1, w: 240, h: 44 },
      half: { o: waves(240, 44, 40, 16), ink: '#ffffff', d: <path d={waves(240, 44, 40, 16)} transform="translate(4 13)" fill="#7fd8cf" /> },
    },
  ],
}

// ------------------------------------------------------------------ the street

const roll = dice(77)
const skyR = windows(10, 22, 3, 14, 12, 16, 7, 10, roll, 0.45)
const skyR2 = windows(58, 92, 3, 10, 13, 16, 8, 10, roll, 0.45)
const skyR3 = windows(112, 48, 3, 12, 13, 17, 8, 11, roll, 0.4)
const skyL = windows(8, 76, 4, 11, 12, 16, 7, 10, roll, 0.45)
const skyL2 = windows(74, 32, 3, 14, 12, 16, 7, 10, roll, 0.45)
const skyL3 = windows(128, 118, 4, 8, 14, 17, 8, 11, roll, 0.45)
const corner = windows(16, 34, 3, 4, 34, 26, 19, 17, roll, 0.55)
const corner2 = windows(16, 34, 3, 4, 34, 26, 19, 17, roll, 0.55)
const facade = (w: { on: string; off: string }, wall: string): Half => ({
  o: 'M0 190H122V20H128V8H0Z',
  ink: wall,
  d: (
    <>
      <path d="M0 8H128V20H0Z" fill="#5a1234" />
      <path d={w.off} fill="#8c1f45" />
      <path d={w.on} fill="#ffe08a" />
      <path d="M0 142H122V190H0Z" fill="#5a1234" />
      <path d="M12 158H62V184H12ZM72 158H88V190H72Z" fill="#ffe08a" />
      <path d="M6 142H116L122 156H0Z" fill="#fff" />
      <path d="M18 142H30L27 156H14ZM42 142H54L53 156H40ZM66 142H78L79 156H66ZM90 142H102L105 156H92Z" fill="#ef2f5f" />
    </>
  ),
  glow: <><path d={w.on} fill="#ffd95e" /><path d="M12 158H62V184H12ZM72 158H88V190H72Z" fill="#ffe9a0" /></>,
})
const tree = (x: number, r: number, h: number) => `M${x - 3} ${h}V${h - r}a${r} ${r} 0 1 1 6 0V${h}Z`

const street: Spread = {
  id: 'nine-storeys',
  title: 'Nine Storeys',
  client: 'Property launch, Marl Estates',
  year: 2024,
  text: 'An invitation for a building that wasn’t built yet. The corner block is one sheet with one fold, and it had to survive being opened and shut by everyone in the room.',
  table: '#ff8fa8',
  ink: '#43092a',
  paper: '#ffd3dc',
  pop: '#ef2f5f',
  left: <><path d="M0 250H300V318H0Z" fill="#b9536f" /><path d="M14 284H52M78 284H116M142 284H180M206 284H244" stroke="#ffd3dc" strokeWidth="5" /><path d="M0 318H300V330H0Z" fill="#fff" /></>,
  right: <><path d="M0 250H300V318H0Z" fill="#b9536f" /><path d="M14 284H52M78 284H116M142 284H180M206 284H244" stroke="#ffd3dc" strokeWidth="5" /><path d="M0 318H300V330H0Z" fill="#fff" /></>,
  pieces: [
    {
      name: 'Skyline',
      fold: { kind: 'v', y: 134, a: 76, s: 1, w: 206, h: 270 },
      half: {
        o: 'M0 270H204V150H160V30H104V74H50V8H0Z',
        ink: '#c9547d',
        d: <><path d="M50 74H104V270H50Z" fill="#a83a68" /><path d="M160 150H204V270H160Z" fill="#a83a68" /><path d={skyR.off + skyR2.off + skyR3.off} fill="#7d1f4c" /><path d={skyR.on + skyR2.on + skyR3.on} fill="#ffe9ac" /></>,
        glow: <path d={skyR.on + skyR2.on + skyR3.on} fill="#ffe07a" />,
      },
      left: {
        o: 'M0 270H206V100H122V14H66V58H0Z',
        ink: '#c9547d',
        d: <><path d="M66 14H122V270H66Z" fill="#a83a68" /><path d={skyL.off + skyL2.off + skyL3.off} fill="#7d1f4c" /><path d={skyL.on + skyL2.on + skyL3.on} fill="#ffe9ac" /></>,
        glow: <path d={skyL.on + skyL2.on + skyL3.on} fill="#ffe07a" />,
      },
    },
    { name: 'Corner block', fold: { kind: 'v', y: 22, a: 47, s: 1, w: 130, h: 190 }, half: facade(corner, '#ef2f5f'), left: facade(corner2, '#ff6f86') },
    {
      name: 'Street trees',
      fold: { kind: 'v', y: -66, a: 80, s: 1, w: 250, h: 84 },
      half: {
        o: `M0 84V76H250V84Z${tree(58, 22, 80)}${tree(118, 27, 80)}${tree(214, 24, 80)}`,
        ink: '#127a63',
        d: <><path d="M52 60V84H64V60ZM112 56V84H124V56ZM208 58V84H220V58Z" fill="#43092a" opacity="0" /><circle cx="50" cy="38" r="6" fill="#37a487" /><circle cx="126" cy="28" r="8" fill="#37a487" /><circle cx="208" cy="36" r="7" fill="#37a487" /></>,
      },
    },
    {
      name: 'Market stall',
      fold: { kind: 'tent', y: -172, out: 62, w: 74, h: 84 },
      half: { o: 'M0 0H74V74L65 84L55 74L46 84L37 74L28 84L18 74L9 84L0 74Z', ink: '#ffffff', d: <path d="M0 0H9.2V84H0ZM18.5 0H27.7V84H18.5ZM37 0H46.2V84H37ZM55.5 0H64.7V84H55.5Z" fill="#2f55d4" /> },
    },
  ],
}

// ------------------------------------------------------------------ the hothouse

const big = bloom(104, 102, 9, 0.34)
const small = bloom(58, 54, 7, 0.36)
const side = (cx: number, cy: number, r: number, k = 6) => {
  let d = ''
  for (let i = 0; i < k; i++) d += leaf(cx, cy, (i * 360) / k + 12, r, r * 0.42)
  return d
}
const ribs = (cy: number, r0: number, r1: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i / (count - 1)) * Math.PI
    return `M${n(Math.sin(t) * r0)} ${n(cy - Math.cos(t) * r0)}L${n(Math.sin(t) * r1)} ${n(cy - Math.cos(t) * r1)}`
  }).join('')
const fronds = [leaf(0, 236, 12, 232, 62), leaf(0, 236, 40, 246, 66), leaf(0, 236, 68, 224, 58)]
const blooms = [side(112, 58, 44), side(196, 92, 36)]
const ferns = [leaf(14, 112, 12, 70, 22), leaf(44, 112, -14, 86, 24), leaf(72, 112, 18, 96, 26), leaf(108, 112, -6, 72, 24), leaf(136, 112, 24, 92, 24), leaf(168, 112, -14, 80, 24), leaf(200, 112, 8, 64, 20)]

const hothouse: Spread = {
  id: 'hothouse',
  title: 'The Hothouse Catalogue',
  client: 'Seed catalogue, Orrin Botanic',
  year: 2023,
  text: 'A catalogue people kept instead of recycling. Two flowers on separate folds open at different speeds, so it blooms as you turn the page.',
  table: '#0f7a43',
  ink: '#f3ffe6',
  paper: '#c9f0b8',
  pop: '#ff3d8b',
  left: <><path d={leaf(300, 70, -70, 250, 40) + leaf(300, 210, -104, 260, 42) + leaf(300, 350, -80, 240, 36)} fill="#93d97c" /></>,
  right: <><path d={leaf(0, 70, 70, 250, 40) + leaf(0, 210, 104, 260, 42) + leaf(0, 350, 80, 240, 36)} fill="#93d97c" /></>,
  pieces: [
    {
      name: 'Leaves',
      fold: { kind: 'v', y: 128, a: 72, s: 1, w: 222, h: 240 },
      half: { o: `M0 240V0H4L34 240Z${fronds.join('')}`, ink: '#128a3e', d: <><path d={fronds[1]} fill="#0b6b31" /><path d="M2 236L46 24M2 236L150 56M2 236L196 156" stroke="#7fd45e" strokeWidth="3" fill="none" /></> },
    },
    {
      name: 'Outer flower',
      fold: { kind: 'v', y: 62, a: 62, s: 1, w: 106, h: 232 },
      half: {
        o: `M0 232H16V${200}L${big.slice().reverse().join('L')}Z`,
        ink: '#ff3d8b',
        d: <><path d={ribs(104, 40, 92, 10)} stroke="#c8115f" strokeWidth="4" strokeLinecap="round" /><path d="M0 232H16V196H0Z" fill="#0b6b31" /></>,
      },
    },
    {
      name: 'Inner flower',
      fold: { kind: 'v', y: 22, a: 66, s: 1, w: 58, h: 146 },
      half: {
        o: `M0 146H14V112L${small.slice().reverse().join('L')}Z`,
        ink: '#ffb02e',
        d: <><path d={ribs(58, 22, 45, 8)} stroke="#ff6a1f" strokeWidth="4" strokeLinecap="round" /><circle cx="0" cy="58" r="18" fill="#7a1247" /><path d="M0 146H14V114H0Z" fill="#0b6b31" /></>,
        glow: <><circle cx="0" cy="58" r="18" fill="#ffe36a" /><path d={ribs(58, 23, 45, 8)} stroke="#ffd35a" strokeWidth="3" strokeLinecap="round" /></>,
      },
    },
    {
      name: 'Side blooms',
      fold: { kind: 'v', y: -24, a: 76, s: 1, w: 236, h: 140 },
      half: {
        o: `M0 140V126H100L107 60H117L114 126H190L192 92H200L202 126H236V140Z${blooms.join('')}`,
        ink: '#ff6a3d',
        d: <><path d="M0 126H236V140H0Z" fill="#0b6b31" /><path d="M100 126L107 96H117L114 126ZM190 126L192 120H200L202 126Z" fill="#0b6b31" /><path d={blooms[1]} fill="#c084ff" /><circle cx="112" cy="58" r="12" fill="#ffe36a" /><circle cx="196" cy="92" r="10" fill="#4b1a86" /></>,
        glow: <><circle cx="112" cy="58" r="12" fill="#fff08a" /><circle cx="196" cy="92" r="10" fill="#e7c8ff" /></>,
      },
    },
    {
      name: 'Ferns',
      fold: { kind: 'v', y: -86, a: 78, s: -1, w: 232, h: 116 },
      half: { o: `M0 116V106H232V116Z${ferns.join('')}`, ink: '#37b24d', d: <path d={ferns.filter((_, i) => i % 2).join('')} fill="#1f9140" /> },
    },
  ],
}

// ------------------------------------------------------------------ the owl

const scallops = (() => {
  let p = ''
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) p += `M${c * 20 + (r % 2) * 10 - 10} ${122 + r * 17}a10 10 0 0 0 20 0`
  return p
})()
const twigs = [leaf(70, 40, 24, 40, 9), leaf(118, 36, -20, 36, 9), leaf(166, 34, 34, 38, 9), leaf(206, 30, 4, 30, 8)]

const owl: Spread = {
  id: 'night-shift',
  title: 'Night Shift',
  client: 'Picture book, Harrow & Sand',
  year: 2026,
  text: 'Everyone who works while you’re asleep. The moon, the windows and the eyes are printed in ink that glows, so turn the lamp off.',
  table: '#4431b5',
  ink: '#ffffff',
  paper: '#b9b0f5',
  pop: '#ffc72e',
  left: <><path d="M0 300Q120 262 300 300V380H0Z" fill="#8274e3" /><path d="M60 70l4 10 10 4-10 4-4 10-4-10-10-4 10-4ZM170 130l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM230 50l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff" /></>,
  right: <><path d="M0 300Q150 262 300 290V380H0Z" fill="#8274e3" /><path d="M90 60l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM220 110l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#fff" /></>,
  pieces: [
    {
      name: 'Moon',
      fold: { kind: 'v', y: 140, a: 80, s: 1, w: 128, h: 286 },
      half: {
        o: 'M0 286H28V247A124 124 0 0 0 0 2Z',
        ink: '#ffe9a3',
        d: <><circle cx="54" cy="76" r="15" fill="#f3cf6b" /><circle cx="84" cy="140" r="10" fill="#f3cf6b" /><path d="M0 286H28V248H0Z" fill="#4431b5" /></>,
        glow: <><path d="M28 247A124 124 0 0 0 0 2V247Z" fill="#fff0b0" /><circle cx="54" cy="76" r="15" fill="#f7d983" /><circle cx="84" cy="140" r="10" fill="#f7d983" /></>,
      },
    },
    {
      name: 'Wings',
      fold: { kind: 'v', y: 74, a: 73, s: 1, w: 232, h: 196 },
      half: {
        o: 'M0 196H32V150L54 170L64 142L90 158L98 128L126 140L132 110L162 118L166 88L196 90L196 60L230 48C222 12 170 -2 110 16C68 28 30 52 0 62Z',
        ink: '#7a3b1e',
        d: <><path d="M0 62C30 52 68 28 110 16C170 -2 222 12 230 48C180 36 140 44 100 66C60 88 30 100 0 104Z" fill="#b4602c" /><path d="M54 170L70 104M90 158L104 88M126 140L138 74M162 118L172 62M196 90L204 54" stroke="#4d200e" strokeWidth="4" /></>,
      },
    },
    {
      name: 'Owl',
      fold: { kind: 'v', y: 24, a: 50, s: 1, w: 96, h: 222 },
      half: {
        o: 'M0 222H42C76 214 93 172 91 132C90 98 86 80 80 64L88 8L54 32C34 24 16 24 0 28Z',
        ink: '#c9722f',
        d: (
          <>
            <path d="M0 28C16 24 34 24 54 32L88 8L80 64C72 46 40 40 0 60Z" fill="#7a3b1e" />
            <circle cx="38" cy="74" r="32" fill="#ffe1b0" />
            <circle cx="36" cy="74" r="20" fill="#ffc72e" />
            <circle cx="34" cy="74" r="11" fill="#1d1147" />
            <circle cx="39" cy="69" r="3.5" fill="#fff" />
            <path d="M0 82L11 90Q8 108 0 118Z" fill="#1d1147" />
            <path d="M0 116H70Q78 190 40 222H0Z" fill="#ffe1b0" />
            <path d={scallops} fill="none" stroke="#c9722f" strokeWidth="4" />
          </>
        ),
        glow: <><circle cx="36" cy="74" r="20" fill="#ffe14d" /><circle cx="34" cy="74" r="11" fill="#1d1147" /><circle cx="39" cy="69" r="3.5" fill="#fff" /></>,
      },
    },
    {
      name: 'Branch',
      fold: { kind: 'v', y: -40, a: 78, s: 1, w: 238, h: 66 },
      half: {
        o: `M0 66H30V58C90 60 160 50 238 24L236 16C160 38 90 42 0 36Z${twigs.join('')}`,
        ink: '#2a1b6e',
        d: <><path d={twigs.join('')} fill="#37b28a" /><path d="M8 34q5-8 10 0v12q-5 6-10 0ZM22 34q5-8 10 0v12q-5 6-10 0Z" fill="#ffc72e" /></>,
      },
    },
    {
      name: 'Night cleaner',
      fold: { kind: 'v', y: -132, a: 60, s: -1, w: 70, h: 62 },
      half: {
        o: 'M0 62H66V56H40C46 40 40 26 26 20A11 11 0 1 0 8 14Q3 12 0 12Z',
        ink: '#9d93ee',
        d: <><circle cx="17" cy="11" r="6" fill="#ffb9c9" /><circle cx="11" cy="28" r="3.2" fill="#1d1147" /><path d="M0 36q5 0 5 4t-5 4Z" fill="#ff6f86" /><path d="M0 46H34Q38 54 34 62H0Z" fill="#fff" /><path d="M40 56H66" stroke="#1d1147" strokeWidth="3" /></>,
        glow: <circle cx="11" cy="28" r="3.2" fill="#fff3b5" />,
      },
    },
  ],
}

export const SPREADS: Spread[] = [sea, street, hothouse, owl]
export const COVER = { table: '#ffb300', ink: '#2a0f45', pop: '#e5214f' }
