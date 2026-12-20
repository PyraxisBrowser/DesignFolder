import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { checkForm, isEmail } from '../../lib/form'

export const PHONE = '01632 960 118'

/** A page title on the season’s colour. */
export function Title({ children, lead }: { children: ReactNode; lead: string }) {
  return (
    <div className="wl-title">
      <h1>{children}</h1>
      <p>{lead}</p>
    </div>
  )
}

type Row = { id: string; label: string; kind?: 'text' | 'email' | 'area'; hint?: string; need: string; min?: number }
/** A short form that checks itself and then says plainly that nothing was sent. */
export function DemoForm({ name, rows, button, children, done }: { name: string; rows: Row[]; button: string; children?: ReactNode; done: (v: Record<string, string>) => ReactNode }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.id, ''])))
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [sent, setSent] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (sent) ref.current?.focus()
  }, [sent])
  const id = (k: string) => `wl-${name}-${k}`
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = checkForm(Object.fromEntries(rows.map((r) => [r.id, (r.kind === 'email' ? !isEmail(v[r.id]) : v[r.id].trim().length < (r.min ?? 1)) && r.need])), id)
    setErrors(bad)
    if (!Object.keys(bad).length) setSent(true)
  }
  if (sent)
    return (
      <div className="wl-form wl-done" ref={ref} tabIndex={-1}>
        {done(v)}
        <p className="wl-demo">Demo: nothing was sent and nobody has been contacted.</p>
        <button type="button" className="wl-btn is-plain" onClick={() => setSent(false)}>Go back to the form</button>
      </div>
    )
  return (
    <form className="wl-form" onSubmit={submit} noValidate>
      {children}
      {rows.map((r) => {
        const props = { id: id(r.id), value: v[r.id], onChange: (e: { target: { value: string } }) => setV({ ...v, [r.id]: e.target.value }), 'aria-invalid': !!errors[r.id], 'aria-describedby': errors[r.id] ? `${id(r.id)}-e` : undefined }
        return (
          <label key={r.id} htmlFor={id(r.id)}>
            <span>{r.label}{r.hint && <small>{r.hint}</small>}</span>
            {r.kind === 'area' ? <textarea rows={4} {...props} /> : <input type={r.kind ?? 'text'} autoComplete={r.kind === 'email' ? 'email' : r.id === 'name' ? 'name' : undefined} {...props} />}
            {errors[r.id] && <em id={`${id(r.id)}-e`}>{errors[r.id]}</em>}
          </label>
        )
      })}
      <button type="submit" className="wl-btn">{button}</button>
      <p className="wl-demo">Demo form. It checks your entries here and sends nothing.</p>
    </form>
  )
}

export function Tel({ n = PHONE }: { n?: string }) {
  return <a href={`tel:${n.replace(/ /g, '')}`} className="wl-tel">{n}</a>
}
