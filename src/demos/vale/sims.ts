/** Small discrete simulations. Time is in seconds. Every one uses a seeded stream, so reruns match. */
export const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const expo = (u: number, mean: number) => -Math.log(1 - u * 0.9999) * mean

// ------------------------------------------------------------------ the hall

export const DESKS = 4
export const SERVICE = 90
export type Person = { id: number; at: number; need: number; x: number; y: number; tx: number; ty: number; seen: number | null; gone: boolean; you: boolean }
type Served = { wait: number; overtaken: boolean }

export class Hall {
  lines: Person[][]
  desks: ({ p: Person; until: number } | null)[] = Array(DESKS).fill(null)
  leaving: Person[] = []
  served: Served[] = []
  private latest = -1
  constructor(readonly shared: boolean) {
    this.lines = Array.from({ length: shared ? 1 : DESKS }, () => [])
  }
  get waiting() {
    return this.lines.reduce((a, l) => a + l.length, 0)
  }
  join(p: Person) {
    if (this.shared) return void this.lines[0].push(p)
    // People pick the line that looks shortest, counting whoever is at the desk.
    let best = 0
    let len = Infinity
    this.lines.forEach((l, i) => {
      const n = l.length + (this.desks[i] ? 1 : 0)
      if (n < len) [best, len] = [i, n]
    })
    this.lines[best].push(p)
  }
  step(now: number) {
    for (let d = 0; d < DESKS; d++) {
      const busy = this.desks[d]
      if (busy && now >= busy.until) {
        busy.p.gone = true
        this.leaving.push(busy.p)
        this.desks[d] = null
      }
      if (this.desks[d]) continue
      const p = this.lines[this.shared ? 0 : d].shift()
      if (!p) continue
      p.seen = now
      this.served.push({ wait: now - p.at, overtaken: this.latest > p.at })
      if (this.served.length > 240) this.served.shift()
      this.latest = Math.max(this.latest, p.at)
      this.desks[d] = { p, until: now + p.need }
    }
  }
  stats() {
    const w = this.served.map((s) => s.wait).sort((a, b) => a - b)
    if (!w.length) return { mean: 0, worst: 0, overtaken: 0 }
    return { mean: w.reduce((a, b) => a + b, 0) / w.length, worst: w[w.length - 1], overtaken: this.served.filter((s) => s.overtaken).length / w.length }
  }
}

/** Two halls fed by the same stream of people. */
export class Halls {
  now = 0
  many = new Hall(false)
  one = new Hall(true)
  you: [Person, Person] | null = null
  last: [number, number] | null = null
  private next = 0
  private id = 0
  private roll = dice(4021)
  constructor(public load: number) {
    while (this.now < 3 * 3600) this.step()
    // Open on a busy moment, if one comes along in the next few hours.
    for (let i = 0; i < 20000 && this.one.waiting < 16; i++) this.step()
    for (const h of [this.many, this.one]) h.leaving = []
  }
  step() {
    this.now++
    while (this.next <= this.now) {
      // At full house people see the line from the door and go home.
      if (this.one.waiting < 96) {
        const base = { id: this.id++, at: this.now, need: 30 + expo(this.roll(), SERVICE - 30), x: 240, y: 470, tx: 240, ty: 470, seen: null, gone: false }
        const you = !this.you && this.now > 3 * 3600
        const pair: [Person, Person] = [{ ...base, you }, { ...base, you }]
        this.many.join(pair[0])
        this.one.join(pair[1])
        if (you) this.you = pair
      }
      this.next += expo(this.roll(), SERVICE / DESKS / this.load)
    }
    this.many.step(this.now)
    this.one.step(this.now)
    if (this.you && this.you[0].seen !== null && this.you[1].seen !== null) {
      this.last = [this.you[0].seen - this.you[0].at, this.you[1].seen - this.you[1].at]
      if (this.you[0].gone && this.you[1].gone) this.you = null
    }
  }
}

// ------------------------------------------------------------------ the bus route

export const STOPS = 12
const BUSES = 5
const HOP = 95
const JOIN = 1 / 30
export class Route {
  now = 0
  /** Place on the loop, in stops. */
  buses = Array.from({ length: BUSES }, (_, i) => ({ at: (i * STOPS) / BUSES, hold: 0, held: false, pace: 1 }))
  left = Array.from({ length: STOPS }, () => 0)
  gaps: number[] = []
  private roll = dice(99)
  constructor(readonly hold: boolean) {
    for (let s = 0; s < STOPS; s++) this.left[s] = -((s * 37) % 260)
  }
  waiting(s: number) {
    return Math.max(0, this.now - this.left[s]) * JOIN
  }
  step() {
    this.now++
    this.buses.forEach((b, i) => {
      if (b.hold > 0) {
        b.hold--
        const s = Math.round(b.at) % STOPS
        if (b.hold <= 0) this.left[s] = this.now
        return
      }
      const ahead = this.buses[(i + 1) % BUSES]
      const room = (ahead.at - b.at + STOPS) % STOPS
      const from = Math.floor(b.at + 1e-6)
      let to = b.at + (b.pace / HOP) * Math.min(1, Math.max(0, (room - 0.16) * 8))
      if (Math.floor(to + 1e-6) > from) {
        to = from + 1
        const s = to % STOPS
        const gap = this.now - this.left[s]
        this.gaps.push(gap)
        if (this.gaps.length > 400) this.gaps.shift()
        // Everyone who has arrived since the last bus has to get on, which is why late buses get later. A bus fills up at 25.
        let stay = 9 + Math.min(75, gap * JOIN * 3)
        const even = this.cycle() / BUSES
        b.held = this.hold && s % 3 === 0 && gap + stay < even
        if (b.held) stay = Math.min(240, even - gap)
        b.hold = Math.max(1, Math.round(stay))
        b.pace = 0.8 + this.roll() * 0.4
        this.left[s] = this.now
      }
      b.at = to >= STOPS ? to - STOPS : to
    })
  }
  private cycle() {
    return STOPS * (HOP * 1.04 + 9) + STOPS * 36 + 60
  }
  /** Average wait for someone turning up at any moment, and the longest anyone could have waited. */
  stats() {
    const sum = this.gaps.reduce((a, g) => a + g, 0) || 1
    return { wait: this.gaps.reduce((a, g) => a + g * g, 0) / (2 * sum), worst: Math.max(0, ...this.gaps) }
  }
}

