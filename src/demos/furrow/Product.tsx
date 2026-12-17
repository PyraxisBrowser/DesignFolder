import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MONTHS, SIZES, money, priceFor, seedBySlug, type SizeId } from './data'
import Packet, { monthRuns } from './Packet'
import { useCart } from './store'
import { Stepper } from './Furrow'

export default function Product() {
  const { slug = '' } = useParams()
  const seed = seedBySlug(slug)
  const { add } = useCart()
  const [size, setSize] = useState<SizeId>('packet')
  const [qty, setQty] = useState(1)
  const [flipped, setFlipped] = useState(false)
  const now = new Date().getMonth() + 1

  useEffect(() => {
    setSize('packet')
    setQty(1)
    setFlipped(false)
  }, [slug])

  if (!seed) {
    return (
      <main className="fw-main fw-notfound">
        <h1>We don’t stock that variety.</h1>
        <Link to="/furrow" className="fw-btn">Back to all seeds</Link>
      </main>
    )
  }

  const name = `${seed.crop} ‘${seed.variety}’`
  const isFlower = seed.category === 'Flowers'
  const rows = [
    { label: 'Sow under cover', months: seed.sowIndoors, kind: 'in' },
    { label: 'Sow outdoors', months: seed.sowOutdoors, kind: 'out' },
    { label: isFlower ? 'In flower' : 'Harvest', months: seed.harvest, kind: 'crop' },
  ].filter((r) => r.months.length)

  return (
    <main className="fw-main fw-product">
      <nav aria-label="Breadcrumb" className="fw-crumbs">
        <Link to="/furrow">All seeds</Link> <span aria-hidden="true">/</span> <span>{seed.category}</span>
      </nav>

      <div className="fw-product-grid">
        <div className="fw-flip-wrap">
          <div className={`fw-flip ${flipped ? 'is-flipped' : ''}`}>
            <div className="fw-flip-face fw-flip-front" aria-hidden={flipped}>
              <Packet seed={seed} title className="fw-product-packet" />
            </div>
            <div className="fw-flip-face fw-flip-back" aria-hidden={!flipped} style={{ background: seed.ground, color: seed.ink }}>
              <p className="fw-back-title">How to grow</p>
              <p>{seed.note}</p>
              <dl>
                <dt>Spacing</dt>
                <dd>{seed.spacing}</dd>
                <dt>Height</dt>
                <dd>{seed.height}</dd>
                <dt>{isFlower ? 'Flowers' : 'Ready'}</dt>
                <dd>{seed.daysToHarvest}</dd>
              </dl>
            </div>
          </div>
          <button type="button" className="fw-link-btn fw-flip-btn" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
            {flipped ? 'Show the front' : 'Turn the packet over'}
          </button>
        </div>

        <div className="fw-buy">
          <p className="fw-buy-crop">{seed.crop}</p>
          <h1>‘{seed.variety}’</h1>
          <p className="fw-buy-note">{seed.note}</p>

          <fieldset className="fw-sizes">
            <legend>Size</legend>
            {SIZES.map((s) => (
              <label key={s.id} className={size === s.id ? 'is-on' : undefined}>
                <input type="radio" name="size" value={s.id} checked={size === s.id} onChange={() => setSize(s.id)} />
                <span className="fw-size-name">{s.label}</span>
                <span className="fw-size-detail">
                  {s.id === 'packet' ? `c. ${seed.seeds} seeds` : `c. ${seed.seeds * 3} seeds`}
                </span>
                <span className="fw-size-price">{money(priceFor(seed, s.id))}</span>
              </label>
            ))}
          </fieldset>

          <div className="fw-buy-row">
            <Stepper value={qty} onChange={(n) => setQty(Math.max(1, n))} label={name} />
            <button type="button" className="fw-btn fw-btn-grow" onClick={() => add(seed.slug, size, qty)}>
              Add to basket, {money(priceFor(seed, size) * qty)}
            </button>
          </div>

          <dl className="fw-facts">
            <div>
              <dt>Light</dt>
              <dd>{seed.sun}</dd>
            </div>
            <div>
              <dt>In pots</dt>
              <dd>{seed.containers ? 'Yes' : 'Better in the ground'}</dd>
            </div>
            <div>
              <dt>Spacing</dt>
              <dd>{seed.spacing}</dd>
            </div>
            <div>
              <dt>{isFlower ? 'Flowers' : 'Ready'}</dt>
              <dd>{seed.daysToHarvest}</dd>
            </div>
          </dl>
        </div>
      </div>

      <section className="fw-cal" aria-labelledby="fw-cal-title">
        <h2 id="fw-cal-title">Sowing calendar</h2>
        <p className="fw-small">For a sheltered UK garden. Shift a fortnight later in the north or on exposed sites.</p>
        <div className="fw-cal-grid" role="table" aria-label={`Sowing calendar for ${name}`}>
          <div role="row" className="fw-cal-row fw-cal-months">
            <span role="columnheader" className="fw-cal-label">
              <span className="sr-only">Activity</span>
            </span>
            {MONTHS.map((m, i) => (
              <span role="columnheader" key={m} className={i + 1 === now ? 'is-now' : undefined}>
                {m}
                {i + 1 === now && <span className="sr-only"> (this month)</span>}
              </span>
            ))}
          </div>
          {rows.map((r) => (
            <div role="row" className="fw-cal-row" key={r.label}>
              <span role="rowheader" className="fw-cal-label">
                {r.label}
                <span className="sr-only">: {monthRuns(r.months)}</span>
              </span>
              {MONTHS.map((m, i) => (
                <span role="cell" key={m} className={`fw-cal-cell ${r.months.includes(i + 1) ? `on-${r.kind}` : ''} ${i + 1 === now ? 'is-now' : ''}`}>
                  <span className="sr-only">{r.months.includes(i + 1) ? 'yes' : 'no'}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="fw-pairs" aria-labelledby="fw-pairs-title">
        <h2 id="fw-pairs-title">Sow alongside</h2>
        <ul>
          {seed.pairs.map((p) => {
            const s = seedBySlug(p)!
            return (
              <li key={p}>
                <Link to={`/furrow/seed/${s.slug}`}>
                  <Packet seed={s} className="fw-pair-packet" />
                  <span>
                    {s.crop} ‘{s.variety}’<small>{money(priceFor(s, 'packet'))}</small>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
