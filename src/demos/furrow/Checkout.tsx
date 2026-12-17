import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FREE_POSTAGE, POSTAGE, money } from './data'
import { useCart, type DetailedLine } from './store'
import Packet from './Packet'

type Step = 'details' | 'delivery' | 'review' | 'done'
type PostageId = (typeof POSTAGE)[number]['id']
type Form = { name: string; email: string; address: string; town: string; postcode: string; postage: PostageId }
type Errors = Partial<Record<keyof Form, string>>

const STEPS: { id: Step; label: string }[] = [
  { id: 'details', label: 'Your details' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'review', label: 'Review' },
]

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(step: Step, f: Form): Errors {
  const e: Errors = {}
  if (step === 'details') {
    if (!f.name.trim()) e.name = 'Enter your full name'
    if (!f.email.trim()) e.email = 'Enter your email address'
    else if (!EMAIL.test(f.email.trim())) e.email = 'Enter an email address in the right format, like name@example.com'
  }
  if (step === 'delivery' && f.postage !== 'collect') {
    if (!f.address.trim()) e.address = 'Enter the first line of your address'
    if (!f.town.trim()) e.town = 'Enter your town or city'
    if (!f.postcode.trim()) e.postcode = 'Enter your postcode'
    else if (!POSTCODE.test(f.postcode.trim())) e.postcode = 'Enter a real UK postcode, like SW1A 1AA'
  }
  return e
}

const postageCost = (id: PostageId, subtotal: number) => {
  const p = POSTAGE.find((x) => x.id === id)!
  if (id === 'letter' && subtotal >= FREE_POSTAGE) return 0
  return p.price
}

