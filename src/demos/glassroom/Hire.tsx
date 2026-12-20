import { useState, type CSSProperties, type FormEvent } from 'react'
import { gbp, lensName, type Lens } from './lenses'

type Props = { lenses: Lens[]; days: number; onDays: (n: number) => void; onRemove: (id: string) => void }

export default function Hire({ lenses, days, onDays, onRemove }: Props) {
  const [from, setFrom] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const d = new Date()
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const total = lenses.reduce((n, l) => n + l.day, 0) * days
  const span = `${days} ${days === 1 ? 'day' : 'days'}`

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = !from ? 'Choose the day you want to collect' : from < today ? 'Choose today or a later date' : ''
    setErr(bad)
    if (bad) document.getElementById('gr-from')?.focus()
    else setDone(true)
  }

  return (
    <section className="gr-hire" id="gr-hire" aria-labelledby="gr-hire-h">
      <h2 id="gr-hire-h">Hire list</h2>
      {lenses.length === 0 ? (
        <p className="gr-empty">Nothing on it yet. Add a lens from the bottom of its column.</p>
      ) : done ? (
        <div className="gr-done" role="status">
          <p>
            <strong>Request ready.</strong> {lenses.map(lensName).join(', ')} for {span} from{' '}
            {new Date(`${from}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, {gbp(total)}.
          </p>
          <p>This is a demo. Nothing was sent and nothing is booked.</p>
          <button type="button" className="gr-link" onClick={() => setDone(false)}>Change the request</button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <ul>
            {lenses.map((l) => (
              <li key={l.id} style={{ '--c': l.color } as CSSProperties}>
                <span>{lensName(l)}</span>
                <span>{gbp(l.day)} a day</span>
                <button type="button" className="gr-link" onClick={() => onRemove(l.id)}>Remove<span className="sr-only"> {lensName(l)}</span></button>
              </li>
            ))}
          </ul>
          <div className="gr-fields">
            <div>
              <label htmlFor="gr-from">Collect on</label>
              <input id="gr-from" type="date" min={today} value={from} aria-invalid={!!err || undefined} aria-describedby={err ? 'gr-from-err' : undefined} onChange={(e) => { setFrom(e.target.value); setErr('') }} />
            </div>
            <div>
              <label htmlFor="gr-days">Days</label>
              <input id="gr-days" type="number" inputMode="numeric" min={1} max={14} value={days} onChange={(e) => onDays(Math.max(1, Math.min(14, Math.round(Number(e.target.value)) || 1)))} />
            </div>
            <p className="gr-total">{gbp(total)}</p>
            <button type="submit" className="gr-go">Request hire</button>
          </div>
          {err && <p className="gr-err" id="gr-from-err">{err}</p>}
          <p className="gr-empty">Demo form. It checks your dates here and sends nothing.</p>
        </form>
      )}
    </section>
  )
}
