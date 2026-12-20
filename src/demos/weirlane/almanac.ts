/** Dates, the church year, and everything that happens in the building. Nothing here needs updating by hand. */

export const DAY = 86400000
export const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const same = (a: Date, b: Date) => midnight(a).getTime() === midnight(b).getTime()
const days = (a: Date, b: Date) => Math.round((midnight(b).getTime() - midnight(a).getTime()) / DAY)

export const longDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
export const weekday = (d: Date, w: 'long' | 'short' = 'long') => d.toLocaleDateString('en-GB', { weekday: w })
export const near = (d: Date, now: Date) => {
  const n = days(now, d)
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? `on ${weekday(d)}` : `on ${longDate(d)}`
}
/** 18:30 becomes 6.30pm, the way people say it. */
export const said = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  if (h === 12 && !m) return 'noon'
  return `${h % 12 || 12}${m ? `.${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`
}
export const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3)

// ------------------------------------------------------------------ the church year

/** Western Easter, by the anonymous Gregorian method. */
export function easter(y: number) {
  const a = y % 19
  const b = Math.floor(y / 100)
  const c = y % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1)
}
/** The fourth Sunday before Christmas Day. */
export function advent(y: number) {
  const eve = new Date(y, 11, 24)
  return plus(eve, -eve.getDay() - 21)
}

export type SeasonId = 'advent' | 'christmas' | 'ordinary' | 'lent' | 'holy' | 'easter' | 'pentecost'
export const SEASONS: Record<SeasonId, { name: string; color: string; on: string; lead: string; text: string }> = {
  advent: { name: 'Advent', color: '#5a348f', on: '#ffffff', lead: '#5a348f', text: 'Four weeks of getting ready. One more candle is lit each Sunday until Christmas.' },
  christmas: { name: 'Christmas', color: '#ffc93c', on: '#1b2940', lead: '#8a5a00', text: 'Not one day but twelve, and the church is at its brightest for all of them.' },
  ordinary: { name: 'Ordinary time', color: '#1d7a4c', on: '#ffffff', lead: '#1a6d44', text: 'The long green stretches between the festivals, when most of life happens.' },
  lent: { name: 'Lent', color: '#7a3b63', on: '#ffffff', lead: '#7a3b63', text: 'Forty plain days before Easter. No flowers, and soup on Wednesdays.' },
  holy: { name: 'Holy Week', color: '#b3261e', on: '#ffffff', lead: '#a8221a', text: 'The last week before Easter. There is something here every day.' },
  easter: { name: 'Easter', color: '#ffd95a', on: '#1b2940', lead: '#8a5a00', text: 'Fifty days of it, beginning with a bonfire in the garden.' },
  pentecost: { name: 'Pentecost', color: '#c8321d', on: '#ffffff', lead: '#b02a17', text: 'One red Sunday at the end of Easter, with a picnic if it’s dry.' },
}

export type Span = { id: SeasonId; from: Date; to: Date }
/** The church year that a date falls in, as a list of seasons in order. */
export function churchYear(now: Date): Span[] {
  const y = now >= advent(now.getFullYear()) ? now.getFullYear() : now.getFullYear() - 1
  const e = easter(y + 1)
  const start: [SeasonId, Date][] = [
    ['advent', advent(y)],
    ['christmas', new Date(y, 11, 25)],
    ['ordinary', new Date(y + 1, 0, 7)],
    ['lent', plus(e, -46)],
    ['holy', plus(e, -7)],
    ['easter', e],
    ['pentecost', plus(e, 49)],
    ['ordinary', plus(e, 50)],
  ]
  return start.map(([id, from], i) => ({ id, from, to: plus(start[i + 1]?.[1] ?? advent(y + 1), -1) }))
}
export const seasonOn = (d: Date) => churchYear(d).find((s) => midnight(d) >= s.from && midnight(d) <= s.to)!

// ------------------------------------------------------------------ the building and its week

export type RoomId = 'church' | 'chapel' | 'tower' | 'hall' | 'kitchen' | 'upper' | 'cellar' | 'garden'
export const ROOMS: Record<RoomId, { name: string; note: string }> = {
  church: { name: 'The church', note: 'Open for quiet from 9am to 4pm, every day. You don’t need a reason.' },
  chapel: { name: 'The side chapel', note: 'Small, warm, and nobody will talk to you in here unless you ask.' },
  tower: { name: 'The tower', note: 'Eight bells. Ringers will show you up on a Monday if you like stairs.' },
  hall: { name: 'The hall', note: 'Level floor, hearing loop, room for 120. The busiest room we have.' },
  kitchen: { name: 'The kitchen', note: 'Makes about ninety lunches on a Thursday.' },
  upper: { name: 'The upper room', note: 'Up one flight, or take the lift by the hall door.' },
  cellar: { name: 'The cellar', note: 'Where the pantry is packed. It’s dry now. It wasn’t always.' },
  garden: { name: 'The garden', note: 'Gate’s never locked. Help yourself to herbs.' },
}

export const TAGS = [
  { id: 'all', name: 'Everything' },
  { id: 'worship', name: 'Services' },
  { id: 'families', name: 'Children and young people' },
  { id: 'food', name: 'Food and help' },
  { id: 'company', name: 'Company' },
  { id: 'music', name: 'Music' },
] as const
export type Tag = (typeof TAGS)[number]['id']

export type Event = { id: string; title: string; start: string; end: string; room: RoomId; also?: RoomId; tags: Tag[]; text: string; heads: number }
type Weekly = Event & { day: number }
const WEEK: Weekly[] = [
  { id: 'early', day: 0, title: 'Early communion', start: '08:00', end: '08:35', room: 'chapel', tags: ['worship'], text: 'Said, not sung. Traditional words, about fifteen people, no sermon.', heads: 4 },
  { id: 'sunday', day: 0, title: 'Sunday service', start: '10:00', end: '11:10', room: 'church', also: 'hall', tags: ['worship', 'families'], text: 'The main one. Hymns, a short talk, communion, then coffee in the hall.', heads: 12 },
  { id: 'junior', day: 0, title: 'Junior church', start: '10:10', end: '11:10', room: 'upper', tags: ['families'], text: 'For ages 3 to 11, during the service. Parents can stay or go back down.', heads: 5 },
  { id: 'evening', day: 0, title: 'Evening service', start: '18:30', end: '19:15', room: 'church', tags: ['worship', 'music'], text: 'Candles, two readings and a lot of silence. Easy to slip into and out of.', heads: 6 },
  { id: 'toddlers', day: 1, title: 'Toddler group', start: '09:30', end: '11:30', room: 'hall', tags: ['families', 'company'], text: 'For under-fives and whoever’s looking after them. £1.50 a family, toast included.', heads: 8 },
  { id: 'bells', day: 1, title: 'Bell ringing practice', start: '19:30', end: '20:45', room: 'tower', tags: ['music'], text: 'Beginners welcome from age 10. It’s more counting than muscle.', heads: 4 },
  { id: 'midday', day: 2, title: 'Midday prayer', start: '12:30', end: '12:50', room: 'chapel', tags: ['worship'], text: 'Twenty minutes. People come on their lunch break.', heads: 3 },
  { id: 'homework', day: 2, title: 'Homework club', start: '15:45', end: '17:30', room: 'upper', tags: ['families'], text: 'Years 5 to 9. Wi-Fi, squash, and two retired teachers.', heads: 6 },
  { id: 'company', day: 3, title: 'Coffee and company', start: '10:00', end: '12:00', room: 'hall', tags: ['company'], text: 'No programme. Somebody always brings a jigsaw.', heads: 9 },
  { id: 'choir', day: 3, title: 'Choir', start: '19:30', end: '21:00', room: 'church', tags: ['music'], text: 'No audition. Come twice before you decide.', heads: 10 },
  { id: 'lunch', day: 4, title: 'Community lunch', start: '12:00', end: '13:45', room: 'hall', also: 'kitchen', tags: ['food', 'company'], text: 'Two courses for everyone. Pay what you like, or nothing.', heads: 12 },
  { id: 'recovery', day: 4, title: 'Recovery meeting', start: '19:30', end: '20:30', room: 'upper', tags: ['food'], text: 'An independent twelve-step group. Use the garden door if you’d rather not pass the office.', heads: 6 },
  { id: 'pantry', day: 5, title: 'Pantry', start: '10:00', end: '13:00', room: 'cellar', also: 'hall', tags: ['food'], text: 'A week’s shopping for anyone who’s short. No referral needed the first time.', heads: 5 },
  { id: 'youth', day: 5, title: 'Friday youth group', start: '18:30', end: '20:30', room: 'hall', tags: ['families'], text: 'School years 7 to 13. Table tennis, arguments, pizza.', heads: 8 },
  { id: 'gardeners', day: 6, title: 'Garden morning', start: '09:30', end: '11:30', room: 'garden', tags: ['company'], text: 'Digging, weeding and a flask. Tools and gloves provided.', heads: 4 },
]

type Special = Event & { date: Date; instead?: string[] }
function specials(y: number): Special[] {
  const e = easter(y)
  const a = advent(y)
  const harvest = plus(new Date(y, 8, 30), -new Date(y, 8, 30).getDay())
  return [
    { id: 'ash', date: plus(e, -46), title: 'Ash Wednesday', start: '19:30', end: '20:15', room: 'church', tags: ['worship'], text: 'A quiet service to begin Lent, with ashes for anyone who wants them.', heads: 7, instead: ['choir'] },
    { id: 'friday', date: plus(e, -2), title: 'Good Friday', start: '14:00', end: '15:00', room: 'church', tags: ['worship'], text: 'An hour at the cross. Music, readings and stillness.', heads: 9, instead: ['pantry', 'youth'] },
    { id: 'easter', date: e, title: 'Easter Day', start: '10:00', end: '11:15', room: 'church', also: 'hall', tags: ['worship', 'families', 'music'], text: 'Every bell, every candle, and an egg hunt in the garden afterwards.', heads: 14, instead: ['sunday'] },
    { id: 'pentecost', date: plus(e, 49), title: 'Pentecost picnic service', start: '10:00', end: '11:30', room: 'garden', tags: ['worship', 'families'], text: 'Outside if it’s dry. Wear something red.', heads: 9, instead: ['sunday'] },
    { id: 'harvest', date: harvest, title: 'Harvest', start: '10:00', end: '11:15', room: 'church', also: 'hall', tags: ['worship', 'food', 'families'], text: 'Bring tins for the pantry. Stay for soup.', heads: 13, instead: ['sunday'] },
    { id: 'carols-advent', date: a, title: 'Advent carols by candlelight', start: '18:30', end: '19:30', room: 'church', tags: ['worship', 'music'], text: 'Starts in the dark and ends with two hundred candles.', heads: 14, instead: ['evening'] },
    { id: 'carols', date: plus(a, 21), title: 'Carols by candlelight', start: '18:30', end: '19:30', room: 'church', also: 'hall', tags: ['worship', 'music', 'families'], text: 'Nine lessons and the carols you know. Mulled apple juice and mince pies after.', heads: 15, instead: ['evening'] },
    { id: 'crib', date: new Date(y, 11, 24), title: 'Crib service', start: '16:00', end: '16:40', room: 'church', tags: ['worship', 'families'], text: 'For small children. Come as a sheep, a star or yourself. It gets very full, so come early.', heads: 15 },
    { id: 'midnight', date: new Date(y, 11, 24), title: 'Midnight communion', start: '23:30', end: '23:59', room: 'church', tags: ['worship', 'music'], text: 'Christmas begins at midnight, in candlelight. Runs until about 12.20am.', heads: 12 },
    { id: 'xmas', date: new Date(y, 11, 25), title: 'Christmas Day', start: '10:00', end: '10:45', room: 'church', tags: ['worship', 'families'], text: 'Short and cheerful. Children can bring a present to show.', heads: 12, instead: ['early', 'sunday', 'junior', 'evening'] },
    { id: 'xmaslunch', date: new Date(y, 11, 25), title: 'Christmas lunch together', start: '12:30', end: '15:00', room: 'hall', also: 'kitchen', tags: ['food', 'company'], text: 'For anyone who’d rather not be on their own. Free, and we can fetch you. Ring by the 22nd.', heads: 12 },
  ]
}

/** Weekday groups rest between Christmas Eve and 2 January. */
const resting = (d: Date) => (d.getMonth() === 11 && d.getDate() >= 24) || (d.getMonth() === 0 && d.getDate() <= 2)

export type Booking = Event & { date: Date; special: boolean }
export function onDay(d: Date): Booking[] {
  const extra = specials(d.getFullYear()).filter((s) => same(s.date, d))
  const gone = extra.flatMap((s) => s.instead ?? [])
  const usual = WEEK.filter((w) => w.day === d.getDay() && !gone.includes(w.id) && (w.day === 0 || !resting(d)))
  return [...usual.map((w) => ({ ...w, date: midnight(d), special: false })), ...extra.map((s) => ({ ...s, date: midnight(d), special: true }))].sort((a, b) => toMin(a.start) - toMin(b.start))
}
export const coming = (from: Date, n: number) => Array.from({ length: n }, (_, i) => onDay(plus(from, i))).flat()
const at = (b: Booking, t: string) => new Date(b.date.getTime() + toMin(t) * 60000)
export const over = (b: Booking, now: Date) => at(b, b.end) <= now
export const running = (b: Booking, now: Date) => at(b, b.start) <= now && !over(b, now)
/** The next service that hasn’t started. */
export const nextService = (now: Date) => coming(now, 9).find((b) => b.tags.includes('worship') && at(b, b.start) > now)!

// ------------------------------------------------------------------ calendar files

const stamp = (d: Date, t: string) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${t.replace(':', '')}00`
const safe = (s: string) => s.replace(/([\\;,])/g, '\\$1')
/** Lines in a calendar file may not run past 75 bytes. */
const fold = (l: string) => l.match(/.{1,60}/gu)!.join('\r\n ')
export function ics(list: Booking[]) {
  const now = new Date()
  const made = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Weir Lane Church//Demo//EN', 'CALSCALE:GREGORIAN',
    ...list.flatMap((b) => [
      'BEGIN:VEVENT', `UID:${b.id}-${stamp(b.date, b.start)}@weirlane.example`, `DTSTAMP:${made}`,
      `DTSTART:${stamp(b.date, b.start)}`, `DTEND:${stamp(b.date, b.end)}`,
      `SUMMARY:${safe(`${b.title}, Weir Lane Church`)}`, `LOCATION:${safe(`${ROOMS[b.room].name}, Weir Lane, Aldermere`)}`, `DESCRIPTION:${safe(b.text)}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR', '',
  ].map((l) => (l ? fold(l) : l)).join('\r\n')
}
export function save(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