// ------------------------------------------------------------------ the lifts

export const FLOORS = 12
const LIFTS = 3
const ROOM = 10
type Rider = { at: number; to: number }
type Lift = { y: number; go: number[]; riders: Rider[]; wait: number; home: boolean; zone: number }
export class Lobby {
  now = 0
  queue: Rider[] = []
  lifts: Lift[] = Array.from({ length: LIFTS }, (_, i) => ({ y: i * 2, go: [], riders: [], wait: 0, home: true, zone: i }))
  done: number[] = []
  private next = 0
  private turn = 0
  private roll = dice(771)
  constructor(readonly grouped: boolean) {}
  step() {
    this.now++
    while (this.next <= this.now) {
      if (this.queue.length < 90) this.queue.push({ at: this.now, to: 1 + Math.floor(this.roll() * FLOORS) })
      this.next += expo(this.roll(), 4.5)
    }
    for (const l of this.lifts) {
      if (l.wait > 0) {
        l.wait--
        continue
      }
      const target = l.home ? 0 : l.go[0]
      if (Math.abs(l.y - target) > 0.01) {
        l.y += Math.sign(target - l.y) * Math.min(0.5, Math.abs(target - l.y))
        continue
      }
      l.y = target
      if (l.home) {
        if (!this.queue.length) continue
        // Grouped: each car takes a third of the building, and the sign in the lobby says which.
        const size = FLOORS / LIFTS
        const pick = (z: number) => this.queue.filter((r) => Math.floor((r.to - 1) / size) === z)
        let on = this.queue.slice(0, ROOM)
        if (this.grouped) {
          const first = Math.floor((this.queue[0].to - 1) / size)
          l.zone = first
          on = pick(first).slice(0, ROOM)
        }
        this.queue = this.queue.filter((r) => !on.includes(r))
        l.riders = on
        l.go = [...new Set(on.map((r) => r.to))].sort((a, b) => a - b)
        l.home = false
        l.wait = 5 + on.length
        this.turn++
      } else {
        const off = l.riders.filter((r) => r.to === target)
        l.riders = l.riders.filter((r) => r.to !== target)
        for (const r of off) this.done.push(this.now - r.at)
        if (this.done.length > 500) this.done.splice(0, this.done.length - 500)
        l.go.shift()
        l.wait = 7 + off.length
        if (!l.go.length) l.home = true
      }
    }
  }
  stats() {
    const d = [...this.done].sort((a, b) => a - b)
    return { mean: d.reduce((a, b) => a + b, 0) / (d.length || 1), worst: d[Math.floor(d.length * 0.95)] ?? 0 }
  }
}

// ------------------------------------------------------------------ the clinic

export const PATIENTS = 18
export type Plan = { id: string; name: string; times: number[] }
const every = (gap: number, first = 1) => Array.from({ length: PATIENTS }, (_, i) => Math.max(0, i - first + 1) * gap)
export const PLANS: Plan[] = [
  { id: 'all', name: 'Everyone at nine', times: every(0) },
  { id: 'ten', name: 'One every 10 minutes', times: every(10) },
  { id: 'two', name: 'Two at nine, then every 11', times: every(11, 2) },
  { id: 'fourteen', name: 'One every 14 minutes', times: every(14) },
]
export type Visit = { due: number; from: number; to: number }
/** One morning with one nurse. Appointments average ten minutes but vary a lot, and never start early. */
export function morning(times: number[], seed: number): { visits: Visit[]; idle: number; end: number } {
  const roll = dice(seed)
  for (let i = 0; i < 5; i++) roll()
  let free = 0
  let idle = 0
  const visits = times.map((due) => {
    const from = Math.max(due, free)
    idle += from - free
    free = from + 4 + expo(roll(), 6)
    return { due, from, to: free }
  })
  return { visits, idle, end: free }
}
export function clinic(times: number[], runs = 600) {
  let wait = 0
  let idle = 0
  let end = 0
  for (let r = 1; r <= runs; r++) {
    const m = morning(times, r * 7919)
    wait += m.visits.reduce((a, v) => a + v.from - v.due, 0) / PATIENTS
    idle += m.idle
    end += m.end
  }
  return { wait: wait / runs, idle: idle / runs, end: end / runs }
}
