/** Minutes after midnight for the working day, and the grid everything snaps to. */
export const OPEN = 7 * 60
export const SHUT = 18 * 60
export const STEP = 15
export const DAYS = 5

export type Task = 'lift' | 'launch' | 'wash'
export type Boat = { id: string; name: string; type: string; length: number; draft: number; tonnes: number; task: Task; minutes: number; note: string }
export const BOATS: Boat[] = [
  { id: 'halcyon', name: 'Halcyon', type: 'Sloop', length: 12.4, draft: 2.3, tonnes: 11, task: 'lift', minutes: 90, note: 'Keel bolts to check before she goes back in.' },
  { id: 'patience', name: 'Patience', type: 'Gaff cutter', length: 11.2, draft: 1.8, tonnes: 12.5, task: 'lift', minutes: 90, note: 'Bowsprit comes off first. Two people.' },
  { id: 'ingrid', name: 'Ingrid', type: 'Long-keel yacht', length: 10.6, draft: 1.7, tonnes: 8.9, task: 'launch', minutes: 75, note: 'New anodes fitted. Check the stern gland once afloat.' },
  { id: 'sally', name: 'Sally Ann', type: 'Crab boat', length: 9.4, draft: 1.1, tonnes: 7.5, task: 'launch', minutes: 60, note: 'Skipper would like to fish the evening tide.' },
  { id: 'peter', name: 'Blue Peter', type: 'Motor cruiser', length: 10.2, draft: 0.9, tonnes: 6.8, task: 'wash', minutes: 75, note: 'Antifoul booked for the day after.' },
  { id: 'moonraker', name: 'Moonraker', type: 'Trimaran', length: 8.8, draft: 0.5, tonnes: 2.4, task: 'wash', minutes: 60, note: 'Wide. Fold the floats before the bay.' },
  { id: 'curlew', name: 'Curlew', type: 'Folkboat', length: 7.6, draft: 1.2, tonnes: 2.2, task: 'lift', minutes: 60, note: 'Mast stays up.' },
  { id: 'otter', name: 'Otter', type: 'Workboat', length: 6.2, draft: 0.6, tonnes: 2.1, task: 'lift', minutes: 60, note: 'Harbour office boat. Quick turnaround if we can.' },
  { id: 'tern', name: 'Tern', type: 'Day boat', length: 5.5, draft: 0.4, tonnes: 0.8, task: 'launch', minutes: 45, note: 'Trailer is behind the sail loft.' },
]
export const boatById = (id: string) => BOATS.find((b) => b.id === id)!
export const TASK: Record<Task, string> = { lift: 'Lift out', launch: 'Launch', wash: 'Wash' }

export type RowId = 'hoist' | 'slip' | 'bay'
/** `floor` is how high the concrete sits above the zero of the tide gauge. */
export const ROWS: { id: RowId; name: string; limit: string; max: number; floor: number | null }[] = [
  { id: 'hoist', name: 'Hoist', limit: 'Up to 20 t', max: 20, floor: 1.3 },
  { id: 'slip', name: 'Slip', limit: 'Up to 5 t', max: 5, floor: 2 },
  { id: 'bay', name: 'Wash bay', limit: 'On land', max: 20, floor: null },
]
export const rowById = (id: RowId) => ROWS.find((r) => r.id === id)!
/** Water we want under every keel. */
const CLEAR = 0.3

/** Simplified tide: one clean wave, 50 minutes later and a little smaller each day. */
export const highWater = (day: number) => 10 * 60 + 40 + day * 50
const swing = (day: number) => 2.1 - day * 0.17
export const tideAt = (day: number, min: number) => 2.9 + swing(day) * Math.cos(((min - highWater(day)) / 745) * Math.PI * 2)
export const needs = (b: Boat, row: RowId) => {
  const f = rowById(row).floor
  return f === null ? null : f + b.draft + CLEAR
}

export type Slot = { day: number; row: RowId; start: number }
export type Plan = Record<string, Slot>
export const START: Plan = {
  patience: { day: 0, row: 'hoist', start: 9 * 60 + 15 },
  otter: { day: 0, row: 'slip', start: 11 * 60 },
  peter: { day: 0, row: 'bay', start: 8 * 60 + 30 },
  ingrid: { day: 1, row: 'hoist', start: 10 * 60 + 30 },
}
export const validPlan = (v: unknown): boolean =>
  !!v && typeof v === 'object' && Object.entries(v as Plan).every(([id, s]) => BOATS.some((b) => b.id === id) && ROWS.some((r) => r.id === s?.row) && s.day >= 0 && s.day < DAYS && s.start >= OPEN && s.start < SHUT)

export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`
export const metres = (n: number) => `${n.toFixed(1)} m`
export const lasts = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`)

/** Why a boat can't use this row at all, whatever the time. */
export function unfit(b: Boat, row: RowId): string | null {
  const r = rowById(row)
  if (b.task === 'wash' && row !== 'bay') return `${b.name} is in for a wash. Use the wash bay.`
  if (b.task !== 'wash' && row === 'bay') return `The wash bay can’t ${b.task} a boat. Use the hoist or the slip.`
  if (b.tonnes > r.max) return `${b.name} weighs ${b.tonnes} t. The ${r.name.toLowerCase()} takes ${r.max} t.`
  return null
}

/** The one rule of the board: null when the slot works, otherwise the reason it doesn't. */
export function problem(plan: Plan, id: string, s: Slot): string | null {
  const b = boatById(id)
  const bad = unfit(b, s.row)
  if (bad) return bad
  if (s.start < OPEN || s.start + b.minutes > SHUT) return `The yard works ${clock(OPEN)} to ${clock(SHUT)}.`
  for (const [other, o] of Object.entries(plan)) {
    if (other === id || o.day !== s.day || o.row !== s.row) continue
    const end = o.start + boatById(other).minutes
    if (s.start < end && o.start < s.start + b.minutes) return `${boatById(other).name} has the ${rowById(s.row).name.toLowerCase()} until ${clock(end)}.`
  }
  const need = needs(b, s.row)
  if (need !== null)
    for (let m = s.start; m <= s.start + b.minutes; m += STEP) {
      const tide = tideAt(s.day, m)
      if (tide < need) return `Not enough water. ${b.name} needs a ${metres(need)} tide and at ${clock(m)} it’s ${metres(tide)}.`
    }
  return null
}

/** Nearest workable start in a direction (or either way, within `reach`). */
export function seek(plan: Plan, id: string, s: Slot, dir: 1 | -1 | 0, reach = SHUT - OPEN): Slot | null {
  for (let d = dir === 0 ? 0 : STEP; d <= reach; d += STEP)
    for (const sign of dir === 0 ? [1, -1] : [dir]) {
      const at = { ...s, start: s.start + d * sign }
      if (!problem(plan, id, at)) return at
    }
  return null
}
export function firstOpening(plan: Plan, id: string, day: number): Slot | null {
  for (const r of [...ROWS].reverse()) {
    if (unfit(boatById(id), r.id)) continue
    const at = seek(plan, id, { day, row: r.id, start: OPEN - STEP }, 1)
    if (at) return at
  }
  return null
}
/** Stretches of the day when the whole job would fit. */
export function openings(plan: Plan, id: string, day: number, row: RowId) {
  const out: { from: number; to: number }[] = []
  for (let m = OPEN; m < SHUT; m += STEP) {
    if (problem(plan, id, { day, row, start: m })) continue
    const end = m + boatById(id).minutes
    const last = out[out.length - 1]
    if (last && m <= last.to) last.to = end
    else out.push({ from: m, to: end })
  }
  return out
}
