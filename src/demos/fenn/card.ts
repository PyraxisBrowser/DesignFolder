import { shut, type VFold } from './fold'
import { SPREADS } from './spreads'

/** The owl from the last spread, as a real A4 cutting sheet. Millimetres throughout. */
const PIECE = SPREADS[3].pieces.find((p) => p.name === 'Owl')!
const FOLD = PIECE.fold as VFold
const K = 0.36
const CARD = { w: 180, h: 100 }
const TAB = 8
const A = (FOLD.a * Math.PI) / 180
/** Where the fold meets the spine, from the top of the card. */
const APEX = 26
export const CARD_FACTS = {
  angle: FOLD.a,
  tall: Math.round(FOLD.h * K),
  /** Furthest the folded owl reaches across a shut page. */
  reach: Math.round(Math.max(shut({ ...FOLD, y: 0 }, 84, 214)[0], shut({ ...FOLD, y: 0 }, 91, 90)[0]) * K),
}

export function cardSheet() {
  const run = 42 * K // the owl's foot is narrower than its body
  const glue = (s: 1 | -1) => `M105 ${22 + APEX}L${105 + s * run * Math.sin(A)} ${22 + APEX - run * Math.cos(A)}`
  const top = 148
  const half = (s: 1 | -1) =>
    `<g transform="translate(105 ${top}) scale(${s * K} ${K})"><path d="${PIECE.half.o}" class="cut"/><path d="M0 60C40 40 72 46 80 64M0 116H70Q78 190 40 222" class="ink"/><circle cx="38" cy="74" r="32" class="ink"/><circle cx="36" cy="74" r="20" class="ink"/><circle cx="34" cy="74" r="11" class="solid"/><path d="M0 82L11 90Q8 108 0 118" class="ink"/></g>`
  const foot = top + FOLD.h * K
  const tab = (s: 1 | -1) => `M105 ${foot}H${105 + s * run}L${105 + s * (run - 3)} ${foot + TAB}H${105 + s * 2}Z`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
<style>.cut{fill:#fff;stroke:#000;stroke-width:.4;vector-effect:non-scaling-stroke}.ink{fill:none;stroke:#000;stroke-width:.35;vector-effect:non-scaling-stroke}.solid{fill:#000}.fold{fill:none;stroke:#000;stroke-width:.3;stroke-dasharray:3 2}.glue{fill:none;stroke:#e5214f;stroke-width:.6}text{font:4px sans-serif}</style>
<rect width="210" height="297" fill="#fff"/>
<rect x="15" y="22" width="${CARD.w}" height="${CARD.h}" class="cut"/><path d="M105 22V${22 + CARD.h}" class="fold"/><path d="${glue(1)}${glue(-1)}" class="glue"/>
<text x="20" y="116">1. The card. Cut it out and fold it in half along the dashes.</text>
${half(1)}${half(-1)}<path d="${tab(1)}${tab(-1)}" class="cut"/><path d="M105 ${top + 28 * K}V${foot}" class="fold"/><path d="M${105 - run} ${foot}H${105 + run}" class="fold"/>
<text x="15" y="146">2. The owl. Cut round it, with the tabs.</text>
<text x="15" y="${foot + 22}">3. Fold the owl down the middle so its face points out, then fold both tabs back.</text>
<text x="15" y="${foot + 28}">4. Glue the tabs outside the red lines, with the owl's fold exactly on the card's fold.</text>
<text x="15" y="${foot + 34}">5. Let it dry open, then shut the card. The owl leans towards you and tucks inside.</text>
<text x="15" y="288">Print at 100% on card, 160 to 220 gsm. The card should measure ${CARD.w} by ${CARD.h} mm. By Odile Fenn.</text>
</svg>`
}
