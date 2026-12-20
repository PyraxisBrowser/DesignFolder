export type DanceId = 'breath' | 'undertow' | 'canon' | 'deadfall' | 'hold'

/** What a letter is being asked to do: width at its head, width at its foot, space above it, space below. */
export type Pose = [head: number, foot: number, above: number, below: number]
export type Dance = { pose: (i: number, n: number, t: number) => Pose; stiff: number; damp: number; still: number }

const wrap = (x: number) => ((x % 1) + 1) % 1
const ease = (x: number) => x * x * (3 - 2 * x)
const clamp = (x: number) => Math.min(1, Math.max(0, x))
/** Up by `a`, stays until `b`, back down by `c`. */
const count = (p: number, a: number, b: number, c: number) => (p < a ? ease(p / a) : p < b ? 1 : p < c ? 1 - ease((p - b) / (c - b)) : 0)

export const DANCES: Record<DanceId, Dance> = {
  breath: {
    pose: (i, _n, t) => {
      const s = Math.sin(t * 0.7 - i * 0.75)
      return [1 + 0.34 * s, 1 - 0.22 * s, 0, 0]
    },
    stiff: 90,
    damp: 11,
    still: 1.2,
  },
  // Heads go one way, feet go the other.
  undertow: {
    pose: (i, _n, t) => [1 + 0.86 * Math.sin(t * 1.15 - i * 0.95), 1 + 0.86 * Math.sin(-t * 1.15 - i * 0.95 + 1.4), 0, 0],
    stiff: 70,
    damp: 14,
    still: 2.4,
  },
  // One phrase, each letter starting a beat after the last.
  canon: {
    pose: (i, n, t) => {
      const up = count(wrap(t * 0.24 - (i / n) * 0.62), 0.14, 0.3, 0.46)
      return [0.8 + 1.5 * up, 0.8 + 1.5 * up, 0.58 * (1 - up), 0]
    },
    stiff: 120,
    damp: 15,
    still: 1.75,
  },
  // Everyone falls once. Whoever is down takes more floor.
  deadfall: {
    pose: (i, n, t) => {
      const order = (i * 3 + 1) % n
      const p = wrap(t * 0.17 - order / n)
      const down = p < 0.3 ? 1 : clamp(1 - (p - 0.3) / 0.3)
      return [0.9 + 1.5 * down, 0.9 + 1.9 * down, 0.76 * ease(down), 0]
    },
    stiff: 190,
    damp: 10,
    still: 1.1,
  },
  // One letter keeps the weight for as long as it can.
  hold: {
    pose: (i, n, t) => {
      const who = (Math.floor(t / 2.8) * 2 + 1) % n
      const me = i === who
      return [me ? 7.5 : 0.62, me ? 7.5 : 0.62, 0, 0]
    },
    stiff: 46,
    damp: 12,
    still: 0.5,
  },
}

/** Split a word over rows so letters stay tall rather than thin. Real spaces win over even splits. */
export function rowsFor(text: string, aspect: number): string[] {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (!clean) return ['']
  const words = clean.split(' ')
  let best = [clean]
  let score = Infinity
  for (let k = 1; k <= 4; k++) {
    let rows: string[]
    if (words.length > 1) {
      if (k > words.length) break
      rows = Array.from({ length: k }, () => '')
      let r = 0
      const goal = clean.length / k
      words.forEach((w, i) => {
        if (rows[r] && (rows[r].length + w.length / 2 > goal || words.length - i < k - r) && r < k - 1) r++
        rows[r] = rows[r] ? `${rows[r]} ${w}` : w
      })
      rows = rows.filter(Boolean)
    } else {
      if (k > Math.max(1, clean.length / 2)) break
      const chars = [...clean]
      const size = Math.ceil(chars.length / k)
      rows = Array.from({ length: k }, (_, i) => chars.slice(i * size, (i + 1) * size).join('')).filter(Boolean)
    }
    const widest = Math.max(...rows.map((r) => [...r].length))
    const s = Math.abs(Math.log((aspect / widest) * rows.length / 0.4)) + rows.length * 0.22
    if (s < score) {
      score = s
      best = rows
    }
  }
  return best
}
