/** The night, in minutes after the 20:48 departure. */
export const START = 20 * 60 + 48
export const END = 644

export const timeAt = (t: number) => {
  const m = (START + Math.round(t)) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export type Stop = { t: number; place: string; title: string; text: string; station?: boolean }
export const STOPS: Stop[] = [
  { t: 0, place: 'Basel', station: true, title: 'The doors close', text: 'Your bag goes under the bed. There’s a hook for your coat and another for the one you bought in Basel.' },
  { t: 52, place: 'Lake Zug', title: 'Supper', text: 'Barley soup, bread, a pear tart. The trolley comes to you, so you can eat in your socks.' },
  { t: 108, place: 'Göschenen', station: true, title: 'Up into the mountains', text: 'The line climbs and the villages thin out. Your steward turns the seats into beds while you stand in the corridor and look.' },
  { t: 155, place: 'Gotthard tunnel', title: 'Nothing to see', text: 'Fifteen kilometres of mountain. Lights out is a good idea here, as the window has nothing to add.' },
  { t: 205, place: 'Lake Lugano', title: 'The other side', text: 'Palm trees, though you can’t see them. The lamps along the water are Lugano, then Italy.' },
  { t: 284, place: 'Milan', station: true, title: 'A long stop', text: 'Twenty-five minutes while the engine changes ends. Most people sleep through Milan. That’s the idea.' },
  { t: 420, place: 'The Po plain', title: 'Fog and poplars', text: 'Flat, quiet, straight. If you wake here, it’s probably because the train is so steady.' },
  { t: 540, place: 'Venice Mestre', station: true, title: 'First light', text: 'The lagoon turns grey, then pink. Some people get off. You have another two hours of pillow.' },
  { t: 596, place: 'Monfalcone', station: true, title: 'Coffee', text: 'A knock, a small strong coffee, a warm roll. The sea comes up on the right and stays there.' },
  { t: END, place: 'Trieste', station: true, title: 'Morning', text: 'Out of the door, across the square, straight to the water. It’s 07:32 and you have the whole day.' },
]

type RGB = [number, number, number]
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
export const css = (c: RGB, a = 1) => `rgb(${c.map(Math.round).join(' ')} / ${a})`
export const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as RGB

type Key = { t: number; top: RGB; mid: RGB; low: RGB; land: RGB; wall: RGB }
const key = (t: number, ...c: string[]): Key => {
  const [top, mid, low, land, wall] = c.map(rgb)
  return { t, top, mid, low, land, wall }
}
/** Sky from top to horizon, the land against it, and the cabin wall around the window. */
const SKY: Key[] = [
  key(0, '#3d5a94', '#c98a94', '#ffb676', '#4b5b4a', '#70283a'),
  key(50, '#26386b', '#7d5c86', '#e88a6a', '#2f3d45', '#5f2236'),
  key(95, '#141d42', '#2f356a', '#6b527d', '#1c2538', '#431a30'),
  key(140, '#0a1029', '#151f48', '#2b3a6b', '#101830', '#2b1428'),
  key(400, '#080d22', '#101a3c', '#1f2d55', '#0c1326', '#221225'),
  key(480, '#111b3e', '#2c3a66', '#586287', '#1a2440', '#2f162a'),
  key(530, '#33497e', '#8d86ab', '#e9a49a', '#3c4660', '#4a1e31'),
  key(575, '#5d86b8', '#e3b5b0', '#ffcf94', '#5c6570', '#6b2a38'),
  key(END, '#6fa9d4', '#cfe0e4', '#ffe3a8', '#6d7d72', '#8a3338'),
]
export function skyAt(t: number) {
  let i = 0
  while (i < SKY.length - 2 && t > SKY[i + 1].t) i++
  const a = SKY[i]
  const b = SKY[i + 1]
  const k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))
  return { top: mix(a.top, b.top, k), mid: mix(a.mid, b.mid, k), low: mix(a.low, b.low, k), land: mix(a.land, b.land, k), wall: mix(a.wall, b.wall, k) }
}

/** 0 to 1 and back: up between a and b, down between c and d. */
const span = (t: number, a: number, b: number, c: number, d: number) => {
  const s = (x: number) => x * x * (3 - 2 * x)
  const clamp = (x: number) => Math.min(1, Math.max(0, x))
  return s(clamp((t - a) / (b - a || 1))) * (1 - s(clamp((t - c) / (d - c || 1))))
}
/** How much of each kind of country is outside at a given moment. */
export const country = (t: number) => ({
  farm: Math.max(span(t, -2, -1, 85, 125), 0.35 * span(t, 330, 370, 500, 540)),
  alps: Math.max(span(t, 60, 125, 225, 285), 0.28 * span(t, 560, 590, 640, 700)),
  lake: Math.max(span(t, 34, 46, 66, 82), span(t, 186, 198, 222, 240)),
  tunnel: span(t, 145, 149, 166, 170),
  city: Math.max(span(t, 258, 276, 306, 326), 0.5 * span(t, 628, 640, 660, 700)),
  plain: span(t, 335, 380, 500, 528),
  sea: span(t, 518, 534, 800, 900),
  lagoon: span(t, 524, 538, 566, 586),
  night: span(t, 70, 130, 470, 535),
  sun: span(t, 590, 644, 800, 900),
})

export type CabinId = 'nest' | 'duo' | 'solo'
export const CABINS: { id: CabinId; name: string; beds: number; price: number; line: string; has: string[] }[] = [
  { id: 'nest', name: 'Nest', beds: 4, price: 79, line: 'A bed in a cabin for four. The cheapest way to wake up by the sea.', has: ['Bed with a curtain and a lamp', 'Washbasins at the end of the corridor', 'Coffee and a roll'] },
  { id: 'duo', name: 'Duo', beds: 2, price: 129, line: 'Two bunks, a door that locks, and a basin of your own.', has: ['Two full-length beds', 'Washbasin in the cabin', 'Supper, coffee and a roll'] },
  { id: 'solo', name: 'Solo', beds: 1, price: 239, line: 'One wide bed under the window, and a shower that works at 120 km/h.', has: ['Bed 110 cm wide', 'Shower and toilet', 'Supper with wine, breakfast in bed'] },
]
export const cabinById = (id: CabinId) => CABINS.find((c) => c.id === id)!

/** One carriage: compartments from the front, each with numbered beds. */
export const CARRIAGE: { cabin: CabinId; beds: number[] }[] = [
  { cabin: 'solo', beds: [1] }, { cabin: 'solo', beds: [2] }, { cabin: 'solo', beds: [3] },
  { cabin: 'duo', beds: [11, 12] }, { cabin: 'duo', beds: [13, 14] }, { cabin: 'duo', beds: [15, 16] }, { cabin: 'duo', beds: [17, 18] },
  { cabin: 'nest', beds: [21, 22, 23, 24] }, { cabin: 'nest', beds: [25, 26, 27, 28] }, { cabin: 'nest', beds: [31, 32, 33, 34] },
]
/** Sample availability: fixed for a given night, different from night to night. */
export function taken(dateKey: string, bed: number) {
  let h = bed * 7919
  for (const ch of dateKey) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % 100 < 38
}
