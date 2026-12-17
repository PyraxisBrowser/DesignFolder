export type Day = 'Fri' | 'Sat' | 'Sun'

export type Station = {
  freq: number
  name: string
  show: string
  day: Day
  start: string // 24h "HH:MM"
  minutes: number
  color: string
  blurb: string
  tone: number // Hz, for the generated audio
}

export const MIN_F = 87.5
export const MAX_F = 108

export const STATIONS: Station[] = [
  { freq: 88.3, name: 'Canal FM', show: 'Dawn Chorus Exchange', day: 'Sat', start: '05:30', minutes: 90, color: '#8fd3c7', blurb: 'Microphones on six towpaths, mixed live as the birds start. No talking until seven.', tone: 196 },
  { freq: 90.7, name: 'Radio Ondes', show: 'Nightshift Requests', day: 'Fri', start: '23:00', minutes: 120, color: '#ff5a36', blurb: 'Bus drivers, bakers and nurses phone in a song for the end of their shift.', tone: 262 },
  { freq: 92.4, name: 'Low Tide', show: 'Shipping and Slow Songs', day: 'Sat', start: '01:00', minutes: 60, color: '#2b2be0', blurb: 'The sea areas read slowly, with a record between each one.', tone: 147 },
  { freq: 95.1, name: 'Kiosk', show: 'The Back Room', day: 'Sat', start: '22:00', minutes: 180, color: '#ffd23f', blurb: 'Three hours from a DJ booth the size of a phone box. Records only.', tone: 330 },
  { freq: 97.8, name: 'Hearth Radio', show: 'Kitchen Table', day: 'Sun', start: '11:00', minutes: 90, color: '#e86fb0', blurb: 'Four neighbours, one pot of soup, and whatever the street wants to talk about.', tone: 220 },
  { freq: 99.6, name: 'Tannoy', show: 'Platform Announcements', day: 'Fri', start: '19:30', minutes: 45, color: '#b6e35a', blurb: 'Sound art built from station announcements, slowed until they become music.', tone: 175 },
  { freq: 101.9, name: 'Signal Garden', show: 'Pirate Archives', day: 'Sat', start: '15:00', minutes: 120, color: '#5ec8ff', blurb: 'Tapes from the rooftop stations of the eighties, with the people who ran them.', tone: 294 },
  { freq: 104.2, name: 'Basement 104', show: 'Bass and Static', day: 'Sat', start: '23:30', minutes: 150, color: '#a678ff', blurb: 'Low-end music recorded through the building’s own pipes.', tone: 110 },
  { freq: 106.8, name: 'Hollow', show: 'Hymns for the Morning After', day: 'Sun', start: '09:00', minutes: 75, color: '#ff9d2e', blurb: 'Choirs, brass bands and one very patient organist.', tone: 247 },
]

export const DAYS: { id: Day; label: string }[] = [
  { id: 'Fri', label: 'Friday 21 May' },
  { id: 'Sat', label: 'Saturday 22 May' },
  { id: 'Sun', label: 'Sunday 23 May' },
]

export const endTime = (s: Station) => {
  const [h, m] = s.start.split(':').map(Number)
  const t = h * 60 + m + s.minutes
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

const minutesOf = (s: Station) => {
  const [h, m] = s.start.split(':').map(Number)
  return h * 60 + m
}

/** Shows overlap when they share a day and their times intersect. */
export const clashes = (a: Station, b: Station) => {
  if (a === b || a.day !== b.day) return false
  const a0 = minutesOf(a)
  const b0 = minutesOf(b)
  return a0 < b0 + b.minutes && b0 < a0 + a.minutes
}

export const byTime = (a: Station, b: Station) =>
  DAYS.findIndex((d) => d.id === a.day) - DAYS.findIndex((d) => d.id === b.day) || minutesOf(a) - minutesOf(b)

/** Perceived lightness, to pick black or white text on a station colour. */
export const isLight = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5
}
