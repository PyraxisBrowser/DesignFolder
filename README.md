# Sample Room

Thirteen working website demos to show prospective clients. Everything runs in the browser. There is no backend, no accounts, no payments and no data collection. Forms validate locally and then show a confirmation that says nothing was sent.

| Demo | Category | What to try |
| --- | --- | --- |
| Talus | Product page | Play the record player, switch between side A and side B, turn on dark mode, take it apart by scrolling |
| Noonmark | Product page | Scroll or press play to take the watch apart, change the city, drag through the year, type an engraving |
| Dunnock | Product page | Set your height and watch the bike redraw itself, then add a crate and a child seat |
| Furrow Seed Co. | Shop | Filter by sowing month, add packets, finish the checkout |
| The Moth | Booking | Scroll through the night from the cabin window, then pick beds on the carriage plan |
| Tove Marsh | Photography portfolio | Walk the horizon line by scroll, drag or arrow keys, open a picture, read which Haar frames were cut |
| Odile Fenn | Paper engineer’s portfolio | Drag the pop-up pages, turn the lamp off, change the glue angle, download the owl |
| Idris Vale | Queue designer’s portfolio | Say how long you have, then run the queue, bus, lift and clinic models |
| Weir Lane Church | Organisation site, seven pages | Pick a day and see which rooms are lit, filter the calendar, check a room for hire, switch to night |
| Glassroom | Side-by-side comparison | Swap lenses by column, show only what differs, switch to APS-C, copy the link |
| Slipway | Planning tool | Drag a boat on to the board, or move it with the arrow keys. The tide decides where it fits |
| Ballast | Experiment | Push the letters around, then save a poster of your own name |
| Lowband Weekend | Experiment | Tune the dial through static and build a listening plan |

## Run it

```sh
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # type-check and production build into dist/
npm run preview    # serve the build
```

## Dark mode

The front page, Talus, Noonmark, Tove Marsh, Glassroom, Odile Fenn, Idris Vale and Weir Lane have a switch. They follow the system setting until someone uses it, and then remember the choice. The shared code is in `src/lib/theme.tsx`. The other six demos keep one palette.

## Changing things

- Studio name on the front page and in the top bar: `STUDIO_NAME` in `src/shell/demos.ts`.
- Names, pitches, categories and "About this demo" notes: the entries in the same file. `ORDER` sets the walking order for the arrows.
- Front page text: `src/shell/Hub.tsx`. The small live samples in its tiles: `src/shell/samples.tsx`.
- To add a demo: add an entry and its place in `ORDER`, a lazy import in `src/App.tsx`, a sample, and a grid area in `src/shell/hub.css`.
- Each demo lives in `src/demos/<name>/` with its own data file, styles and fonts, and is loaded only when visited.

## Hosting

Routes use the browser history API, so a static host needs a fallback that serves `index.html` for unknown paths (for example a `_redirects` rule `/* /index.html 200` on Netlify, or `rewrites` on Vercel).

## Content

All brands, people, stations, lenses and products are fictional. The photographs come from Unsplash, through the Picsum catalogue. They are stored locally in `public/img/`, and the photographers are credited in each demo's "About this demo" panel. The record player, watch, bike, landscapes, seed packets, lenses, pop-up book and church are drawn in code. The two pictures of Talus on the front page (`public/img/talus-a.webp` and `talus-b.webp`) are captures of its 3D model.

Sun times, tonearm geometry, bike fit and lens optics are calculated. Fenn's folds, Vale's queues and Weir Lane's church year are too. Slipway's tides are a simplified curve and are not for navigation.
