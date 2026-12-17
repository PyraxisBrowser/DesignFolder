import { useEffect, useRef } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/bricolage-grotesque/wdth'
import './furrow.css'
import { CartProvider, useCart } from './store'
import { FREE_POSTAGE, money } from './data'
import Packet from './Packet'
import Shop from './Shop'
import Product from './Product'
import Checkout from './Checkout'

function BasketButton() {
  const { count, setDrawerOpen } = useCart()
  return (
    <button type="button" className="fw-basket-btn" onClick={() => setDrawerOpen(true)} aria-haspopup="dialog">
      Basket
      <span className="fw-basket-count" aria-label={`${count} ${count === 1 ? 'item' : 'items'}`}>
        {count}
      </span>
    </button>
  )
}

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="fw-stepper" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label={value === 1 ? `Remove ${label}` : `One fewer ${label}`}>
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} aria-label={`One more ${label}`} disabled={value >= 99}>
        +
      </button>
    </div>
  )
}
export { Stepper }

export function PostageMeter({ subtotal }: { subtotal: number }) {
  const left = Math.max(0, FREE_POSTAGE - subtotal)
  const pct = Math.min(100, (subtotal / FREE_POSTAGE) * 100)
  return (
    <div className="fw-meter">
      <p>{left > 0 ? <>Add {money(left)} more for free postage.</> : <>Your postage is free.</>}</p>
      <div className="fw-meter-track" aria-hidden="true">
        <div className="fw-meter-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Drawer() {
  const { lines, subtotal, drawerOpen, setDrawerOpen, setQty, lastAdded } = useCart()
  const ref = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (drawerOpen && !d.open) d.showModal()
    if (!drawerOpen && d.open) d.close()
  }, [drawerOpen])

  useEffect(() => setDrawerOpen(false), [pathname, setDrawerOpen])

  const sizeLabel = (s: string) => (s === 'large' ? 'Large packet' : 'Packet')

  return (
    <dialog
      ref={ref}
      className="fw-drawer"
      aria-labelledby="fw-drawer-title"
      onClose={() => setDrawerOpen(false)}
      onClick={(e) => e.target === ref.current && setDrawerOpen(false)}
    >
      <div className="fw-drawer-inner">
        <div className="fw-drawer-head">
          <h2 id="fw-drawer-title">Your basket</h2>
          <button type="button" className="fw-link-btn" onClick={() => setDrawerOpen(false)}>
            Close
          </button>
        </div>
        {lines.length === 0 ? (
          <div className="fw-empty">
            <p>Nothing in here yet.</p>
            <button type="button" className="fw-btn" onClick={() => setDrawerOpen(false)}>
              Browse seeds
            </button>
          </div>
        ) : (
          <>
            <PostageMeter subtotal={subtotal} />
            <ul className="fw-lines">
              {lines.map((l) => {
                const name = `${l.seed.crop} ‘${l.seed.variety}’`
                return (
                  <li key={`${l.slug}:${l.size}`} className={lastAdded === `${l.slug}:${l.size}` ? 'is-new' : undefined}>
                    <Packet seed={l.seed} className="fw-line-packet" />
                    <div className="fw-line-body">
                      <p className="fw-line-name">{name}</p>
                      <p className="fw-line-meta">
                        {sizeLabel(l.size)}, {money(l.unit)} each
                      </p>
                      <div className="fw-line-row">
                        <Stepper value={l.qty} onChange={(n) => setQty(l.slug, l.size, n)} label={`${name}, ${sizeLabel(l.size).toLowerCase()}`} />
                        <span className="fw-line-total">{money(l.total)}</span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="fw-drawer-foot">
              <p className="fw-subtotal">
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </p>
              <p className="fw-small">Postage is chosen at checkout.</p>
              <Link to="/furrow/checkout" className="fw-btn fw-btn-block">
                Check out
              </Link>
              <button type="button" className="fw-link-btn" onClick={() => setDrawerOpen(false)}>
                Keep browsing
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}

export default function Furrow() {
  return (
    <CartProvider>
      <div className="fw">
        <p className="fw-demo-note">Demo shop. Nothing is for sale and no payment is ever taken.</p>
        <header className="fw-header">
          <Link to="/furrow" className="fw-logo">
            Furrow<span> Seed Co.</span>
          </Link>
          <nav aria-label="Shop" className="fw-nav">
            <Link to="/furrow#seeds">Seeds</Link>
            <Link to="/furrow#calendar">Sow this month</Link>
          </nav>
          <BasketButton />
        </header>
        <Routes>
          <Route index element={<Shop />} />
          <Route path="seed/:slug" element={<Product />} />
          <Route path="checkout" element={<Checkout />} />
          <Route
            path="*"
            element={
              <main className="fw-main fw-notfound">
                <h1>That page isn’t in the catalogue.</h1>
                <Link to="/furrow" className="fw-btn">Back to all seeds</Link>
              </main>
            }
          />
        </Routes>
        <footer className="fw-footer">
          <p className="fw-logo">Furrow Seed Co.</p>
          <p>A fictional seed company, made to show how a small shop can feel online.</p>
        </footer>
        <Drawer />
      </div>
    </CartProvider>
  )
}