function Field({
  id, label, hint, error, value, onChange, autoComplete, type = 'text', inputMode, width,
}: {
  id: keyof Form; label: string; hint?: string; error?: string; value: string; onChange: (v: string) => void
  autoComplete?: string; type?: string; inputMode?: 'email' | 'text'; width?: 'short'
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`fw-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={`fw-${id}`}>{label}</label>
      {hint && <p id={`${id}-hint`} className="fw-hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="fw-error">{error}</p>}
      <input
        id={`fw-${id}`}
        className={width === 'short' ? 'is-short' : undefined}
        type={type}
        inputMode={inputMode}
        value={value}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

function Summary({ lines, subtotal, postage }: { lines: DetailedLine[]; subtotal: number; postage: number | null }) {
  return (
    <aside className="fw-summary" aria-labelledby="fw-sum-title">
      <h2 id="fw-sum-title">Order summary</h2>
      <ul>
        {lines.map((l) => (
          <li key={`${l.slug}:${l.size}`}>
            <Packet seed={l.seed} className="fw-sum-packet" />
            <span>
              {l.seed.crop} ‘{l.seed.variety}’
              <small>
                {l.size === 'large' ? 'Large packet' : 'Packet'} × {l.qty}
              </small>
            </span>
            <span>{money(l.total)}</span>
          </li>
        ))}
      </ul>
      <dl>
        <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
        <div><dt>Postage</dt><dd>{postage === null ? 'Next step' : postage === 0 ? 'Free' : money(postage)}</dd></div>
        <div className="fw-sum-total"><dt>Total</dt><dd>{money(subtotal + (postage ?? 0))}</dd></div>
      </dl>
    </aside>
  )
}

export default function Checkout() {
  const cart = useCart()
  const [step, setStep] = useState<Step>('details')
  const [form, setForm] = useState<Form>({ name: '', email: '', address: '', town: '', postcode: '', postage: 'letter' })
  const [errors, setErrors] = useState<Errors>({})
  const [order, setOrder] = useState<{ ref: string; lines: DetailedLine[]; subtotal: number; postage: number } | null>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const set = (k: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = validate(step, form)
    setErrors(errs)
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    if (step === 'details') setStep('delivery')
    else if (step === 'delivery') setStep('review')
    else if (step === 'review') {
      setOrder({
        ref: `FS-${Math.floor(1000 + Math.random() * 9000)}`,
        lines: cart.lines,
        subtotal: cart.subtotal,
        postage: postageCost(form.postage, cart.subtotal),
      })
      cart.clear()
      setStep('done')
    }
  }

  if (step === 'done' && order) {
    return (
      <main className="fw-main fw-checkout">
        <div className="fw-done">
          <h1 ref={headingRef} tabIndex={-1}>Demo order {order.ref} complete</h1>
          <p className="fw-done-lede">
            This is where a real shop would say thank you and send an email. In this demo, no order was placed, nothing
            was charged and nothing you typed left your browser.
          </p>
          <Summary lines={order.lines} subtotal={order.subtotal} postage={order.postage} />
          <Link to="/furrow" className="fw-btn">Back to the shop</Link>
        </div>
      </main>
    )
  }

  if (cart.lines.length === 0) {
    return (
      <main className="fw-main fw-checkout fw-notfound">
        <h1>Your basket is empty</h1>
        <p>Add a packet or two, then come back here to try the checkout.</p>
        <Link to="/furrow" className="fw-btn">Browse seeds</Link>
      </main>
    )
  }

  const errorList = Object.entries(errors).filter(([, v]) => v) as [keyof Form, string][]
  const currentIndex = STEPS.findIndex((s) => s.id === step)
  const postage = step === 'details' ? null : postageCost(form.postage, cart.subtotal)

  return (
    <main className="fw-main fw-checkout">
      <ol className="fw-steps" aria-label="Checkout progress">
        {STEPS.map((s, i) => (
          <li key={s.id} className={i < currentIndex ? 'is-done' : i === currentIndex ? 'is-current' : undefined} aria-current={i === currentIndex ? 'step' : undefined}>
            {i < currentIndex ? (
              <button type="button" className="fw-link-btn" onClick={() => setStep(s.id)}>
                <span className="fw-step-n">{i + 1}</span> {s.label}
                <span className="sr-only"> (completed, edit)</span>
              </button>
            ) : (
              <span>
                <span className="fw-step-n">{i + 1}</span> {s.label}
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="fw-checkout-grid">
        <form onSubmit={submit} noValidate className="fw-form">
          <h1 ref={headingRef} tabIndex={-1}>{STEPS[currentIndex].label}</h1>

          {errorList.length > 0 && (
            <div className="fw-error-summary" role="alert" tabIndex={-1} ref={summaryRef} aria-labelledby="fw-err-title">
              <h2 id="fw-err-title">Check {errorList.length === 1 ? 'this' : 'these'} before you continue</h2>
              <ul>
                {errorList.map(([k, msg]) => (
                  <li key={k}>
                    <a href={`#fw-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`fw-${k}`)?.focus() }}>
                      {msg}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step === 'details' && (
            <>
              <Field id="name" label="Full name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
              <Field
                id="email" label="Email address" type="email" inputMode="email" autoComplete="email"
                hint="Only used for this demo. Nothing is sent." value={form.email} onChange={set('email')} error={errors.email}
              />
            </>
          )}

          {step === 'delivery' && (
            <>
              <fieldset className="fw-postage">
                <legend>How should it reach you?</legend>
                {POSTAGE.map((p) => {
                  const cost = postageCost(p.id, cart.subtotal)
                  return (
                    <label key={p.id} className={form.postage === p.id ? 'is-on' : undefined}>
                      <input type="radio" name="postage" checked={form.postage === p.id} onChange={() => set('postage')(p.id)} />
                      <span className="fw-size-name">{p.label}</span>
                      <span className="fw-size-detail">{p.detail}</span>
                      <span className="fw-size-price">{cost === 0 ? 'Free' : money(cost)}</span>
                    </label>
                  )
                })}
              </fieldset>
              {form.postage !== 'collect' ? (
                <>
                  <Field id="address" label="Address line 1" value={form.address} onChange={set('address')} error={errors.address} autoComplete="address-line1" />
                  <Field id="town" label="Town or city" value={form.town} onChange={set('town')} error={errors.town} autoComplete="address-level2" />
                  <Field id="postcode" label="Postcode" value={form.postcode} onChange={set('postcode')} error={errors.postcode} autoComplete="postal-code" width="short" />
                </>
              ) : (
                <p className="fw-collect">The seed shed is a fictional place, so there’s nowhere to collect from. In a real build this would show a map and opening times.</p>
              )}
            </>
          )}

          {step === 'review' && (
            <div className="fw-review">
              <dl>
                <div><dt>Name</dt><dd>{form.name}</dd></div>
                <div><dt>Email</dt><dd>{form.email}</dd></div>
                <div>
                  <dt>Delivery</dt>
                  <dd>
                    {POSTAGE.find((p) => p.id === form.postage)!.label}
                    {form.postage !== 'collect' && (
                      <>
                        <br />
                        {form.address}, {form.town}, {form.postcode.toUpperCase()}
                      </>
                    )}
                  </dd>
                </div>
              </dl>
              <div className="fw-nopay">
                <h2>No payment in this demo</h2>
                <p>
                  A real shop would take payment here through a provider like Stripe or Shopify. This one doesn’t ask
                  for card details at all. Placing the order only shows a confirmation.
                </p>
              </div>
            </div>
          )}

          <div className="fw-form-actions">
            <button type="submit" className="fw-btn">
              {step === 'review' ? 'Place demo order' : 'Continue'}
            </button>
            {currentIndex > 0 && (
              <button type="button" className="fw-link-btn" onClick={() => { setErrors({}); setStep(STEPS[currentIndex - 1].id) }}>
                Back
              </button>
            )}
          </div>
        </form>

        <Summary lines={cart.lines} subtotal={cart.subtotal} postage={postage} />
      </div>
    </main>
  )
}
