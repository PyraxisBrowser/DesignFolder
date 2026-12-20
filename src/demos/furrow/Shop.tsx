import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MONTHS_LONG, SEEDS, money, priceFor, type Category } from './data'
import Packet from './Packet'
import { useCart } from './store'

type Sort = 'featured' | 'price' | 'name'
const CATS: ('All' | Category)[] = ['All', 'Vegetables', 'Herbs', 'Flowers']

export default function Shop() {
  const now = new Date().getMonth() + 1
  const [cat, setCat] = useState<'All' | Category>('All')
  const [sowOn, setSowOn] = useState(false)
  const [month, setMonth] = useState(now)
  const [pots, setPots] = useState(false)
  const [sort, setSort] = useState<Sort>('featured')
  const { add } = useCart()
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [hash])

  const sowable = (m: number) => SEEDS.filter((s) => s.sowIndoors.includes(m) || s.sowOutdoors.includes(m))

  const results = useMemo(() => {
    let r = SEEDS.filter((s) => (cat === 'All' || s.category === cat) && (!pots || s.containers))
    if (sowOn) r = r.filter((s) => s.sowIndoors.includes(month) || s.sowOutdoors.includes(month))
    if (sort === 'price') r = [...r].sort((a, b) => a.price - b.price)
    if (sort === 'name') r = [...r].sort((a, b) => a.crop.localeCompare(b.crop))
    return r
  }, [cat, sowOn, month, pots, sort])

  // In a quiet month, look ahead to the next one with something to do.
  const nowList = sowable(now)
  let ahead = now
  while (!sowable(ahead).length) ahead = (ahead % 12) + 1
  const calendar = sowable(ahead)
  const filtered = cat !== 'All' || sowOn || pots

  return (
    <main className="fw-main">
      <section className="fw-hero">
        <div className="fw-hero-text">
          <h1>Seed for small plots and long summers.</h1>
          <p>
            Fifteen open-pollinated varieties, picked for flavour and for gardens the size of a kitchen table. Every packet
            tells you when to sow, how far apart, and when to pick.
          </p>
          <Link to="/furrow#seeds" className="fw-btn">
            Browse the seeds
          </Link>
        </div>
        <figure className="fw-hero-photo">
          <img src="/img/seed/beans.webp" alt="A heap of freshly picked green beans" width={1600} height={1067} />
        </figure>
      </section>

      <section className="fw-now" id="calendar" aria-labelledby="fw-now-title">
        <div>
          <h2 id="fw-now-title">
            What to sow in {MONTHS_LONG[now - 1]}
          </h2>
          <p>
            {nowList.length === 0
              ? `Nothing yet. Clean your pots and sharpen a pencil. ${MONTHS_LONG[ahead - 1]} starts with ${calendar.length === 1 ? 'this' : 'these'}.`
              : nowList.length === 1
                ? 'One variety can go in now. Under cover, a cold frame or a sunny windowsill is enough.'
                : `${nowList.length} varieties can go in now. Most of them want a windowsill.`}
          </p>
        </div>
        <ul className="fw-now-list">
          {calendar.map((s) => (
            <li key={s.slug}>
              <Link to={`/furrow/seed/${s.slug}`}>
                <Packet seed={s} className="fw-now-packet" />
                <span>
                  {s.crop} ‘{s.variety}’
                  <small>{s.sowIndoors.includes(ahead) ? 'Sow under cover' : 'Sow outdoors'}{ahead !== now && ` in ${MONTHS_LONG[ahead - 1]}`}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="fw-catalogue" id="seeds" aria-labelledby="fw-cat-title">
        <div className="fw-cat-head">
          <h2 id="fw-cat-title">All seeds</h2>
          <p className="fw-count" aria-live="polite">
            {results.length} {results.length === 1 ? 'variety' : 'varieties'}
          </p>
        </div>

        <div className="fw-filters" role="group" aria-label="Filter seeds">
          <div className="fw-seg" role="radiogroup" aria-label="Type">
            {CATS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cat === c} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
          <label className="fw-check">
            <input type="checkbox" checked={sowOn} onChange={(e) => setSowOn(e.target.checked)} />
            <span>Sow in</span>
          </label>
          <label className="sr-only" htmlFor="fw-month">
            Sowing month
          </label>
          <select
            id="fw-month"
            className="fw-select"
            value={month}
            onChange={(e) => {
              setMonth(Number(e.target.value))
              setSowOn(true)
            }}
          >
            {MONTHS_LONG.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <label className="fw-check">
            <input type="checkbox" checked={pots} onChange={(e) => setPots(e.target.checked)} />
            <span>Grows in pots</span>
          </label>
          <label className="fw-sort">
            <span>Sort</span>
            <select className="fw-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="featured">Our order</option>
              <option value="price">Price, low to high</option>
              <option value="name">Name, A to Z</option>
            </select>
          </label>
        </div>

        {results.length === 0 ? (
          <div className="fw-noresults">
            <p>No varieties match all of those. Try another month, or drop the pots filter.</p>
            <button
              type="button"
              className="fw-btn"
              onClick={() => {
                setCat('All')
                setSowOn(false)
                setPots(false)
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="fw-grid">
            {results.map((s) => (
              <li key={s.slug} className="fw-card">
                <Link to={`/furrow/seed/${s.slug}`} className="fw-card-link">
                  <Packet seed={s} className="fw-card-packet" />
                  <span className="fw-card-name">
                    {s.crop} <span>‘{s.variety}’</span>
                  </span>
                </Link>
                <div className="fw-card-row">
                  <span className="fw-price">{money(priceFor(s, 'packet'))}</span>
                  <button type="button" className="fw-add" onClick={() => add(s.slug, 'packet')} aria-label={`Add a packet of ${s.crop} ‘${s.variety}’ to basket`}>
                    Add
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {filtered && results.length > 0 && (
          <button
            type="button"
            className="fw-link-btn fw-clear"
            onClick={() => {
              setCat('All')
              setSowOn(false)
              setPots(false)
            }}
          >
            Clear filters
          </button>
        )}
      </section>
    </main>
  )
}
