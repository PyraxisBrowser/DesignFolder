/** Sun position after the NOAA solar calculator equations. Good to about a minute. */
const RAD = Math.PI / 180

export type City = { id: string; name: string; lat: number; lon: number; tz: string }
export const CITIES: City[] = [
  { id: 'tromso', name: 'Tromsø', lat: 69.65, lon: 18.96, tz: 'Europe/Oslo' },
  { id: 'reykjavik', name: 'Reykjavík', lat: 64.15, lon: -21.94, tz: 'Atlantic/Reykjavik' },
  { id: 'edinburgh', name: 'Edinburgh', lat: 55.95, lon: -3.19, tz: 'Europe/London' },
  { id: 'berlin', name: 'Berlin', lat: 52.52, lon: 13.4, tz: 'Europe/Berlin' },
  { id: 'new-york', name: 'New York', lat: 40.71, lon: -74.01, tz: 'America/New_York' },
  { id: 'lisbon', name: 'Lisbon', lat: 38.72, lon: -9.14, tz: 'Europe/Lisbon' },
  { id: 'tokyo', name: 'Tokyo', lat: 35.68, lon: 139.69, tz: 'Asia/Tokyo' },
  { id: 'mumbai', name: 'Mumbai', lat: 19.08, lon: 72.88, tz: 'Asia/Kolkata' },
  { id: 'singapore', name: 'Singapore', lat: 1.35, lon: 103.82, tz: 'Asia/Singapore' },
  { id: 'nairobi', name: 'Nairobi', lat: -1.29, lon: 36.82, tz: 'Africa/Nairobi' },
  { id: 'sydney', name: 'Sydney', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney' },
  { id: 'ushuaia', name: 'Ushuaia', lat: -54.8, lon: -68.3, tz: 'America/Argentina/Ushuaia' },
]

const formats = new Map<string, Intl.DateTimeFormat>()
function parts(date: Date, tz: string) {
  let f = formats.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    formats.set(tz, f)
  }
  const o: Record<string, number> = {}
  for (const p of f.formatToParts(date)) if (p.type !== 'literal') o[p.type] = Number(p.value)
  return o
}
/** Minutes ahead of UTC in a zone at a moment. */
export function tzOffset(date: Date, tz: string) {
  const p = parts(date, tz)
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(date.getTime() / 1000) * 1000) / 60000)
}
/** Minutes since local midnight in a zone. */
export function minutesNow(date: Date, tz: string) {
  const p = parts(date, tz)
  return p.hour * 60 + p.minute + p.second / 60
}
export function dayIndexIn(date: Date, tz: string) {
  const p = parts(date, tz)
  return Math.min(364, Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 1)) / 86400000))
}

/** Equation of time (minutes) and declination (radians) for day 0 to 364. */
export function solar(day: number) {
  const g = ((2 * Math.PI) / 365) * day
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  return { eot, dec }
}

/** Half the time the sun spends above an altitude, in minutes. 0 = never, 720 = always. */
function halfArc(lat: number, dec: number, altitude: number) {
  const c = (Math.sin(altitude * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec))
  if (c >= 1) return 0
  if (c <= -1) return 720
  return (Math.acos(c) / RAD) * 4
}

export type SunDay = { noon: number; day: number; twilight: number; eot: number; dec: number }
/** Solar noon as minutes after local midnight, with half-lengths of daylight and of daylight plus civil twilight. */
export function sunFor(city: City, day: number, year = new Date().getFullYear()): SunDay {
  const { eot, dec } = solar(day)
  const offset = tzOffset(new Date(Date.UTC(year, 0, 1 + day, 12)), city.tz)
  return { noon: 720 - 4 * city.lon - eot + offset, day: halfArc(city.lat, dec, -0.833), twilight: halfArc(city.lat, dec, -6), eot, dec }
}

const wrap = (m: number) => ((m % 1440) + 1440) % 1440
export function clock(m: number) {
  const t = Math.round(wrap(m)) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
export function duration(m: number) {
  const t = Math.round(m)
  return `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')} min`
}
export const dateFor = (day: number, year = new Date().getFullYear()) => new Date(Date.UTC(year, 0, 1 + day))
export const dayName = (day: number) => dateFor(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
export const coords = (c: City) =>
  `${Math.abs(c.lat).toFixed(2)}° ${c.lat >= 0 ? 'N' : 'S'}, ${Math.abs(c.lon).toFixed(2)}° ${c.lon >= 0 ? 'E' : 'W'}`

const HOURS = ['midnight', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'noon', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'midnight']
/** The time the way you would say it, to the nearest five minutes. */
export function spoken(m: number) {
  const t = Math.round(wrap(m) / 5) * 5
  const past = t % 60 <= 30
  const h = Math.floor(t / 60) + (past ? 0 : 1)
  const mins = past ? t % 60 : 60 - (t % 60)
  const words: Record<number, string> = { 5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' }
  const name = HOURS[h]
  const part = h === 0 || h === 12 || h === 24 ? '' : h < 12 ? ' in the morning' : h < 18 ? ' in the afternoon' : h < 22 ? ' in the evening' : ' at night'
  return mins === 0 ? `${name}${part}` : `${words[mins]} ${past ? 'past' : 'to'} ${name}${part}`
}
