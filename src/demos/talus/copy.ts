import type { Side } from './data'

/** The page has two voices, one per side of the record. */
type Voice = {
  lede: string
  intro: string
  knockTitle: string
  knock: string[]
  knockButton: string
  stoneTitle: string
  partsTitle: string
  parts: string
  armTitle: string
  arm: string[]
  flipTitle: string
  flip: string
  flipButton: string
  fitTitle: string
  fit: string
  orderTitle: string
  order: string
}

export const COPY: Record<Side, Voice> = {
  a: {
    lede: 'A record player cut from a single slab of stone.',
    intro:
      'A needle reads movements far smaller than a hair. Anything else that moves, it reads as well. So we started with the one part that should never move, and made it out of something that doesn’t.',
    knockTitle: 'Knock the shelf',
    knock: [
      'A footstep, a door, the bass from your own speakers: all of it reaches the record through the plinth. The same knock moves a heavy plinth less, and the needle hears less of it.',
      'Press the button to hit both with the same knock.',
    ],
    knockButton: 'Knock',
    stoneTitle: 'Choose the slab',
    partsTitle: 'Six things, one belt',
    parts: 'Everything comes apart with one hex key, which is in the box. Every part can be replaced on its own.',
    armTitle: 'Why the arm is bent',
    arm: [
      'A record is cut in a straight line and played in an arc, so the needle is almost always a degree or so off square. The bend at the end of the arm keeps that error under two degrees from the first groove to the last.',
      'Drag the needle across the record. At two points the error is zero.',
    ],
    flipTitle: 'That was side A',
    flip: 'The quiet side. Turn the record over and the rest of this page goes with it.',
    flipButton: 'Turn it over',
    fitTitle: 'Will it fit?',
    fit: 'Measure the shelf, wall to front edge. Leave room above it for a hand and a record.',
    orderTitle: 'Order a Talus',
    order: 'Each plinth is cut when you order it.',
  },
  b: {
    lede: 'It’s a rock that plays records.',
    intro:
      'Dance near a normal turntable and it skips. So we bolted the needle to twenty kilos of mountain. Go on. Jump. It won’t notice.',
    knockTitle: 'Hit it. Really.',
    knock: [
      'Stomp. Slam the door. Let the bass shake the glasses. A light plinth passes it all to the needle. A big lump of stone mostly can’t be bothered.',
      'Same thump, two turntables. Watch who flinches.',
    ],
    knockButton: 'Thump!',
    stoneTitle: 'Pick your rock',
    partsTitle: 'Guts!',
    parts: 'One hex key takes the whole thing to bits. Put it back together before the party.',
    armTitle: 'Bent on purpose',
    arm: [
      'The arm swings in a curve but the groove wants a straight line. Put a kink in the end and the two nearly agree: never more than two degrees out.',
      'Grab the needle. Find the two spots where it’s dead on.',
    ],
    flipTitle: 'This is side B!',
    flip: 'Louder, looser, later. If someone’s asleep next door, turn it back.',
    flipButton: 'Back to side A',
    fitTitle: 'Got the room?',
    fit: 'It’s wide, it’s deep, and you’ll want space to flip a record without knocking over a plant.',
    orderTitle: 'Get the rock',
    order: 'We cut yours when you say so. Not before. It’s a mountain, there’s no rush.',
  },
}
