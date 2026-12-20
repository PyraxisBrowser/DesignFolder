export type Photo = {
  id: string
  /** width / height */
  ratio: number
  /** Where the horizon sits in the frame: 0 is the top edge, 1 the bottom. Measured by eye. */
  h: number
  caption: string
  alt: string
  /** Hung size on the walk, as a share of the largest that fits. */
  s?: number
}

const p = (id: string, ratio: number, h: number, caption: string, alt: string, s?: number): Photo => ({ id, ratio, h, caption, alt, s })

const ALL: Photo[] = [
  // Haar
  p('279', 1.5, 0.45, 'Flat calm under a lid of fog, early March', 'A grey sea meeting a band of pale fog, with no clear horizon.', 1),
  p('467', 1.5, 0.555, 'The same water two hours later', 'Dark rippled water fading upward into white fog.', 0.62),
  p('302', 1.6, 0.555, 'A channel marker, the only fixed point for a mile', 'A single navigation post standing in still grey water.', 0.92),
  p('457', 1.773, 0.865, 'Boats waiting for the fog to lift', 'A line of small boats, faint shapes in thick white fog.', 0.8),
  p('194', 1.509, 0.73, 'Jetty end, mid-morning', 'Wooden decking ending in a rock and blue-grey fog.'),
  p('172', 1.509, 0.545, 'The old ferry jetty', 'A stone and timber jetty running out into grey water and mist.', 0.7),
  p('473', 1.5, 0.64, 'A neighbour watching the bank come in', 'A man standing on a dock with his back to the camera, fog rising off the water.', 1),
  p('472', 1.5, 0.53, 'Fog caught in the trees above the shore', 'A low band of fog crossing a dark forested slope.'),
  p('599', 1.5, 0.67, 'Fog lying on the water below the ridge', 'A mountain above a lake, with fog lying flat on the water.'),
  p('634', 1.5, 0.6, 'Spruce plantation as the fog burns off', 'Dark spruce trees softened by drifting mist.', 0.66),
  p('543', 1.5, 0.6, 'Inside the plantation', 'Tall trees in mist with a walker in a red jacket among them.'),
  p('465', 1.509, 0.6, 'A summit through the top of the bank', 'A dark rocky peak emerging from white cloud.'),
  p('731', 1.333, 0.6, 'A buzzard working the ridge in cloud', 'A ridge of rock and heather fading into cloud, a bird of prey in the distance.'),
  p('728', 0.75, 0.885, 'A cottage at the edge of the fog', 'A small white cottage and a few trees under a blank white sky.', 1),
  // Salt Line
  p('483', 1.777, 0.12, 'Sea stacks on a rising tide', 'Dark sea stacks and cliffs surrounded by white water.', 1),
  p('14', 1.5, 0.355, 'Afternoon, slack water', 'Rocky shoreline and calm pale sea.', 0.66),
  p('612', 1.777, 0.345, 'A swell after the storm', 'A wave exploding against a boulder.', 0.95),
  p('12', 1.5, 0.18, 'Low tide and a far island', 'Dark rocks in the foreground of a pale beach with an island beyond.', 0.85),
  p('658', 1.5, 0.66, 'The headland in shadow', 'A limestone headland above dark water.', 0.9),
  p('732', 1.5, 0.66, 'A flat grey day', 'Low rocks and a flat grey sea under an even sky.', 0.58),
  p('485', 1.506, 0.625, 'Chalk cliffs in haze', 'White cliffs fading into haze above a pebble beach.', 1),
  p('179', 1.5, 0.39, 'Surf in the cove', 'Waves rolling around a rock in a sheltered cove.', 0.72),
  p('603', 1.333, 0.475, 'Clear water under the cliff', 'Turquoise water beneath a rocky headland.', 0.84),
  p('675', 1.493, 0.335, 'Black sand, late light', 'A dark beach with low waves and light breaking through cloud.', 1),
  p('16', 1.5, 0.505, 'Driftwood and a blue day', 'Bleached driftwood on rocks beside a blue sea.', 0.6),
  // Rights of Way
  p('379', 1.506, 0.49, 'Valley road after rain', 'A wet road running straight through a bare valley under cloud.', 1),
  p('387', 1.5, 0.68, 'Farm track, ploughed field', 'A pale track curving across a brown field under a deep blue sky.', 0.8),
  p('563', 1.493, 0.5, 'Highway to the volcano', 'A straight road leading towards dark conical hills.', 0.62),
  p('688', 1.5, 0.6, 'Pass road in the clouds', 'A road winding into a green valley below low cloud.', 1),
  p('650', 1.5, 0.72, 'Bend in the forest road', 'A road curving between tall dark firs.', 0.74),
  p('767', 1.5, 0.555, 'The avenue', 'A straight road between rows of tall pine trunks.', 0.94),
]
const byId = new Map(ALL.map((x) => [x.id, x]))
export const photo = (id: string) => byId.get(id)!
const photos = (...ids: string[]) => ids.map(photo)

export const src = (id: string, size: 's' | 'l' = 'l') => `/img/folio/${id}${size === 's' ? '-s' : ''}.webp`

/** How a series is laid out on its own page. */
export type Plate =
  | { kind: 'full' | 'wide' | 'left' | 'right'; id: string }
  | { kind: 'pair'; ids: [string, string] }
  | { kind: 'words'; text: string }

