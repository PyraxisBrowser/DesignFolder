export type Lens = {
  id: string
  maker: string
  focal: number // mm
  aperture: number // f-number
  weight: number // g
  length: number // mm
  diameter: number // mm
  filter: number // mm
  minFocus: number // m
  day: number // GBP per day
  goodFor: string
  /** Each lens keeps its colour wherever it sits in the comparison. */
  color: string
}

export const LENSES: Lens[] = [
  { id: 'o24', maker: 'Orrin', focal: 24, aperture: 1.4, weight: 650, length: 97, diameter: 83, filter: 77, minFocus: 0.25, day: 28, goodFor: 'Interiors, night skies, big landscapes', color: '#ff8a3d' },
  { id: 'k28', maker: 'Kestrel', focal: 28, aperture: 2.8, weight: 170, length: 30, diameter: 64, filter: 49, minFocus: 0.3, day: 12, goodFor: 'Street and travel, when you want to carry nothing', color: '#ffd23f' },
  { id: 'o35', maker: 'Orrin', focal: 35, aperture: 1.4, weight: 520, length: 86, diameter: 78, filter: 67, minFocus: 0.28, day: 24, goodFor: 'Documentary and weddings', color: '#79adff' },
  { id: 'k50', maker: 'Kestrel', focal: 50, aperture: 1.8, weight: 160, length: 40, diameter: 68, filter: 49, minFocus: 0.35, day: 8, goodFor: 'A first prime, or a spare', color: '#ff9cc6' },
  { id: 'h50', maker: 'Halvard', focal: 50, aperture: 1.2, weight: 950, length: 108, diameter: 90, filter: 77, minFocus: 0.4, day: 32, goodFor: 'Low light and portraits with some context', color: '#bda4ff' },
  { id: 'h85', maker: 'Halvard', focal: 85, aperture: 1.4, weight: 790, length: 105, diameter: 85, filter: 77, minFocus: 0.8, day: 30, goodFor: 'Head-and-shoulders portraits', color: '#52d39a' },
]

export const lensName = (l: Lens) => `${l.maker} ${l.focal}mm f/${l.aperture}`

export type Sensor = 'ff' | 'apsc'
export const SENSORS: Record<Sensor, { label: string; width: number; coc: number }> = {
  ff: { label: 'Full frame', width: 36, coc: 0.03 },
  apsc: { label: 'APS-C', width: 23.6, coc: 0.02 },
}

/** The scene photos are framed as a 24mm lens sees on full frame. */
export const BASE_FOCAL_FF = 24

export const hfov = (l: Lens, s: Sensor) => (2 * Math.atan(SENSORS[s].width / (2 * l.focal)) * 180) / Math.PI

/** Fraction of the scene photo's width the lens sees (1 = whole photo). */
export const frameFraction = (l: Lens, s: Sensor) =>
  Math.tan((hfov(l, s) * Math.PI) / 360) / Math.tan(Math.atan(36 / (2 * BASE_FOCAL_FF)))

/** Depth of field at maximum aperture, subject distance in metres. */
export function depthOfField(l: Lens, s: Sensor, subjectM: number) {
  const f = l.focal
  const N = l.aperture
  const c = SENSORS[s].coc
  const d = subjectM * 1000
  const H = (f * f) / (N * c) + f
  const near = (d * (H - f)) / (H + d - 2 * f) / 1000
  const far = d >= H ? Infinity : (d * (H - f)) / (H - d) / 1000
  return { near, far, depth: far - near }
}

export const SCENES = [
  { id: 'street', label: 'Street', img: '/img/lens/670', alt: 'A busy city street with a red tram coming towards the camera', subject: 6 },
  { id: 'interior', label: 'Interior', img: '/img/lens/625', alt: 'A bright dining room with a table, white chairs and a window', subject: 3 },
  { id: 'landscape', label: 'Landscape', img: '/img/lens/482', alt: 'A mountain valley with a winding river and evening cloud', subject: 10 },
] as const
export type SceneId = (typeof SCENES)[number]['id']

export const gbp = (n: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n)

/** Light lost going from one f-number to another, in stops. Positive means darker. */
export const stops = (from: number, to: number) => 2 * Math.log2(to / from)

export const metres = (m: number) => (m === Infinity ? 'infinity' : m < 1 ? `${Math.round(m * 100)} cm` : `${Number(m.toFixed(2))} m`)
