export type DemoMeta = {
  id: string
  path: string
  name: string
  kind: string
  pitch: string
  tryThis: string[]
  shows: string[]
  simulated: string[]
  realBuild: string[]
  credits?: string
}

/** Rename the showcase here. It is used in the hub and the demo bar. */
export const STUDIO_NAME = 'Sample Room'

export const DEMOS: DemoMeta[] = [
  {
    id: 'talus',
    path: '/talus',
    name: 'Talus',
    kind: 'Premium product page',
    pitch: 'A stone table lamp, built in real-time 3D. Turn it, change the stone, switch it on.',
    tryThis: [
      'Drag the lamp to turn it, or focus it and use the arrow keys.',
      'Pick a different stone and watch the price, weight and lead time follow.',
      'Switch the lamp on. The page goes to evening with it.',
      'Scroll through the anatomy to take the lamp apart.',
    ],
    shows: [
      'A real-time 3D model drawn in the browser, with procedural stone textures and no image files.',
      'Scroll-linked scenes that move the camera and separate the parts.',
      'A restrained layout where the type, spacing and numbers carry the quality.',
    ],
    simulated: [
      'The reservation form checks your entries in the browser and sends nothing.',
      'Talus is a fictional product; prices and lead times are sample content.',
    ],
    realBuild: [
      'A photographed or CAD-derived model in place of the procedural one.',
      'Live stock and lead times from the maker, plus a real deposit checkout.',
    ],
  },
  {
    id: 'furrow',
    path: '/furrow',
    name: 'Furrow Seed Co.',
    kind: 'Online shop',
    pitch: 'A seed shop with filters, product pages, a basket and a checkout you can complete.',
    tryThis: [
      'Filter for seeds you can sow this month, or ones that grow in pots.',
      'Open a packet to see its sowing calendar, then add two sizes.',
      'Change quantities in the basket and watch free postage get closer.',
      'Go through checkout, including the mistakes. The form tells you how to fix them.',
    ],
    shows: [
      'Packet artwork drawn in code, so new products need no photography.',
      'A basket that survives a page refresh in the same tab.',
      'A step-by-step checkout with plain-language validation.',
    ],
    simulated: [
      'No payment details are requested and nothing is charged.',
      'The order confirmation is a demo; no order is placed or sent.',
    ],
    realBuild: [
      'Products, stock and orders from Shopify, or a custom backend with Stripe.',
      'Real postage rules, order emails and account history.',
    ],
    credits: 'Hero photograph from Unsplash by Sonja Langford.',
  },
  {
    id: 'lowband',
    path: '/lowband',
    name: 'Lowband Weekend',
    kind: 'Experimental site',
    pitch: 'A radio festival you browse by tuning a dial. Between stations there is only static.',
    tryThis: [
      'Drag the dial, scroll over it, or use the arrow keys to tune.',
      'Find a station and watch the static clear as the signal locks.',
      'Save shows to your listening plan; it builds a timetable below.',
      'Turn the sound on for real static and a tone per station.',
    ],
    shows: [
      'One interaction carrying the whole site: tuning is the navigation.',
      'Visual noise that means something: it shows signal strength.',
      'A full accessible fallback: the same stations as a plain, keyboard-friendly list.',
    ],
    simulated: [
      'Lowband Weekend and its stations are fictional; the sound is generated, not streamed.',
    ],
    realBuild: [
      'Live audio streams per station and a schedule fed from a CMS.',
      'Calendar export for the listening plan.',
    ],
  },
  {
    id: 'tove',
    path: '/tove',
    name: 'Tove Marsh',
    kind: 'Photography portfolio',
    pitch: 'A photographer’s site where the case study shows how fourteen frames became eight.',
    tryThis: [
      'Hover or focus a project title to preview it.',
      'Open Haar and switch the contact sheet between all frames, selects and the sequence.',
      'Open any frame full screen and step through with the arrow keys.',
      'Send a commission enquiry. It checks your entries and sends nothing.',
    ],
    shows: [
      'A case study that tells the story of the edit, not only the results.',
      'Type that stretches and narrows on a variable width axis.',
      'An accessible lightbox with keyboard and swipe support.',
    ],
    simulated: [
      'Tove Marsh is a fictional photographer.',
      'The enquiry form validates locally and does not send.',
    ],
    realBuild: [
      'A CMS so the photographer can add projects and reorder sequences.',
      'Print sales or a client proofing area.',
    ],
    credits:
      'Photographs from Unsplash by Taylor Leopold, Billy Lam, Volkan Olmez, Aleksi Tappura, Todd Quackenbush, Dustin Scarpitti, Jay Mantri, Ali Inay, Paula Vermeulen, Rob Bye, elizabeth lies, Paul Jarvis, Angelina Odemchuk, Cole Patrick, Paulo Simões Mendes, David Marcu, Owen Walters, Pawel Kadysz, Justin Leibow, Wojciech Szaturski, Barn Images, Dominik Schröder, Alexander Shustov, Christopher Sardegna, Kholodnitskiy Maksim, Tiago Gerken, Fré Sonneveld, Kamil Lehmann, Martin Dörsch, Antoine Beauvillain, Bec Brown, Lou Levit, Benjamin Sloth Lindgreen and Sébastien Marchand.',
  },
  {
    id: 'glassroom',
    path: '/glassroom',
    name: 'Glassroom',
    kind: 'Comparison tool',
    pitch: 'Choosing a lens to hire? See what each one actually frames before you book.',
    tryThis: [
      'Pick up to three lenses and see their framing on the same scene.',
      'Switch the camera to APS-C and watch every frame tighten.',
      'Move the subject distance to compare how much stays sharp.',
      'Turn on “Only differences” to shorten the spec table.',
    ],
    shows: [
      'Comparison that shows the result, not only the spec sheet.',
      'Real optics maths for angle of view and depth of field.',
      'Lens bodies drawn to scale so size and weight are obvious.',
    ],
    simulated: [
      'Glassroom and its lenses are fictional; specs and day rates are sample content.',
      'The hire request is a demo and is not sent.',
    ],
    realBuild: [
      'Live availability and booking from the rental system.',
      'Sample images shot on each real lens.',
    ],
    credits: 'Scene photographs from Unsplash by Gabriel Garcia Marengo, Breather and Danny Froese.',
  },
]

export const demoById = (id: string) => DEMOS.find((d) => d.id === id)!
