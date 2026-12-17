export type Frame = {
  id: string
  ratio: number
  caption: string
  alt: string
  /** Haar only: kept in the final sequence, with its position */
  seq?: number
  note?: string
}

export type Project = {
  slug: string
  title: string
  years: string
  summary: string
  lead: string
  frames: Frame[]
}

const R: Record<string, number> = {
  '12': 1.5, '14': 1.5, '155': 1.5, '16': 1.5, '172': 1.509, '179': 1.5, '194': 1.509, '197': 1.5, '204': 1.5,
  '279': 1.5, '302': 1.6, '314': 1.5, '379': 1.506, '387': 1.5, '404': 1.5, '457': 1.773, '465': 1.509, '467': 1.5,
  '472': 1.5, '473': 1.5, '478': 1.5, '483': 1.777, '485': 1.506, '516': 1.503, '543': 1.5, '563': 1.493, '599': 1.5,
  '603': 1.333, '612': 1.777, '634': 1.5, '650': 1.5, '658': 1.5, '675': 1.493, '688': 1.5, '69': 1.506, '728': 0.75,
  '731': 1.333, '732': 1.5, '767': 1.5,
}

const f = (id: string, caption: string, alt: string, extra: Partial<Frame> = {}): Frame => ({ id, ratio: R[id], caption, alt, ...extra })

export const src = (id: string, size: 's' | 'l' = 'l') => `/img/folio/${id}${size === 's' ? '-s' : ''}.webp`

export const PROJECTS: Project[] = [
  {
    slug: 'haar',
    title: 'Haar',
    years: '2023–24',
    summary: 'Sea fog on one stretch of coast, photographed over fourteen months.',
    lead: '279',
    frames: [
      f('279', 'Flat calm under a lid of fog, early March.', 'A grey sea meeting a band of pale fog, with no visible horizon.', { seq: 1, note: 'Opens the book. Nothing to look at but the line where the water stops.' }),
      f('467', 'The same water two hours later.', 'Dark rippled water fading upward into white fog.', { seq: 2, note: 'Paired with the first frame across a spread: the horizon is gone.' }),
      f('302', 'A channel marker, the only fixed point for a mile.', 'A single navigation post standing in still grey water.', { seq: 3, note: 'The first object in the sequence. Kept small in the frame on purpose.' }),
      f('457', 'Boats waiting for the fog to lift.', 'A line of small boats, faint shapes in thick white fog.', { seq: 4, note: 'The busiest picture, placed where the reader expects people.' }),
      f('194', 'Jetty end, mid-morning.', 'Wooden decking ending in a rock and blue-grey fog.', { note: 'Too close in feeling to the channel marker. One of the two had to go.' }),
      f('172', 'The old ferry jetty.', 'A stone and timber jetty running out into grey water and mist.', { seq: 5, note: 'Leads the eye out to sea, then nowhere. The hinge of the book.' }),
      f('473', 'A neighbour watching the bank come in.', 'A man standing on a dock with his back to the camera, fog rising off a lake.', { seq: 6, note: 'The only person in the sequence, and only from behind.' }),
      f('472', 'Fog caught in the trees above the shore.', 'A low band of fog crossing a dark forested slope.', { note: 'A strong frame, but it pulls the story inland too early.' }),
      f('599', 'Fog lying on the water below the ridge.', 'A mountain above a lake, with fog lying flat on the water.', { note: 'Too much like a postcard once printed large.' }),
      f('634', 'Spruce plantation as the fog burns off.', 'Dark spruce trees softened by drifting mist.', { seq: 7, note: 'The fog leaving. The book starts to turn towards land.' }),
      f('543', 'Inside the plantation.', 'Tall trees in mist with a walker in a red jacket among them.', { note: 'The red jacket breaks the colour of the whole sequence. Cut.' }),
      f('465', 'A summit through the top of the bank.', 'A dark rocky peak emerging from white cloud.', { note: 'Beautiful, but from a different kind of project.' }),
      f('731', 'A buzzard working the ridge in cloud.', 'A ridge of rock and heather fading into cloud, a bird of prey in the distance.', { note: 'The bird is too small to read in print.' }),
      f('728', 'A cottage at the edge of the fog.', 'A small white cottage and a few trees under a blank white sky.', { seq: 8, note: 'Ends the sequence. The only upright frame, so the book closes on a change of shape.' }),
    ],
  },
  {
    slug: 'salt-line',
    title: 'Salt Line',
    years: '2021–23',
    summary: 'Where rock meets water, on calm days and bad ones.',
    lead: '483',
    frames: [
      f('483', 'Sea stacks on a rising tide.', 'Dark sea stacks and cliffs surrounded by white water.'),
      f('12', 'Low tide and a far island.', 'Dark rocks in the foreground of a pale beach with an island beyond.'),
      f('404', 'Spray on the point.', 'A wave breaking white against a tall rock.'),
      f('14', 'Afternoon, slack water.', 'Rocky shoreline and calm pale sea.'),
      f('612', 'A swell after the storm.', 'A wave exploding against a boulder.'),
      f('16', 'Driftwood and a blue day.', 'Bleached driftwood on rocks beside a blue sea.'),
      f('658', 'The headland in shadow.', 'A limestone headland above dark water.'),
      f('179', 'Surf in the cove.', 'Waves rolling around a rock in a sheltered cove.'),
      f('485', 'Chalk cliffs in haze.', 'White cliffs fading into haze above a pebble beach.'),
      f('516', 'Wet sand at dusk.', 'Sea water running back over sand and rocks at dusk.'),
      f('603', 'Clear water under the cliff.', 'Turquoise water beneath a rocky headland.'),
      f('675', 'Black sand, late light.', 'A dark beach with low waves and light breaking through cloud.'),
      f('732', 'A flat grey day.', 'Low rocks and a flat grey sea under an even sky.'),
    ],
  },
  {
    slug: 'rights-of-way',
    title: 'Rights of Way',
    years: '2019–22',
    summary: 'Roads and railway lines that run straight into the distance.',
    lead: '379',
    frames: [
      f('379', 'Valley road after rain.', 'A wet road running straight through a bare valley under cloud.'),
      f('204', 'Single track over the viaduct.', 'Railway tracks crossing a bridge towards green hills.'),
      f('387', 'Farm track, ploughed field.', 'A pale track curving across a brown field under a blue sky.'),
      f('197', 'Branch line through pine.', 'Railway tracks between pine woods on a clear day.'),
      f('563', 'Highway to the volcano.', 'A straight road leading towards dark conical hills.'),
      f('155', 'Coast line at the signal.', 'A railway running beside the sea past a signal post.'),
      f('688', 'Pass road in the clouds.', 'A road winding into a green valley below low cloud.'),
      f('478', 'Overgrown siding.', 'Old railway sleepers half hidden by grass and ferns.'),
      f('650', 'Bend in the forest road.', 'A road curving between tall dark firs.'),
      f('314', 'Desert two-lane.', 'A road with double yellow lines running between sand dunes.'),
      f('69', 'Under the wires.', 'Railway tracks beneath overhead power lines in hazy light.'),
      f('767', 'The avenue.', 'A straight road between rows of tall pine trunks.'),
    ],
  },
]

export const projectBySlug = (slug: string) => PROJECTS.find((p) => p.slug === slug)
