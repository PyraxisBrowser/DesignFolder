import { useState } from 'react'

type Item = { title: string; kind: string; year: number; note: string; color: string; ink: string; thick: number; tall: number; spread?: number }
const ITEMS: Item[] = [
  { title: 'Night Shift', kind: 'Picture book for Harrow & Sand', year: 2026, note: 'Five spreads for people who work while everyone else sleeps. Printed with one extra ink that glows.', color: '#4431b5', ink: '#ffe14d', thick: 44, tall: 100, spread: 4 },
  { title: 'Low Water', kind: 'Picture book for Harrow & Sand', year: 2025, note: 'Six spreads. The tide comes in a little further on every page, so the pieces get taller as you read.', color: '#0b8f8a', ink: '#ffffff', thick: 52, tall: 92, spread: 1 },
  { title: 'Nine Storeys', kind: 'Invitation for Marl Estates', year: 2024, note: 'One spread, posted flat in a C5 envelope. Assembled by hand in four days.', color: '#ff8fa8', ink: '#43092a', thick: 26, tall: 74, spread: 2 },
  { title: 'The Hothouse Catalogue', kind: 'Seed catalogue for Orrin Botanic', year: 2023, note: 'Three spreads bound into an ordinary stapled catalogue. The pop-ups use the same paper as the cover.', color: '#0f7a43', ink: '#c9f0b8', thick: 38, tall: 100, spread: 3 },
  { title: 'Side Doors', kind: 'Record sleeve for Vole Records', year: 2023, note: 'Pull the record out and a row of doors opens along the gatefold. Push it back and they shut.', color: '#f4f0ff', ink: '#2a0f45', thick: 24, tall: 84 },
  { title: 'Tide Tables', kind: 'Desk calendar for Pell Harbour', year: 2022, note: 'Twelve small tents, one a month, each cut to the height of that month’s spring tide.', color: '#1d4ed8', ink: '#ffffff', thick: 34, tall: 66 },
  { title: 'Long Division', kind: 'Maths kit for primary schools', year: 2021, note: 'Fractions you can fold. Every piece is designed to be torn, taped and used again.', color: '#ffb300', ink: '#2a0f45', thick: 48, tall: 88 },
  { title: 'Supper for Six', kind: 'Menu for the Larder Room', year: 2021, note: 'Opens into a table with six place settings. Wipes clean, mostly.', color: '#e5214f', ink: '#ffffff', thick: 28, tall: 78 },
  { title: 'The Smallest Theatre', kind: 'Self-published, 120 copies', year: 2019, note: 'A stage, four curtains and a trapdoor, worked by the reader’s thumbs. The first thing I made that I’d still show you.', color: '#2a0f45', ink: '#ff8fa8', thick: 56, tall: 94 },
]

export default function Shelf({ onSpread }: { onSpread: (i: number) => void }) {
  const [at, setAt] = useState(6)
  const it = ITEMS[at]
  return (
    <div className="fn-shelf">
      <div className="fn-spines" role="group" aria-label="Books on the shelf">
        {ITEMS.map((b, i) => (
          <button key={b.title} type="button" aria-pressed={i === at} onClick={() => setAt(i)} style={{ background: b.color, color: b.ink, flexGrow: b.thick, maxWidth: b.thick * 3.8, height: `${b.tall}%` }}>
            <span>{b.title}</span>
          </button>
        ))}
      </div>
      <div className="fn-card" aria-live="polite">
        <h3>{it.title}</h3>
        <p className="fn-card-kind">{it.kind}, {it.year}</p>
        <p>{it.note}</p>
        {it.spread && <button type="button" className="fn-link" onClick={() => onSpread(it.spread!)}>Open it in the book above</button>}
      </div>
    </div>
  )
}
