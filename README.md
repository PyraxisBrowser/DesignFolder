# Sample Room

Five working website demos to show prospective clients. Everything runs in the browser. There is no backend, no accounts, no payments and no data collection. Forms validate locally and then show a confirmation that says nothing was sent.

| Demo | Kind | What to try |
| --- | --- | --- |
| Talus | Premium product page | Turn the 3D lamp, change the stone, switch it on, open the exploded view |
| Furrow Seed Co. | Online shop | Filter by sowing month, add packets, finish the checkout |
| Lowband Weekend | Experimental site | Tune the dial through static, build a listening plan with clash warnings |
| Tove Marsh | Portfolio | Open the Haar case study and switch between all frames, the selects and the sequence |
| Glassroom | Comparison tool | Pick up to three lenses and compare framing, depth of field, size and hire cost |

## Run it

```sh
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # type-check and production build into dist/
npm run preview    # serve the build
```

## Changing things

- Studio name shown on the hub and in the top bar: `STUDIO_NAME` in `src/shell/demos.ts`.
- Hub copy and the "About this demo" notes for each demo: the `DEMOS` array in the same file.
- Each demo lives in `src/demos/<name>/` with its own data file, styles and fonts, and is loaded only when visited.

## Hosting

Routes use the browser history API, so a static host needs a fallback that serves `index.html` for unknown paths (for example a `_redirects` rule `/* /index.html 200` on Netlify, or `rewrites` on Vercel).

## Content

All brands, people, stations, lenses and products are fictional. The photographs come from Unsplash, through the Picsum catalogue. They are stored locally in `public/img/`, and the photographers are credited in each demo's "About this demo" panel. The lamp, seed packets and lens drawings are drawn in code.