export type Series = {
  slug: string
  title: string
  years: string
  /** Said on the line, as you walk past. */
  line: string
  text: string[]
  /** The picture its title stands on. Chosen for a dark, quiet sky. */
  lead: string
  photos: Photo[]
  plates: Plate[]
}

export const SERIES: Series[] = [
  {
    slug: 'haar',
    lead: '279',
    title: 'Haar',
    years: '2023 to 2024',
    line: 'I started with fog, because fog hides the line.',
    text: [
      'Haar is the word on this coast for the sea fog that comes in on warm spring days, when the air is warmer than the water. It can sit offshore all afternoon and arrive in ten minutes.',
      'I went out to photograph a horizon and it wasn’t there. So I kept going back, for fourteen months, to the same two miles of shore.',
    ],
    photos: photos('279', '467', '302', '457', '172', '473', '634', '728'),
    plates: [
      { kind: 'pair', ids: ['279', '467'] },
      { kind: 'words', text: 'Two hours apart, from the same spot. I hung them level so you can check.' },
      { kind: 'full', id: '302' },
      { kind: 'right', id: '457' },
      { kind: 'left', id: '172' },
      { kind: 'full', id: '473' },
      { kind: 'words', text: 'He didn’t turn round. We talked for an hour afterwards, about moorings.' },
      { kind: 'wide', id: '634' },
      { kind: 'right', id: '728' },
    ],
  },
  {
    slug: 'salt-line',
    lead: '16',
    title: 'Salt Line',
    years: '2021 to 2023',
    line: 'At the coast the line is water. It’s level even when nothing else is.',
    text: [
      'Every one of these was made standing on rock. The rock leans, the waves go everywhere, and behind it all there is one thing in the picture that’s perfectly flat.',
      'I use it the way a builder uses a spirit level.',
    ],
    photos: photos('483', '14', '612', '12', '658', '732', '485', '179', '603', '675', '16'),
    plates: [
      { kind: 'full', id: '483' },
      { kind: 'pair', ids: ['14', '612'] },
      { kind: 'words', text: 'The same horizon, on a day it wanted company and a day it didn’t.' },
      { kind: 'wide', id: '658' },
      { kind: 'left', id: '12' },
      { kind: 'right', id: '732' },
      { kind: 'full', id: '485' },
      { kind: 'pair', ids: ['179', '603'] },
      { kind: 'left', id: '16' },
      { kind: 'full', id: '675' },
    ],
  },
  {
    slug: 'rights-of-way',
    lead: '387',
    title: 'Rights of Way',
    years: '2019 to 2022',
    line: 'Inland, someone has already drawn a second line to meet it. It’s usually a road.',
    text: [
      'A road is a promise about the horizon: keep going and you’ll get there. You never do, of course. It moves back exactly as fast as you drive.',
      'I stood in the middle of all of these. I’m told that’s the first thing people ask.',
    ],
    photos: photos('379', '387', '563', '688', '650', '767'),
    plates: [
      { kind: 'full', id: '379' },
      { kind: 'left', id: '387' },
      { kind: 'pair', ids: ['563', '767'] },
      { kind: 'words', text: 'One has been there for centuries and one was planted by a timber company. The road does the same thing in both.' },
      { kind: 'full', id: '688' },
      { kind: 'right', id: '650' },
    ],
  },
]
export const seriesBySlug = (slug?: string) => SERIES.find((x) => x.slug === slug)

/** The first thing you see. It opens the walk, so it isn't hung again further along. */
export const OPENER = photo('675')

/** Every other photograph on the walk, in order, with its series. */
export const WALK = SERIES.flatMap((series) => series.photos.filter((ph) => ph !== OPENER).map((ph) => ({ ph, series })))

/** The fourteen work prints from Haar, and why six of them are not on the wall. */
export const EDIT: { id: string; kept: boolean; note: string }[] = [
  { id: '279', kept: true, note: 'Opens the book. Nothing to look at but the place where the water stops.' },
  { id: '467', kept: true, note: 'Paired with the first frame across a spread. The horizon has gone.' },
  { id: '302', kept: true, note: 'The first object in the sequence. Kept small in the frame on purpose.' },
  { id: '457', kept: true, note: 'The busiest picture, placed where you start to want people.' },
  { id: '194', kept: false, note: 'Too close in feeling to the channel marker. One of the two had to go.' },
  { id: '172', kept: true, note: 'Leads your eye out to sea, then nowhere. The hinge of the book.' },
  { id: '473', kept: true, note: 'The only person in the sequence, and only from behind.' },
  { id: '472', kept: false, note: 'A strong frame, but it pulls the story inland too early.' },
  { id: '599', kept: false, note: 'Looked like a postcard once it was printed large.' },
  { id: '634', kept: true, note: 'The fog leaving. The book starts to turn towards land.' },
  { id: '543', kept: false, note: 'The red jacket breaks the colour of the whole sequence.' },
  { id: '465', kept: false, note: 'I like it. It belongs to a different project.' },
  { id: '731', kept: false, note: 'There’s a buzzard in this. Nobody has ever found it in print.' },
  { id: '728', kept: true, note: 'The only upright frame, so the book closes on a change of shape.' },
]
