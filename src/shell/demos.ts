export const CATEGORIES = [
  { id: 'product', name: 'Product pages', need: 'I sell one thing and it has to look worth it' },
  { id: 'shop', name: 'Shops and booking', need: 'People should be able to buy or book' },
  { id: 'portfolio', name: 'Portfolios', need: 'My work has to speak first' },
  { id: 'place', name: 'Organisations', need: 'People need to know who we are, when to come and how to get help' },
  { id: 'tool', name: 'Tools and comparison', need: 'People need help deciding or planning' },
  { id: 'experiment', name: 'Experiments', need: 'Nobody should forget this' },
] as const
export type CategoryId = (typeof CATEGORIES)[number]['id']

export type DemoMeta = {
  id: string
  path: string
  name: string
  kind: string
  category: CategoryId
  pitch: string
  tryThis: string[]
  shows: string[]
  simulated: string[]
  realBuild: string[]
  credits?: string
}

/** Rename the showcase here. It is used on the front page and in the demo bar. */
export const STUDIO_NAME = 'Sample Room'

const ENTRIES: DemoMeta[] = [
  {
    id: 'talus',
    path: '/talus',
    name: 'Talus',
    kind: 'Product page with 3D',
    category: 'product',
    pitch: 'A record player cut from stone. Play it, take it apart, then turn the record over and the whole page changes with it.',
    tryThis: [
      'Press Play. The arm swings over, the platter spins up and the music starts.',
      'Switch between side A and side B. The voice, type, colour and music all change.',
      'Turn on dark mode, then try it again on the other side.',
      'Scroll through the parts, then drag the needle across the record to find its two perfect spots.',
    ],
    shows: [
      'A real-time 3D model with stone, vinyl and labels drawn in code. No image files.',
      'Two complete brand voices and two lighting modes from one page: four designs in all.',
      'Scrolling that moves the camera but never takes over the scroll wheel.',
    ],
    simulated: [
      'The order form checks your entries in the browser and sends nothing.',
      'Talus is a fictional product. The tonearm geometry and stone weights are calculated; prices and lead times are sample content.',
    ],
    realBuild: [
      'A model made from the maker’s own CAD files.',
      'Live lead times and a real deposit checkout.',
    ],
  },
  {
    id: 'noonmark',
    path: '/noonmark',
    name: 'Noonmark',
    kind: 'Premium product page',
    category: 'product',
    pitch: 'A one-hand watch whose dial shows today’s daylight where you live. It’s running now.',
    tryThis: [
      'Scroll, or press “Play it through”, and the watch comes apart piece by piece.',
      'When you reach the year wheel, change the city and watch the metal change shape.',
      'Drag through the year. Tromsø loses the sun altogether.',
      'Type an engraving and see it on the back of the case.',
    ],
    shows: [
      'A real-time 3D watch whose inside works: the fans, the year wheel and the hand all follow the same sums.',
      'Luxury through precision: one typeface, one red, and figures that are correct.',
      'Real solar calculations driving the product, the chart and the copy together.',
      'A chart that works as a date picker by mouse, touch or keyboard.',
    ],
    simulated: [
      'Noonmark is a fictional watch. Sun times are calculated; price and specification are sample content.',
      'The order form does not send anything.',
    ],
    realBuild: ['Any address, not just twelve cities.', 'Order tracking from the workshop, with photographs at each stage.'],
  },
  {
    id: 'dunnock',
    path: '/dunnock',
    name: 'Dunnock',
    kind: 'Product page with a fitting tool',
    category: 'product',
    pitch: 'Tell it your height and the bike on the page rebuilds itself to fit you. Then load it up.',
    tryThis: [
      'Drag the height slider from end to end and watch the frame change.',
      'Add a child seat, a crate and mudguards, and see the weight and price follow.',
      'Pedal faster and see how long your ride to work would take.',
      'Pick a colour. The page follows the paint.',
    ],
    shows: [
      'A drawing generated from measurements, so every size is a true picture.',
      'A rider whose knees and elbows are worked out by the same geometry as a bike fit.',
      'A bright, quick product page that answers “will it fit me?” before anything else.',
    ],
    simulated: ['Dunnock is fictional. Sizes follow common fitting formulas but are not fitting advice.', 'The test ride form does not book anything.'],
    realBuild: ['Stock by size and colour from each shop.', 'Test ride booking in the shop’s own calendar.'],
  },
  {
    id: 'furrow',
    path: '/furrow',
    name: 'Furrow Seed Co.',
    kind: 'Online shop',
    category: 'shop',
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
    category: 'experiment',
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
    category: 'portfolio',
    pitch: 'A photographer who measures the horizon in every picture, and hangs the whole site on that one line.',
    tryThis: [
      'Walk along the line: scroll, drag, swipe or use the arrow keys.',
      'Open any photograph and step through. The horizon stays still while the pictures change.',
      'Open Haar and see which frames were kept, which were cut, and why.',
      'Turn on dark mode and look at the same room with the lights down.',
    ],
    shows: [
      'One idea, carried through the hang, the series pages and the viewer.',
      'Photographs at their own shape and size, never cropped into equal tiles.',
      'A long sideways walk that still works by keyboard, touch and screen reader.',
    ],
    simulated: [
      'Tove Marsh is a fictional photographer. The pictures are by the Unsplash photographers credited here.',
      'The enquiry form checks your entries and does not send.',
    ],
    realBuild: ['A simple editor where the photographer adds a picture and drags its horizon into place.', 'Print sales, or private galleries for clients.'],
    credits:
      'Photographs from Unsplash by Taylor Leopold, Billy Lam, Volkan Olmez, Aleksi Tappura, Todd Quackenbush, Dustin Scarpitti, Jay Mantri, Ali Inay, Paula Vermeulen, Rob Bye, elizabeth lies, Paulo Simões Mendes, Paul Jarvis, Justin Leibow, Wojciech Szaturski, Dominik Schröder, David Marcu, Angelina Odemchuk, Pawel Kadysz, Barn Images, Kamil Lehmann, Martin Dörsch, Bec Brown, Benjamin Sloth Lindgreen, Lou Levit and Sébastien Marchand.',
  },
  {
    id: 'glassroom',
    path: '/glassroom',
    name: 'Glassroom',
    kind: 'Side-by-side comparison',
    category: 'tool',
    pitch: 'Put lenses next to each other and read straight across: what each one frames, how it focuses, how big it is and what it costs.',
    tryThis: [
      'Swap a lens using the name at the top of its column.',
      'Tick “Only what differs” and the rows that match disappear.',
      'Switch the camera to APS-C and watch every picture tighten.',
      'Copy the link. It reopens this exact comparison.',
    ],
    shows: [
      'Every column measured against the first, so differences are written out, not left to mental arithmetic.',
      'Real optics for framing and depth of field, drawn on one shared scale.',
      'On a phone, your first lens stays put and you flick the others past it.',
    ],
    simulated: ['Glassroom and its lenses are fictional; specifications and day rates are sample content.', 'The hire request is a demo and is not sent.'],
    realBuild: ['Live availability and booking from the rental system.', 'Sample images shot on each real lens.'],
    credits: 'Scene photographs from Unsplash by Gabriel Garcia Marengo, Breather and Danny Froese.',
  },
  {
    id: 'fenn',
    path: '/fenn',
    name: 'Odile Fenn',
    kind: 'Paper engineer’s portfolio',
    category: 'portfolio',
    pitch: 'A portfolio that is a pop-up book. Every fold is worked out, so it opens and shuts the way paper would.',
    tryThis: [
      'Drag a page slowly and stop halfway.',
      'Turn the lamp off. Some of it was printed in ink that glows.',
      'Switch to the white dummy, then to the cutting lines.',
      'Change the glue angle until the pop-up no longer fits the shut book, then download the owl and make one.',
    ],
    shows: [
      'Work shown by doing it: the projects stand up in front of you.',
      'Real fold geometry in the browser, with no 3D library and no image files.',
      'A bright, physical personality, with the colour of the page set by the spread you’re on.',
    ],
    simulated: ['Odile Fenn and the clients are fictional.', 'The note form checks your entries and sends nothing. The cutting sheet is real and downloads.'],
    realBuild: ['Short films of each real book opening.', 'A simple editor for adding projects to the shelf.'],
  },
  {
    id: 'vale',
    path: '/vale',
    name: 'Idris Vale',
    kind: 'Queue designer’s portfolio',
    category: 'portfolio',
    pitch: 'Someone who makes waiting shorter asks how long you’ve got, then cuts the whole site to fit.',
    tryThis: [
      'Say you have one minute. Then say you have as long as it takes.',
      'Switch the hall from a line per desk to one shared line and watch the waits even out.',
      'Open a project and run its model: buses, lifts and a clinic.',
      'Make the desks busier and find the point where the queue runs away.',
    ],
    shows: [
      'A portfolio that respects a busy reader: three lengths of the same page, each complete.',
      'Working simulations as evidence, small enough to run on a phone.',
      'Dry subject, warm voice.',
    ],
    simulated: ['Idris Vale and the projects are fictional. The simulations are real and run in your browser.', 'The contact form checks your entries and sends nothing.'],
    realBuild: ['Case studies with the client’s own before and after numbers.', 'A calendar link for booking a call.'],
  },
  {
    id: 'weirlane',
    path: '/weir-lane',
    name: 'Weir Lane Church',
    kind: 'Church and community site',
    category: 'place',
    pitch: 'A town church that’s open all week. The building on the first screen shows which rooms are in use, and what for.',
    tryThis: [
      'Pick a day and see the rooms light up. Choose a room to see what’s on in it.',
      'Read what happens on a first visit, minute by minute.',
      'Filter the calendar and add something to your own. It downloads a real calendar file.',
      'Turn on dark mode to see the building at night.',
    ],
    shows: [
      'The things people actually come for first: when, where, what it’s like and who to ring.',
      'Dates that work themselves out, including the church year and the next service.',
      'Help, access and safeguarding treated as main content, not small print.',
    ],
    simulated: ['Weir Lane Church and Aldermere are fictional, and so are the people and numbers.', 'Forms check your entries and send nothing. Giving is a demo and takes no payment.'],
    realBuild: ['Staff edit events, notices and talks themselves.', 'Hall bookings, rotas and giving through the services the church already uses.'],
  },
  {
    id: 'moth',
    path: '/moth',
    name: 'The Moth',
    kind: 'Travel booking',
    category: 'shop',
    pitch: 'A sleeper train from Basel to Trieste. Scroll through the night from the cabin window, then choose your bed.',
    tryThis: [
      'Scroll. Each bit of page is a bit of the night, from dusk to breakfast.',
      'Drag the clock under the window to jump to any hour.',
      'Compare the three cabins on the carriage plan and pick a berth.',
      'Finish a booking and get a ticket, clearly marked as a demo.',
    ],
    shows: [
      'A journey told by time of day, with weather, light and landscape drawn live.',
      'A real booking flow: dates, people, berths, prices and errors.',
      'Page colour that follows the sky, with readable text at every hour.',
    ],
    simulated: ['The Moth is not a real train. Times and fares are sample content.', 'No seat is held and no payment is taken.'],
    realBuild: ['Live availability from a reservation system.', 'Payment, ticket delivery and delay notices.'],
  },
  {
    id: 'slipway',
    path: '/slipway',
    name: 'Slipway',
    kind: 'Planning tool',
    category: 'tool',
    pitch: 'A day board for a busy boatyard, where the tide decides what can be lifted and when.',
    tryThis: [
      'Drag a waiting boat onto the hoist. It only lands where there’s enough water.',
      'Select a job and nudge it with the arrow keys.',
      'Change the day. The tide moves, and so do the windows.',
      'Make a mess, then press Undo.',
    ],
    shows: [
      'A working interface, not a picture of one: drag, keyboard, undo and saved state.',
      'A hard rule made visible. You can see why a slot is closed before you try it.',
      'Dense information that stays calm, in the colours of a sea chart.',
    ],
    simulated: ['The yard, boats and owners are fictional. Tides come from a simplified curve and are not for navigation.', 'Changes are kept in this tab only.'],
    realBuild: ['Tide tables for the real harbour.', 'Shared live updates for everyone in the yard, and texts to owners.'],
  },
  {
    id: 'ballast',
    path: '/ballast',
    name: 'Ballast',
    kind: 'Experimental site',
    category: 'experiment',
    pitch: 'A dance company whose posters can dance. Lean on the letters. Then give them your own name.',
    tryThis: [
      'Move across the first screen, or press and hold a letter.',
      'Scroll through the season. Each piece moves by its own rule.',
      'Type your name or your company’s, choose a dance, and save the poster.',
      'Use the arrow keys to shift the weight without a mouse.',
    ],
    shows: [
      'Type as performer: letters share one fixed amount of space, so when one grows the others give way.',
      'Four choreographies written as small rules, not video.',
      'A visitor leaves with something they made.',
    ],
    simulated: ['Ballast and its season are fictional.', 'Seat holds are a demo. The poster is made in your browser and nothing is uploaded.'],
    realBuild: ['Dates and tickets from the venue’s box office.', 'Posters rendered for print and social sizes.'],
  },
]

/** Walking order for the arrows in the demo bar: strong changes of mood from one to the next. */
const ORDER = ['talus', 'furrow', 'fenn', 'noonmark', 'ballast', 'tove', 'weirlane', 'moth', 'dunnock', 'vale', 'glassroom', 'lowband', 'slipway']

export const demoById = (id: string) => ENTRIES.find((d) => d.id === id)!
export const DEMOS = ORDER.map(demoById)
